"use client";

import { ArrowLeft, Download, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CertificateDetails,
  CertificatePhotosPage,
  CertificateSignoff,
} from "@/components/manager/CertificatePaper";
import { api, buttonStyles, inputStyles, useToast } from "@/components/manager/ui";
import {
  certificateTotalPages,
  chunkPhotos,
  inventorySummary,
  photoPageCount,
  type CertificatePaperData,
} from "@/lib/certificate-paper";
import { inBatches, uploadImage } from "@/lib/upload-client";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import {
  CERTIFICATE_LIMITS,
  type Certificate,
  type CertificateRoom,
} from "@/types/certificate";
import { cn } from "@/lib/utils";

/** The item/room shapes while editing: qty is free text, so inputs behave. */
type EditItem = { description: string; qty: string };
type EditRoom = { name: string; items: EditItem[] };

/** Photos uploaded at 1600px on the longest side keep an eight-photo PDF light. */
const PHOTO_MAX_SIDE = 1600;
const ACCEPT = "image/jpeg,image/png,image/webp";
const isImage = (file: File) => ACCEPT.split(",").includes(file.type);

type PendingUpload = { id: string; name: string; preview: string; progress: number };

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const blankItem: EditItem = { description: "", qty: "1" };
const blankRoom = (): EditRoom => ({ name: "", items: [{ ...blankItem }] });

function toEditRooms(rooms: CertificateRoom[]): EditRoom[] {
  if (!rooms.length) return [blankRoom()];
  return rooms.map((room) => ({
    name: room.name,
    items: room.items.length
      ? room.items.map((item) => ({ description: item.description, qty: item.qty || "1" }))
      : [{ ...blankItem }],
  }));
}

function toRooms(rooms: EditRoom[]): CertificateRoom[] {
  return rooms.map((room) => ({
    name: room.name.trim(),
    items: room.items.map((item) => ({
      description: item.description.trim(),
      qty: item.qty.trim() || "1",
    })),
  }));
}

const scopeFor = (project: string) => `Interior Design for ${project}`;

/**
 * Everything the certificate editor needs to open prefilled from an invoice.
 * Built in InvoicesManager; carried through Manager to here.
 */
export type CertificatePrefill = {
  invoiceId: string;
  invoiceNumber: string;
  clientId: string | null;
  clientName: string;
  project: string;
  poRef: string;
};

type Props = {
  /** The certificate being edited, or null for a brand-new one. */
  certificate: Certificate | null;
  /** When true, `certificate` is a template: same rooms and items, no photos. */
  duplicate?: boolean;
  /** For a new certificate started from an invoice ("Create certificate"). */
  fromInvoice?: CertificatePrefill | null;
  clients: Client[];
  studio: StudioDetails;
  uploadsReady: boolean;
  onBack: () => void;
  onSaved: (certificate: Certificate, isNew: boolean) => void;
  onAddClient: () => void;
};

export function CertificateEditor({
  certificate,
  duplicate = false,
  fromInvoice = null,
  clients,
  studio,
  uploadsReady,
  onBack,
  onSaved,
  onAddClient,
}: Props) {
  const toast = useToast();
  const isEditing = Boolean(certificate) && !duplicate;

  const [initial] = useState(() => {
    if (certificate && isEditing) {
      return {
        clientId: certificate.clientId ?? "",
        clientName: certificate.clientName,
        project: certificate.project,
        poRef: certificate.poRef,
        scope: certificate.scope,
        scopeTouched: true,
        completionDate: certificate.completionDate ?? todayIso(),
        rooms: toEditRooms(certificate.rooms),
        photos: certificate.photos,
        invoiceId: certificate.invoiceId,
        fromInvoiceNumber: null as string | null,
      };
    }
    if (certificate && duplicate) {
      return {
        clientId: certificate.clientId ?? "",
        clientName: certificate.clientName,
        project: certificate.project,
        poRef: certificate.poRef,
        scope: certificate.scope,
        scopeTouched: true,
        completionDate: todayIso(),
        rooms: toEditRooms(certificate.rooms),
        // A duplicate starts with no photos, so two certificates never share a blob.
        photos: [] as string[],
        invoiceId: null as string | null,
        fromInvoiceNumber: null as string | null,
      };
    }
    if (fromInvoice) {
      const client = clients.find((c) => c.id === fromInvoice.clientId) ?? null;
      return {
        clientId: client?.id ?? "",
        clientName: client?.name ?? fromInvoice.clientName,
        project: fromInvoice.project,
        poRef: fromInvoice.poRef,
        scope: scopeFor(fromInvoice.project),
        scopeTouched: false,
        completionDate: todayIso(),
        rooms: [blankRoom()],
        photos: [] as string[],
        invoiceId: fromInvoice.invoiceId as string | null,
        fromInvoiceNumber: fromInvoice.invoiceNumber as string | null,
      };
    }
    return {
      clientId: "",
      clientName: "",
      project: "",
      poRef: "",
      scope: "",
      scopeTouched: false,
      completionDate: todayIso(),
      rooms: [blankRoom()],
      photos: [] as string[],
      invoiceId: null as string | null,
      fromInvoiceNumber: null as string | null,
    };
  });

  const [clientId, setClientId] = useState(initial.clientId);
  const [clientName, setClientName] = useState(initial.clientName);
  const [project, setProject] = useState(initial.project);
  const [poRef, setPoRef] = useState(initial.poRef);
  const [scope, setScope] = useState(initial.scope);
  const [scopeTouched, setScopeTouched] = useState(initial.scopeTouched);
  const [completionDate, setCompletionDate] = useState(initial.completionDate);
  const [rooms, setRooms] = useState<EditRoom[]>(initial.rooms);
  const [photos, setPhotos] = useState<string[]>(initial.photos);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [busy, setBusy] = useState<"draft" | "pdf" | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const [invoiceId] = useState(initial.invoiceId);
  const [fromInvoiceNumber] = useState(initial.fromInvoiceNumber);
  const dragIndex = useRef<number | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  /* ------------------------------- client -------------------------------- */

  const pickClient = (id: string) => {
    setClientId(id);
    const client = clients.find((c) => c.id === id);
    setClientName(client ? client.name : "");
  };

  /* ------------------------------- project ------------------------------- */

  // The scope follows the project name until it is edited by hand.
  const changeProject = (value: string) => {
    setProject(value);
    if (!scopeTouched) setScope(scopeFor(value));
  };
  const changeScope = (value: string) => {
    setScope(value);
    setScopeTouched(true);
  };

  /* ------------------------------- rooms --------------------------------- */

  const setRoom = (index: number, update: (room: EditRoom) => EditRoom) =>
    setRooms((list) => list.map((room, i) => (i === index ? update(room) : room)));

  const addRoom = () =>
    setRooms((list) =>
      list.length < CERTIFICATE_LIMITS.maxRooms ? [...list, blankRoom()] : list,
    );
  const removeRoom = (index: number) =>
    setRooms((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));
  const setRoomName = (index: number, name: string) =>
    setRoom(index, (room) => ({ ...room, name }));

  const addItem = (roomIndex: number) =>
    setRoom(roomIndex, (room) =>
      room.items.length < CERTIFICATE_LIMITS.maxItemsPerRoom
        ? { ...room, items: [...room.items, { ...blankItem }] }
        : room,
    );
  const removeItem = (roomIndex: number, itemIndex: number) =>
    setRoom(roomIndex, (room) => ({
      ...room,
      items: room.items.length > 1 ? room.items.filter((_, i) => i !== itemIndex) : room.items,
    }));
  const setItem = (roomIndex: number, itemIndex: number, key: keyof EditItem, value: string) =>
    setRoom(roomIndex, (room) => ({
      ...room,
      items: room.items.map((item, i) => (i === itemIndex ? { ...item, [key]: value } : item)),
    }));

  /* ------------------------------- photos -------------------------------- */

  const addPhotos = async (files: File[]) => {
    const images = files.filter(isImage);
    if (images.length < files.length) {
      toast("Only JPG, PNG and WebP images can be added.", "error");
    }
    const room = CERTIFICATE_LIMITS.maxPhotos - (photos.length + pending.length);
    if (room <= 0) {
      toast(`A certificate can hold up to ${CERTIFICATE_LIMITS.maxPhotos} photos.`, "error");
      return;
    }
    const accepted = images.slice(0, room);
    if (accepted.length < images.length) {
      toast(`Only ${CERTIFICATE_LIMITS.maxPhotos} photos fit. The extra ones were left out.`, "error");
    }
    if (accepted.length === 0) return;

    const queue = accepted.map((file) => ({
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
        const url = await uploadImage(
          file,
          (progress) =>
            setPending((current) =>
              current.map((item) => (item.id === entry.id ? { ...item, progress } : item)),
            ),
          "certificates",
          PHOTO_MAX_SIDE,
        );
        setPhotos((current) => [...current, url]);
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
        failed === accepted.length
          ? "The photos couldn't be uploaded. Check your connection and try again."
          : `${failed} ${failed === 1 ? "photo" : "photos"} couldn't be uploaded. The rest were added.`,
        "error",
      );
    }
  };

  const movePhoto = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return;
    setPhotos((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };
  const removePhoto = (index: number) =>
    setPhotos((current) => current.filter((_, i) => i !== index));

  /* ------------------------------- preview ------------------------------- */

  const paperData: CertificatePaperData = useMemo(
    () => ({
      clientName,
      project,
      poRef,
      scope,
      completionDate,
      rooms: toRooms(rooms),
      photos,
    }),
    [clientName, project, poRef, scope, completionDate, rooms, photos],
  );

  const totalPages = certificateTotalPages(photos.length);
  const photoChunks = useMemo(() => chunkPhotos(photos), [photos]);

  const counts = inventorySummary(toRooms(rooms));
  const photoCount = photos.length;
  const photoSummary = photoCount
    ? `${photoCount} ${photoCount === 1 ? "photo" : "photos"}, on ${photoPageCount(photoCount)} ${
        photoPageCount(photoCount) === 1 ? "page" : "pages"
      }.`
    : "No photos yet. The certificate can go without them.";

  /* ------------------------------- saving -------------------------------- */

  const buildPayload = (status: "draft" | "issued") => ({
    status,
    clientId: clientId || null,
    clientName: clientName.trim(),
    project: project.trim(),
    poRef: poRef.trim(),
    scope: scope.trim(),
    completionDate: completionDate || null,
    rooms: toRooms(rooms),
    photos,
    invoiceId: invoiceId || null,
  });

  const persist = async (status: "draft" | "issued"): Promise<Certificate> => {
    const body = JSON.stringify(buildPayload(status));
    if (isEditing && certificate) {
      return api<Certificate>(`/api/certificates/${certificate.id}`, { method: "PUT", body });
    }
    return api<Certificate>("/api/certificates", { method: "POST", body });
  };

  const uploading = pending.length > 0;

  const saveDraft = async () => {
    if (busy || uploading) return;
    setBusy("draft");
    try {
      const saved = await persist("draft");
      onSaved(saved, !isEditing);
      toast("Draft saved");
      onBack();
    } catch (caught) {
      toast((caught as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const downloadPdf = async () => {
    if (busy || uploading) return;
    setBusy("pdf");
    try {
      const saved = await persist("issued");
      onSaved(saved, !isEditing);
      const link = document.createElement("a");
      link.href = `/api/certificates/${saved.id}/pdf`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast("Certificate saved. The PDF is downloading.");
      onBack();
    } catch (caught) {
      toast((caught as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  /* -------------------------------- render ------------------------------- */

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-1.5 text-smoke hover:text-ink"
      >
        <ArrowLeft size={17} strokeWidth={1.5} /> All certificates
      </button>
      <h1 className="mt-1 text-4xl font-light tracking-[-0.035em] sm:text-5xl">
        {isEditing ? certificate!.project || "Certificate" : "New certificate"}
      </h1>
      {fromInvoiceNumber && (
        <p className="mt-2 text-[0.9rem] text-smoke">From invoice {fromInvoiceNumber}</p>
      )}

      <div className="mt-9 flex flex-wrap items-start gap-x-10 gap-y-8">
        {/* Form */}
        <form
          className="flex min-w-0 flex-[1_1_480px] flex-col gap-5"
          onSubmit={(event) => event.preventDefault()}
        >
          {/* Client */}
          <Card>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-normal tracking-[-0.01em]">Client</h2>
              <button
                type="button"
                onClick={onAddClient}
                className="text-[0.9rem] text-smoke underline-offset-2 hover:text-ink hover:underline"
              >
                Add a new client
              </button>
            </div>
            <label htmlFor="cer-client" className="mt-2 mb-1.5 block text-[0.9rem] font-medium">
              Customer name
            </label>
            <select
              id="cer-client"
              value={clientId}
              onChange={(event) => pickClient(event.target.value)}
              className={inputStyles}
            >
              <option value="">Choose a saved client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            {!clientId && clientName && (
              <p className="mt-3 rounded-xl bg-limewash p-3 text-[0.9rem] text-smoke">
                Kept from the invoice: <span className="text-ink">{clientName}</span>
              </p>
            )}
          </Card>

          {/* Project */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Project</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="cer-project" className="mb-1.5 block text-[0.9rem] font-medium">
                  Project name
                </label>
                <input
                  id="cer-project"
                  type="text"
                  value={project}
                  placeholder="Apt 913 C CREST"
                  onChange={(event) => changeProject(event.target.value)}
                  className={inputStyles}
                />
              </div>
              <div>
                <label htmlFor="cer-po" className="mb-1.5 block text-[0.9rem] font-medium">
                  PO ref. no.
                </label>
                <input
                  id="cer-po"
                  type="text"
                  value={poRef}
                  placeholder="If the client gave one"
                  onChange={(event) => setPoRef(event.target.value)}
                  className={inputStyles}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cer-scope" className="mb-1.5 block text-[0.9rem] font-medium">
                  Scope of work
                </label>
                <input
                  id="cer-scope"
                  type="text"
                  value={scope}
                  onChange={(event) => changeScope(event.target.value)}
                  className={inputStyles}
                />
                <p className="mt-1.5 text-[0.8rem] text-smoke">
                  Filled in from the project name. Change it if the work was something else.
                </p>
              </div>
              <div>
                <label htmlFor="cer-date" className="mb-1.5 block text-[0.9rem] font-medium">
                  Date of completion
                </label>
                <input
                  id="cer-date"
                  type="date"
                  value={completionDate}
                  onChange={(event) => setCompletionDate(event.target.value)}
                  className={inputStyles}
                />
              </div>
            </div>
          </Card>

          {/* Rooms and inventory */}
          <Card>
            <h2 className="mb-1 text-xl font-normal tracking-[-0.01em]">Rooms and inventory</h2>
            <p className="mb-5 text-[0.9rem] text-smoke">
              {counts}. Items are numbered for you.
            </p>
            <div className="flex flex-col gap-6">
              {rooms.map((room, roomIndex) => (
                <fieldset
                  key={roomIndex}
                  className="border-0 border-b border-ink/10 pb-6 last:border-b-0 last:pb-0"
                >
                  <legend className="text-[0.8rem] text-smoke">Room {roomIndex + 1}</legend>
                  <div className="mt-2 flex items-end gap-3">
                    <label className="flex-1 text-[0.9rem] font-medium">
                      Room name
                      <input
                        type="text"
                        value={room.name}
                        placeholder="Master Bedroom"
                        onChange={(event) => setRoomName(roomIndex, event.target.value)}
                        className={cn(inputStyles, "mt-1.5 font-normal")}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => removeRoom(roomIndex)}
                      disabled={rooms.length === 1}
                      className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-3 text-[0.9rem] text-smoke hover:bg-ink/5 hover:text-ink disabled:opacity-30"
                    >
                      <Trash2 size={16} strokeWidth={1.5} /> Remove room
                    </button>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <div className="hidden grid-cols-[1.5rem_minmax(0,1fr)_7rem_2.75rem] gap-2 text-[0.8rem] text-smoke sm:grid">
                      <span />
                      <span>Item description</span>
                      <span>Quantity</span>
                      <span />
                    </div>
                    {room.items.map((item, itemIndex) => (
                      <div
                        key={itemIndex}
                        className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[1.5rem_minmax(0,1fr)_7rem_2.75rem]"
                      >
                        <span className="text-[0.85rem] text-smoke tabular-nums">
                          {itemIndex + 1}
                        </span>
                        <input
                          type="text"
                          aria-label={`Item ${itemIndex + 1} description`}
                          value={item.description}
                          onChange={(event) =>
                            setItem(roomIndex, itemIndex, "description", event.target.value)
                          }
                          className={cn(inputStyles, "col-start-2 h-11 font-normal")}
                        />
                        <input
                          type="text"
                          aria-label={`Item ${itemIndex + 1} quantity`}
                          value={item.qty}
                          placeholder="1 or Lump sum"
                          onChange={(event) =>
                            setItem(roomIndex, itemIndex, "qty", event.target.value)
                          }
                          className={cn(
                            inputStyles,
                            "col-start-2 h-11 font-normal sm:col-start-3",
                          )}
                        />
                        <button
                          type="button"
                          aria-label={`Remove item ${itemIndex + 1}`}
                          onClick={() => removeItem(roomIndex, itemIndex)}
                          disabled={room.items.length === 1}
                          className="col-start-3 row-start-1 flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink disabled:opacity-30 sm:col-start-4 sm:row-start-auto"
                        >
                          <Trash2 size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addItem(roomIndex)}
                      className={cn(buttonStyles("ghost"), "mt-2 ml-0 h-11 sm:ml-8")}
                    >
                      <Plus size={16} strokeWidth={1.75} /> Add an item
                    </button>
                  </div>
                </fieldset>
              ))}
            </div>
            <button type="button" onClick={addRoom} className={cn(buttonStyles("ghost"), "mt-5")}>
              <Plus size={16} strokeWidth={1.75} /> Add a room
            </button>
          </Card>

          {/* Photos */}
          <Card>
            <h2 className="mb-1 text-xl font-normal tracking-[-0.01em]">Photos</h2>
            <p className="mb-4 text-[0.9rem] text-smoke">{photoSummary}</p>

            {!uploadsReady ? (
              <div className="rounded-2xl border border-lamp/45 bg-lamp/10 p-4 text-[0.9rem]">
                <p className="font-medium">Photo uploads are off</p>
                <p className="mt-1 text-ink/75">
                  Add <code className="font-medium">BLOB_READ_WRITE_TOKEN</code> to the environment
                  variables to upload photos. A certificate can still be saved and downloaded
                  without them.
                </p>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => photoInput.current?.click()}
                  onDragOver={(event) => {
                    if (!event.dataTransfer.types.includes("Files")) return;
                    event.preventDefault();
                    setDropActive(true);
                  }}
                  onDragLeave={() => setDropActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDropActive(false);
                    addPhotos(Array.from(event.dataTransfer.files));
                  }}
                  className={cn(
                    "flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed px-4 py-7 text-center transition-colors duration-200",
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
                  ref={photoInput}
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
              </>
            )}

            {(photos.length > 0 || pending.length > 0) && (
              <>
                <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {photos.map((src, index) => (
                    <li key={`${src}#${index}`} className="relative aspect-[3/4]">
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
                        <span className="absolute top-2 left-2 flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-chalk/95 px-1.5 text-[0.7rem] font-medium tabular-nums">
                          {index + 1}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove photo ${index + 1}`}
                          onClick={() => removePhoto(index)}
                          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-chalk/95 text-ink hover:bg-white"
                        >
                          <X size={14} strokeWidth={1.75} />
                        </button>
                      </div>
                    </li>
                  ))}
                  {pending.map((item) => (
                    <li
                      key={item.id}
                      className="relative aspect-[3/4] overflow-hidden rounded-xl bg-limewash"
                    >
                      <img
                        src={item.preview}
                        alt=""
                        className="h-full w-full object-cover opacity-45"
                      />
                      <div className="absolute inset-x-2.5 bottom-2.5">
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
                <p className="mt-3 text-[0.8rem] text-smoke">
                  Drag a photo to change its place. Six fit on each page.
                </p>
              </>
            )}
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.9rem] text-smoke">
              Saved certificates stay in your list, so you can download them again.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={saveDraft}
                disabled={busy !== null || uploading}
                className={cn(buttonStyles("ghost"), "h-12")}
              >
                {busy === "draft" ? "Saving…" : "Save draft"}
              </button>
              <button
                type="button"
                onClick={downloadPdf}
                disabled={busy !== null || uploading}
                className={cn(buttonStyles("primary"), "h-12")}
              >
                <Download size={17} strokeWidth={1.6} />
                {busy === "pdf" ? "Saving…" : "Download PDF"}
              </button>
            </div>
          </div>
        </form>

        {/* Preview — every page, stacked. Not sticky: it is several pages tall. */}
        <aside aria-label="Certificate preview" className="flex-[1_1_520px] self-start">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="text-[0.9rem] font-medium">Preview</h2>
            <span className="text-[0.8rem] text-smoke">
              A4, {totalPages} {totalPages === 1 ? "page" : "pages"}, updates as you type
            </span>
          </div>
          <div className="flex flex-col items-center gap-6 rounded-3xl bg-[#e6e4dd] p-5 sm:p-7">
            <PreviewPage label="Details and inventory">
              <CertificateDetails
                data={paperData}
                studio={studio}
                pageLabel={`Page 1 of ${totalPages}`}
              />
            </PreviewPage>
            {photoChunks.map((chunk, index) => (
              <PreviewPage key={index} label="Photos">
                <CertificatePhotosPage
                  project={project}
                  photos={chunk}
                  showHeading={index === 0}
                  pageLabel={`Page ${2 + index} of ${totalPages}`}
                />
              </PreviewPage>
            ))}
            <PreviewPage label="Sign-off">
              <CertificateSignoff
                project={project}
                clientName={clientName}
                pageLabel={`Page ${totalPages} of ${totalPages}`}
              />
            </PreviewPage>
          </div>
        </aside>
      </div>
    </>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-ink/10 bg-white p-7">{children}</section>;
}

function PreviewPage({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <p className="mb-2 text-[0.8rem] text-smoke">{label}</p>
      <ScaledPaper>{children}</ScaledPaper>
    </div>
  );
}

/**
 * Scales the fixed 794px certificate sheet down to fit its container, capped at
 * 0.68 (the design's preview scale). On a 390px phone it shrinks further, so
 * there is never any sideways scroll.
 */
function ScaledPaper({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.68);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setScale(Math.min(0.68, element.clientWidth / 794));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="mx-auto w-full" style={{ maxWidth: 540 }}>
      <div
        style={{ height: 1123 * scale, overflow: "hidden" }}
        className="shadow-[0_24px_60px_rgba(27,26,23,0.18)]"
      >
        <div
          style={{
            width: 794,
            height: 1123,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
