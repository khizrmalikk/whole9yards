"use client";

import { motion } from "motion/react";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { api, buttonStyles, useToast, type ConfirmRequest } from "@/components/manager/ui";
import { inBatches, uploadImage } from "@/lib/upload-client";
import type { GalleryImage } from "@/types/gallery";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp";
const isImage = (file: File) => ACCEPT.split(",").includes(file.type);

type Pending = { id: string; name: string; preview: string; progress: number };

/**
 * The Gallery tab of the portfolio manager: upload loose photos, drag to
 * reorder, and remove. Images are stored in the `gallery` table + Vercel Blob.
 */
export function GalleryManager({
  initialImages,
  loadError,
  hasDatabase,
  uploadsReady,
  requestConfirm,
}: {
  initialImages: GalleryImage[];
  loadError: string | null;
  hasDatabase: boolean;
  uploadsReady: boolean;
  requestConfirm: (request: ConfirmRequest) => void;
}) {
  const toast = useToast();
  const [images, setImages] = useState(initialImages);
  const [pending, setPending] = useState<Pending[]>([]);
  const [dropActive, setDropActive] = useState(false);
  const dragIndex = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const latest = useRef(images);
  latest.current = images;

  /* ------------------------------- uploads ------------------------------- */

  const addPhotos = async (files: File[]) => {
    const picked = files.filter(isImage);
    if (picked.length < files.length) {
      toast("Only JPG, PNG and WebP images can be added.", "error");
    }
    if (picked.length === 0) return;

    const queue = picked.map((file) => ({
      file,
      entry: {
        id: `${file.name}-${Math.random().toString(36).slice(2)}`,
        name: file.name,
        preview: URL.createObjectURL(file),
        progress: 0,
      } satisfies Pending,
    }));
    setPending((current) => [...current, ...queue.map((item) => item.entry)]);

    let failed = 0;
    await inBatches(queue, 3, async ({ file, entry }) => {
      try {
        const url = await uploadImage(
          file,
          (progress) =>
            setPending((current) =>
              current.map((item) => (item.id === entry.id ? { ...item, progress } : item)),
            ),
          "gallery",
        );
        const [created] = await api<GalleryImage[]>("/api/gallery", {
          method: "POST",
          body: JSON.stringify({ images: [{ url }] }),
        });
        if (created) setImages((current) => [...current, created]);
      } catch (error) {
        failed += 1;
        console.error("Gallery upload failed:", error);
      } finally {
        URL.revokeObjectURL(entry.preview);
        setPending((current) => current.filter((item) => item.id !== entry.id));
      }
    });

    if (failed > 0) {
      toast(
        failed === picked.length
          ? "The photos couldn't be uploaded. Check your connection and try again."
          : `${failed} ${failed === 1 ? "photo" : "photos"} couldn't be uploaded. The rest were added.`,
        "error",
      );
    } else if (picked.length > 0) {
      toast(`${picked.length} ${picked.length === 1 ? "photo" : "photos"} added`);
    }
  };

  /* ------------------------------ reordering ----------------------------- */

  const saveOrder = useCallback(async () => {
    try {
      await api("/api/gallery/reorder", {
        method: "POST",
        body: JSON.stringify({ ids: latest.current.map((image) => image.id) }),
      });
      toast("Order saved");
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }, [toast]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= latest.current.length || from === to) return;
    setImages((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  /* -------------------------------- delete ------------------------------- */

  const remove = (image: GalleryImage) =>
    requestConfirm({
      title: "Remove this photo?",
      body: "It is taken off the gallery page straight away. This cannot be undone.",
      confirmLabel: "Remove photo",
      destructive: true,
      onConfirm: async () => {
        const before = latest.current;
        setImages((current) => current.filter((item) => item.id !== image.id));
        try {
          await api(`/api/gallery/${image.id}`, { method: "DELETE" });
          toast("Photo removed");
        } catch (error) {
          setImages(before);
          toast((error as Error).message, "error");
        }
      },
    });

  /* -------------------------------- render ------------------------------- */

  const total = images.length;

  return (
    <div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Gallery</h1>
          <p className="mt-3 text-smoke">
            {total === 0
              ? "No photos yet."
              : `${total} ${total === 1 ? "photo" : "photos"} on the gallery page`}
          </p>
        </div>
        <button
          type="button"
          disabled={!uploadsReady}
          onClick={() => fileInput.current?.click()}
          className={cn(buttonStyles("primary"), "h-12 pr-6 pl-5")}
        >
          <Upload size={18} strokeWidth={1.75} /> Add photos
        </button>
      </div>

      {loadError && (
        <Notice tone="error" title="The gallery didn't load">
          Run <code className="font-medium">supabase-gallery.sql</code> in Supabase to create the
          gallery table, then reload. Details: {loadError}
        </Notice>
      )}
      {!hasDatabase && (
        <Notice title="No database connected">
          Gallery photos are being saved to a local file on this computer. Add the Supabase keys to
          connect the live database.
        </Notice>
      )}
      {!uploadsReady && (
        <Notice title="Photo uploads are off">
          Add <code className="font-medium">BLOB_READ_WRITE_TOKEN</code> to the environment
          variables to upload photos.
        </Notice>
      )}

      <p className="mt-8 text-[0.9rem] text-smoke">
        Drag a photo to set the order it appears on the gallery page.
      </p>

      <button
        type="button"
        disabled={!uploadsReady}
        onClick={() => fileInput.current?.click()}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDropActive(false);
          if (uploadsReady) addPhotos(Array.from(event.dataTransfer.files));
        }}
        className={cn(
          "mt-3 flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed px-4 py-10 text-center transition-colors duration-200 disabled:opacity-50",
          dropActive ? "border-lamp bg-lamp/12" : "border-ink/25 bg-white hover:border-ink/60",
        )}
      >
        <Upload size={22} strokeWidth={1.5} />
        <span className="font-medium">
          {dropActive ? "Drop to upload" : "Drop photos here, or choose files"}
        </span>
        <span className="text-[0.85rem] text-smoke">
          JPG, PNG or WebP. Large files are resized automatically.
        </span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          addPhotos(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      {images.length === 0 && pending.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-20 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-limewash">
            <ImageIcon size={22} strokeWidth={1.5} />
          </span>
          <h2 className="mt-6 text-2xl font-light tracking-[-0.025em]">Build the gallery</h2>
          <p className="mt-2 max-w-sm text-smoke">
            Add a batch of photos and drag them into the order you want. They appear on the public
            gallery page.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <motion.li
              key={image.id}
              layout
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="relative aspect-square"
            >
              <div
                draggable
                onDragStart={(event) => {
                  dragIndex.current = index;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", image.id);
                }}
                onDragOver={(event) => {
                  if (dragIndex.current === null) return;
                  event.preventDefault();
                  if (dragIndex.current !== index) {
                    move(dragIndex.current, index);
                    dragIndex.current = index;
                  }
                }}
                onDragEnd={() => {
                  dragIndex.current = null;
                  saveOrder();
                }}
                className="group absolute inset-0 cursor-grab overflow-hidden rounded-xl bg-limewash active:cursor-grabbing"
              >
                <img
                  src={image.url}
                  alt={image.caption || `Gallery photo ${index + 1}`}
                  draggable={false}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2 left-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-chalk/95 px-1.5 text-[0.75rem] font-medium tabular-nums">
                  {index + 1}
                </span>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-end bg-gradient-to-t from-night/75 to-transparent p-2 pt-8 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    title="Remove photo"
                    onClick={() => remove(image)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-chalk/95 text-ink hover:bg-white"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.li>
          ))}
          {pending.map((item) => (
            <li
              key={item.id}
              className="relative aspect-square overflow-hidden rounded-xl bg-limewash"
            >
              <img src={item.preview} alt="" className="h-full w-full object-cover opacity-45" />
              <div className="absolute inset-x-3 bottom-3">
                <p className="mb-1.5 truncate text-[0.75rem]">{item.name}</p>
                <div
                  role="progressbar"
                  aria-label={`Uploading ${item.name}`}
                  aria-valuenow={item.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1 overflow-hidden rounded-full bg-ink/15"
                >
                  <div
                    className="h-full rounded-full bg-ink transition-[width] duration-300"
                    style={{ width: `${Math.max(item.progress, 4)}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Notice({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "info" | "error";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "mt-8 rounded-2xl border p-5",
        tone === "error" ? "border-[#8f2f1c]/30 bg-[#8f2f1c]/6" : "border-lamp/45 bg-lamp/10",
      )}
    >
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-[0.95rem] text-ink/75">{children}</p>
    </div>
  );
}
