"use client";

import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, ImagePlus, Star, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Field,
  api,
  buttonStyles,
  inputStyles,
  useToast,
  type ConfirmRequest,
} from "@/components/manager/ui";
import { inBatches, uploadImage } from "@/lib/upload-client";
import { CATEGORIES, type Category, type Project, type ProjectStatus } from "@/types/project";
import { cn } from "@/lib/utils";

type FormState = {
  title: string;
  description: string;
  category: Category;
  type: string;
  size: string;
  location: string;
  year: string;
  featured: boolean;
  thumbnail: string;
  pictures: string[];
};

type PendingUpload = { id: string; name: string; preview: string; progress: number };

const ACCEPT = "image/jpeg,image/png,image/webp";
const isImage = (file: File) => ACCEPT.split(",").includes(file.type);

const blank: FormState = {
  title: "",
  description: "",
  category: "Residential",
  type: "",
  size: "",
  location: "",
  year: "",
  featured: false,
  thumbnail: "",
  pictures: [],
};

function toForm(project: Project | null): FormState {
  if (!project) return blank;
  return {
    title: project.title,
    description: project.description,
    category: project.category,
    type: project.type,
    size: project.size,
    location: project.location,
    year: project.year,
    featured: project.featured,
    thumbnail: project.thumbnail,
    pictures: project.pictures,
  };
}

export function ProjectEditor({
  project,
  typeSuggestions,
  uploadsReady,
  onClose,
  onSaved,
  requestConfirm,
}: {
  project: Project | null;
  typeSuggestions: string[];
  uploadsReady: boolean;
  onClose: () => void;
  onSaved: (project: Project, isNew: boolean) => void;
  requestConfirm: (request: ConfirmRequest) => void;
}) {
  const toast = useToast();
  const ids = useId();
  const initial = useMemo(() => toForm(project), [project]);
  const [form, setForm] = useState<FormState>(initial);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [coverBusy, setCoverBusy] = useState(false);
  const [saving, setSaving] = useState<ProjectStatus | null>(null);
  const [errors, setErrors] = useState<{ title?: string; description?: string; cover?: string }>(
    {},
  );
  const [dropActive, setDropActive] = useState(false);
  const dragIndex = useRef<number | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const isNew = project === null;
  const wasPublished = project?.status === "published";
  const uploading = pending.length > 0 || coverBusy;
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  /* ------------------------------- closing ------------------------------- */

  const close = useCallback(() => {
    if (!dirty && !uploading) return onClose();
    requestConfirm({
      title: "Discard your changes?",
      body: "Anything you changed since opening this project will be lost.",
      confirmLabel: "Discard",
      destructive: true,
      onConfirm: onClose,
    });
  }, [dirty, uploading, onClose, requestConfirm]);

  useEffect(() => {
    titleRef.current?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Let the confirm dialog handle its own Escape.
      if (event.key === "Escape" && !document.querySelector('[role="alertdialog"]')) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Warn before a refresh or tab close throws work away.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ------------------------------- uploads ------------------------------- */

  const addPhotos = async (files: File[]) => {
    const images = files.filter(isImage);
    if (images.length < files.length) {
      toast("Only JPG, PNG and WebP images can be added.", "error");
    }
    if (images.length === 0) return;

    const queue = images.map((file) => ({
      file,
      entry: {
        id: `${file.name}-${Math.random().toString(36).slice(2)}`,
        name: file.name,
        preview: URL.createObjectURL(file),
        progress: 0,
      } satisfies PendingUpload,
    }));
    setPending((current) => [...current, ...queue.map((item) => item.entry)]);

    let failed = 0;
    await inBatches(queue, 3, async ({ file, entry }) => {
      try {
        const url = await uploadImage(file, (progress) =>
          setPending((current) =>
            current.map((item) => (item.id === entry.id ? { ...item, progress } : item)),
          ),
        );
        setForm((current) => ({
          ...current,
          pictures: [...current.pictures, url],
          // The first photo becomes the cover until another is chosen.
          thumbnail: current.thumbnail || url,
        }));
      } catch (error) {
        failed += 1;
        console.error("Upload failed:", error);
      } finally {
        URL.revokeObjectURL(entry.preview);
        setPending((current) => current.filter((item) => item.id !== entry.id));
      }
    });

    if (failed > 0) {
      toast(
        failed === images.length
          ? "The photos couldn't be uploaded. Check your connection and try again."
          : `${failed} ${failed === 1 ? "photo" : "photos"} couldn't be uploaded. The rest were added.`,
        "error",
      );
    }
    setErrors((current) => ({ ...current, cover: undefined }));
  };

  const replaceCover = async (file: File | undefined) => {
    if (!file) return;
    if (!isImage(file)) return toast("Choose a JPG, PNG or WebP image.", "error");
    setCoverBusy(true);
    try {
      set("thumbnail", await uploadImage(file));
      setErrors((current) => ({ ...current, cover: undefined }));
    } catch {
      toast("The cover couldn't be uploaded. Try again.", "error");
    } finally {
      setCoverBusy(false);
    }
  };

  const movePhoto = (from: number, to: number) => {
    if (to < 0 || to >= form.pictures.length || from === to) return;
    setForm((current) => {
      const pictures = [...current.pictures];
      const [moved] = pictures.splice(from, 1);
      pictures.splice(to, 0, moved);
      return { ...current, pictures };
    });
  };

  const removePhoto = (index: number) =>
    setForm((current) => ({
      ...current,
      pictures: current.pictures.filter((_, i) => i !== index),
    }));

  /* -------------------------------- saving ------------------------------- */

  const save = async (status: ProjectStatus) => {
    const problems: typeof errors = {};
    if (!form.title.trim()) problems.title = "Add a title.";
    if (!form.description.trim()) problems.description = "Add a few lines about the project.";
    if (status === "published" && !form.thumbnail) {
      problems.cover = "Add a cover image before publishing, or save it as a draft.";
    }
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      // The messages appear next to the fields. Bring the first one into view.
      requestAnimationFrame(() =>
        document.querySelector('[role="dialog"] [role="alert"]')?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        }),
      );
      return;
    }

    setSaving(status);
    try {
      const saved = await api<Project>(isNew ? "/api/projects" : `/api/projects/${project.id}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify({ ...form, status }),
      });
      onSaved(saved, isNew);
    } catch (error) {
      toast((error as Error).message, "error");
      setSaving(null);
    }
  };

  /* -------------------------------- render ------------------------------- */

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-night/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-heading`}
        className="flex h-full w-full max-w-[1120px] flex-col bg-chalk shadow-[-30px_0_90px_rgba(27,26,23,0.25)]"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink/8 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <h2 id={`${ids}-heading`} className="truncate text-[1.1rem]">
              {isNew ? "New project" : form.title || "Untitled project"}
            </h2>
            {!isNew && (
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[0.8rem]",
                  wasPublished ? "bg-ink text-chalk" : "bg-limewash",
                )}
              >
                {wasPublished ? "Published" : "Draft"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close editor"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/5"
          >
            <X size={19} strokeWidth={1.5} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="grid gap-x-12 gap-y-10 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            {/* ------------------------------ details ----------------------------- */}
            <div className="flex flex-col gap-6">
              <Field label="Title" htmlFor={`${ids}-title`}>
                <input
                  ref={titleRef}
                  id={`${ids}-title`}
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="Palm Jumeirah villa"
                  aria-invalid={Boolean(errors.title)}
                  className={cn(inputStyles, errors.title && "border-[#8f2f1c]")}
                />
                {errors.title && <ErrorText>{errors.title}</ErrorText>}
              </Field>

              <Field
                label="About the project"
                htmlFor={`${ids}-description`}
                hint="Leave a blank line to start a new paragraph"
              >
                <textarea
                  id={`${ids}-description`}
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  rows={7}
                  placeholder="What the client wanted, and how the space answers it."
                  aria-invalid={Boolean(errors.description)}
                  className={cn(
                    inputStyles,
                    "h-auto resize-y py-3 leading-relaxed",
                    errors.description && "border-[#8f2f1c]",
                  )}
                />
                {errors.description && <ErrorText>{errors.description}</ErrorText>}
              </Field>

              <Field label="Category">
                <div role="radiogroup" aria-label="Category" className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((category) => {
                    const active = form.category === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => set("category", category)}
                        className={cn(
                          "h-12 rounded-xl border text-[0.95rem] transition-colors duration-200",
                          active
                            ? "border-ink bg-ink text-chalk"
                            : "border-ink/15 bg-white hover:border-ink/45",
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </Field>

              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Type" htmlFor={`${ids}-type`}>
                  <input
                    id={`${ids}-type`}
                    value={form.type}
                    onChange={(event) => set("type", event.target.value)}
                    list={`${ids}-types`}
                    placeholder="Villa, apartment, office…"
                    className={inputStyles}
                  />
                  <datalist id={`${ids}-types`}>
                    {typeSuggestions.map((type) => (
                      <option key={type} value={type} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Location" htmlFor={`${ids}-location`}>
                  <input
                    id={`${ids}-location`}
                    value={form.location}
                    onChange={(event) => set("location", event.target.value)}
                    placeholder="Dubai Marina"
                    className={inputStyles}
                  />
                </Field>
                <Field label="Size" htmlFor={`${ids}-size`}>
                  <input
                    id={`${ids}-size`}
                    value={form.size}
                    onChange={(event) => set("size", event.target.value)}
                    placeholder="2,400 sq ft"
                    className={inputStyles}
                  />
                </Field>
                <Field label="Year completed" htmlFor={`${ids}-year`}>
                  <input
                    id={`${ids}-year`}
                    value={form.year}
                    onChange={(event) => set("year", event.target.value)}
                    inputMode="numeric"
                    placeholder={String(new Date().getFullYear())}
                    className={inputStyles}
                  />
                </Field>
              </div>

              <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-ink/15 bg-white p-4 transition-colors duration-200 hover:border-ink/45">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) => set("featured", event.target.checked)}
                  className="mt-1 h-4.5 w-4.5 accent-ink"
                />
                <span>
                  <span className="block font-medium">Show on the home page</span>
                  <span className="block text-[0.9rem] text-smoke">
                    Starred projects appear in Selected work. The first one is the opening image.
                  </span>
                </span>
              </label>
            </div>

            {/* ------------------------------- photos ----------------------------- */}
            <div className="flex flex-col gap-8">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <p className="text-[0.9rem] font-medium">Cover</p>
                  <span className="text-[0.8rem] text-smoke">
                    How the project appears in the grid
                  </span>
                </div>
                <div
                  className={cn(
                    "relative aspect-[4/3] overflow-hidden rounded-xl bg-limewash",
                    errors.cover && "ring-2 ring-[#8f2f1c]",
                  )}
                >
                  {form.thumbnail ? (
                    <img src={form.thumbnail} alt="Cover" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-smoke">
                      <ImagePlus size={26} strokeWidth={1.25} />
                      <p className="text-[0.95rem]">The first photo you add becomes the cover</p>
                    </div>
                  )}
                  {coverBusy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-chalk/70 text-[0.95rem]">
                      Uploading cover…
                    </div>
                  )}
                  <div className="absolute right-3 bottom-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => coverInput.current?.click()}
                      disabled={coverBusy || !uploadsReady}
                      className="h-9 rounded-full bg-chalk/95 px-4 text-[0.85rem] font-medium shadow-sm backdrop-blur hover:bg-white disabled:opacity-50"
                    >
                      {form.thumbnail ? "Replace" : "Upload a cover"}
                    </button>
                  </div>
                  <input
                    ref={coverInput}
                    type="file"
                    accept={ACCEPT}
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(event) => {
                      replaceCover(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </div>
                {errors.cover && <ErrorText>{errors.cover}</ErrorText>}
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <p className="text-[0.9rem] font-medium">
                    Photos{" "}
                    <span className="font-normal text-smoke tabular-nums">
                      {form.pictures.length}
                    </span>
                  </p>
                  {form.pictures.length > 1 && (
                    <span className="text-[0.8rem] text-smoke">Drag to reorder</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!uploadsReady}
                  onClick={() => galleryInput.current?.click()}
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
                    "flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-7 text-center transition-colors duration-200 disabled:opacity-50",
                    dropActive
                      ? "border-lamp bg-lamp/12"
                      : "border-ink/25 bg-white hover:border-ink/60",
                  )}
                >
                  <Upload size={20} strokeWidth={1.5} />
                  <span className="font-medium">
                    {dropActive ? "Drop to upload" : "Drop photos here, or choose files"}
                  </span>
                  <span className="text-[0.85rem] text-smoke">
                    JPG, PNG or WebP. Large files are resized automatically.
                  </span>
                </button>
                <input
                  ref={galleryInput}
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

                {(form.pictures.length > 0 || pending.length > 0) && (
                  <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {form.pictures.map((src, index) => {
                      const isCover = src === form.thumbnail;
                      // Uploaded URLs are unique. The suffix only matters if the
                      // same URL was somehow saved twice.
                      const repeat = form.pictures
                        .slice(0, index)
                        .filter((item) => item === src).length;
                      return (
                        <motion.li
                          key={repeat ? `${src}#${repeat}` : src}
                          layout
                          transition={{ type: "spring", stiffness: 420, damping: 36 }}
                          className="relative aspect-square"
                        >
                          {/* Native drag-and-drop lives on a plain element: motion
                              components reserve the onDrag* props for their own gestures. */}
                          <div
                            draggable
                            onDragStart={(event) => {
                              dragIndex.current = index;
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData("text/plain", src);
                            }}
                            onDragOver={(event) => {
                              if (dragIndex.current === null) return;
                              event.preventDefault();
                              if (dragIndex.current !== index) {
                                movePhoto(dragIndex.current, index);
                                dragIndex.current = index;
                              }
                            }}
                            onDragEnd={() => {
                              dragIndex.current = null;
                            }}
                            className="group absolute inset-0 cursor-grab overflow-hidden rounded-xl bg-limewash active:cursor-grabbing"
                          >
                            <img
                              src={src}
                              alt={`Photo ${index + 1}`}
                              draggable={false}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-2 left-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-chalk/95 px-1.5 text-[0.75rem] font-medium tabular-nums">
                              {index + 1}
                            </span>
                            {isCover && (
                              <span className="absolute top-2 right-2 flex h-6 items-center gap-1 rounded-full bg-lamp px-2 text-[0.75rem] font-medium text-night">
                                <Star size={11} className="fill-current" /> Cover
                              </span>
                            )}
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-night/75 to-transparent p-2 pt-8 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                              <div className="flex gap-1">
                                <TileButton
                                  label="Move earlier"
                                  onClick={() => movePhoto(index, index - 1)}
                                  disabled={index === 0}
                                >
                                  <ChevronLeft size={15} />
                                </TileButton>
                                <TileButton
                                  label="Move later"
                                  onClick={() => movePhoto(index, index + 1)}
                                  disabled={index === form.pictures.length - 1}
                                >
                                  <ChevronRight size={15} />
                                </TileButton>
                              </div>
                              <div className="flex gap-1">
                                {!isCover && (
                                  <TileButton
                                    label="Use as cover"
                                    onClick={() => set("thumbnail", src)}
                                  >
                                    <Star size={14} />
                                  </TileButton>
                                )}
                                <TileButton label="Remove photo" onClick={() => removePhoto(index)}>
                                  <Trash2 size={14} />
                                </TileButton>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                    {pending.map((item) => (
                      <li
                        key={item.id}
                        className="relative aspect-square overflow-hidden rounded-xl bg-limewash"
                      >
                        <img
                          src={item.preview}
                          alt=""
                          className="h-full w-full object-cover opacity-45"
                        />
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
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-ink/8 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-[0.9rem] text-smoke">
            {uploading
              ? `Uploading ${pending.length + (coverBusy ? 1 : 0)} ${pending.length + (coverBusy ? 1 : 0) === 1 ? "photo" : "photos"}…`
              : wasPublished
                ? "Live on the site. Saving updates it straight away."
                : "Drafts are only visible to you."}
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => save("draft")}
              disabled={uploading || saving !== null}
              className={cn(buttonStyles("ghost"), "flex-1 sm:flex-none")}
            >
              {saving === "draft" ? "Saving…" : wasPublished ? "Move to drafts" : "Save draft"}
            </button>
            <button
              type="button"
              onClick={() => save("published")}
              disabled={uploading || saving !== null}
              className={cn(buttonStyles("primary"), "flex-1 sm:flex-none")}
            >
              {saving === "published" ? "Saving…" : wasPublished ? "Save changes" : "Publish"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 text-[0.9rem] text-[#8f2f1c]">
      {children}
    </p>
  );
}

function TileButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-full bg-chalk/95 text-ink hover:bg-white disabled:opacity-35"
    >
      {children}
    </button>
  );
}
