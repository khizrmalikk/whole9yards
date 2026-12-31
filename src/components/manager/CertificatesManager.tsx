"use client";

import { Award, Copy, Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CertificateEditor,
  type CertificatePrefill,
} from "@/components/manager/CertificateEditor";
import { api, buttonStyles, inputStyles, useToast, type ConfirmRequest } from "@/components/manager/ui";
import { inventorySummary } from "@/lib/certificate-paper";
import { shortDate } from "@/lib/invoice-math";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import type { Certificate } from "@/types/certificate";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "issued" | "draft";

type Editing =
  | null
  | { mode: "new" }
  | { mode: "edit"; certificate: Certificate }
  | { mode: "duplicate"; certificate: Certificate }
  | { mode: "fromInvoice"; prefill: CertificatePrefill };

/** Desktop columns: Project, Client, PO ref. no., Inventory, Completed, Actions. */
const ROW_GRID =
  "sm:grid sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.9fr)_7rem_11rem] sm:items-center sm:gap-x-3";

type Props = {
  certificates: Certificate[];
  setCertificates: React.Dispatch<React.SetStateAction<Certificate[]>>;
  clients: Client[];
  studio: StudioDetails;
  uploadsReady: boolean;
  hasDatabase: boolean;
  loadError: string | null;
  requestConfirm: (request: ConfirmRequest) => void;
  onAddClient: () => void;
  /** A certificate to open prefilled and unsaved ("Create certificate"). */
  openFromInvoice: CertificatePrefill | null;
  onInvoiceConsumed: () => void;
};

export function CertificatesManager({
  certificates,
  setCertificates,
  clients,
  studio,
  uploadsReady,
  hasDatabase,
  loadError,
  requestConfirm,
  onAddClient,
  openFromInvoice,
  onInvoiceConsumed,
}: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  // "Create certificate" from an invoice opens a prefilled, unsaved certificate.
  useEffect(() => {
    if (openFromInvoice) {
      setEditing({ mode: "fromInvoice", prefill: openFromInvoice });
      onInvoiceConsumed();
    }
  }, [openFromInvoice, onInvoiceConsumed]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return certificates.filter(
      (certificate) =>
        (status === "all" || certificate.status === status) &&
        (needle === "" ||
          [certificate.project, certificate.clientName, certificate.poRef]
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );
  }, [certificates, query, status]);

  const onSaved = (saved: Certificate, isNew: boolean) =>
    setCertificates((list) =>
      isNew ? [saved, ...list] : list.map((c) => (c.id === saved.id ? saved : c)),
    );

  const remove = (certificate: Certificate) =>
    requestConfirm({
      title: `Delete this draft certificate?`,
      body: "This draft and its photos are removed. Only drafts can be deleted; issued certificates are kept.",
      confirmLabel: "Delete draft",
      destructive: true,
      onConfirm: async () => {
        const before = certificates;
        setCertificates((list) => list.filter((c) => c.id !== certificate.id));
        try {
          await api(`/api/certificates/${certificate.id}`, { method: "DELETE" });
          toast("Draft deleted");
        } catch (caught) {
          setCertificates(before);
          toast((caught as Error).message, "error");
        }
      },
    });

  if (editing) {
    return (
      <CertificateEditor
        certificate={
          editing.mode === "edit" || editing.mode === "duplicate" ? editing.certificate : null
        }
        duplicate={editing.mode === "duplicate"}
        fromInvoice={editing.mode === "fromInvoice" ? editing.prefill : null}
        clients={clients}
        studio={studio}
        uploadsReady={uploadsReady}
        onBack={() => setEditing(null)}
        onSaved={onSaved}
        onAddClient={onAddClient}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Certificates</h1>
          <p className="mt-3 text-smoke">
            When a project is finished, list what was delivered room by room, add photos, and
            download the certificate of completion for the client to sign.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ mode: "new" })}
          className={cn(buttonStyles("primary"), "h-12 pr-6 pl-5")}
        >
          <Plus size={18} strokeWidth={1.75} /> New certificate
        </button>
      </div>

      {loadError && (
        <Notice tone="error" title="The certificates couldn’t be loaded">
          {loadError}
        </Notice>
      )}
      {!hasDatabase && (
        <Notice title="No database connected">
          Certificates are being saved to a local file on this computer for development. Add{" "}
          <code className="font-medium">SUPABASE_SERVICE_ROLE_KEY</code> to connect the live
          database.
        </Notice>
      )}

      {certificates.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 lg:max-w-xs">
            <Search
              size={17}
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-smoke"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search client, project or PO"
              aria-label="Search certificates"
              className={cn(inputStyles, "h-11 rounded-full pl-11")}
            />
          </div>
          <div
            role="group"
            aria-label="Status"
            className="ml-auto flex gap-1 rounded-full border border-ink/10 bg-white p-1"
          >
            {(
              [
                ["all", "All"],
                ["issued", "Issued"],
                ["draft", "Drafts"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={status === key}
                onClick={() => setStatus(key)}
                className={cn(
                  "min-h-9 rounded-full px-3.5 text-[0.9rem] transition-colors",
                  status === key ? "bg-ink text-chalk" : "text-ink hover:bg-ink/5",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {certificates.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-24 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-limewash">
            <Award size={22} strokeWidth={1.5} />
          </span>
          <h2 className="mt-6 text-3xl font-light tracking-[-0.025em]">
            Write the first certificate
          </h2>
          <p className="mt-2 max-w-sm text-smoke">
            List what was delivered room by room, add photos of the finished space, and see it laid
            out as it will print. Save it as a draft or download it as a PDF.
          </p>
          <button
            type="button"
            onClick={() => setEditing({ mode: "new" })}
            className={cn(buttonStyles("primary"), "mt-7")}
          >
            <Plus size={18} strokeWidth={1.75} /> New certificate
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-ink/10 bg-white px-6 py-16 text-center">
          <p className="text-xl">No certificates match.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
            className={cn(buttonStyles("ghost"), "mt-5")}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-3xl border border-ink/10 bg-white">
          <div
            className={cn(
              "hidden border-b border-ink/10 px-6 py-3.5 text-[13.5px] text-smoke",
              ROW_GRID,
            )}
          >
            <span>Project</span>
            <span>Client</span>
            <span>PO ref. no.</span>
            <span>Inventory</span>
            <span>Completed</span>
            <span>Actions</span>
          </div>
          {visible.map((certificate) => (
            <CertificateRow
              key={certificate.id}
              certificate={certificate}
              onOpen={() => setEditing({ mode: "edit", certificate })}
              onDuplicate={() => setEditing({ mode: "duplicate", certificate })}
              onDelete={() => remove(certificate)}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */

function CertificateRow({
  certificate,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  certificate: Certificate;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const kind = certificate.status === "issued" ? "Issued" : "Draft";
  const completed =
    certificate.status === "issued"
      ? shortDate(certificate.completionDate) || "—"
      : "Not issued";
  const fileName = `Certificate-of-Completion-${certificate.project || "certificate"}.pdf`.replace(
    /[^A-Za-z0-9._-]/g,
    "_",
  );
  const label = certificate.project || "Untitled certificate";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-ink/8 px-6 py-4 last:border-b-0",
        ROW_GRID,
      )}
    >
      <div className="min-w-0 overflow-hidden">
        <button
          type="button"
          onClick={onOpen}
          className="block max-w-full truncate text-left font-medium hover:text-walnut"
        >
          {label}
        </button>
        <span className="block truncate text-[0.9rem] text-smoke">{kind}</span>
      </div>
      <div className="min-w-0 truncate">{certificate.clientName || "—"}</div>
      <div className="min-w-0 truncate text-smoke">{certificate.poRef || "—"}</div>
      <div className="min-w-0 truncate text-smoke">{inventorySummary(certificate.rooms)}</div>
      <div className="text-smoke">{completed}</div>
      <div className="flex items-center">
        <a
          href={`/api/certificates/${certificate.id}/pdf`}
          download={fileName}
          aria-label={`Download ${label} as PDF`}
          title="Download PDF"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Download size={18} strokeWidth={1.5} />
        </a>
        <button
          type="button"
          aria-label={`Duplicate ${label}`}
          title="Duplicate"
          onClick={onDuplicate}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Copy size={17} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={`Edit ${label}`}
          title="Edit"
          onClick={onOpen}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Pencil size={17} strokeWidth={1.5} />
        </button>
        {certificate.status === "draft" && (
          <button
            type="button"
            aria-label={`Delete ${label}`}
            title="Delete draft"
            onClick={onDelete}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-[#8f2f1c]"
          >
            <Trash2 size={17} strokeWidth={1.5} />
          </button>
        )}
      </div>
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
