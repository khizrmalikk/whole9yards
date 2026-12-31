"use client";

import { ArrowRight, Copy, Download, FileText, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { InvoiceEditor, type QuotationPrefill } from "@/components/manager/InvoiceEditor";
import type { CertificatePrefill } from "@/components/manager/CertificateEditor";
import { api, buttonStyles, inputStyles, useToast, type ConfirmRequest } from "@/components/manager/ui";
import { computeInvoiceTotals, money, shortDate } from "@/lib/invoice-math";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import { INVOICES_BEFORE_SYSTEM, type Invoice } from "@/types/invoice";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "issued" | "draft";

type Editing =
  | null
  | { mode: "new"; clientId: string | null }
  | { mode: "edit"; invoice: Invoice }
  | { mode: "duplicate"; invoice: Invoice }
  | { mode: "fromQuotation"; prefill: QuotationPrefill };

/** Desktop columns: Invoice, Client, Project, Issued, Amount due, Actions. */
const ROW_GRID =
  "sm:grid sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_6.5rem_7.5rem_16.5rem] sm:items-center sm:gap-x-3";

type Props = {
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  clients: Client[];
  studio: StudioDetails;
  studioMissing: string[];
  hasDatabase: boolean;
  loadError: string | null;
  requestConfirm: (request: ConfirmRequest) => void;
  onAddClient: () => void;
  openForClientId: string | null;
  onConsumed: () => void;
  /** A quotation to open a prefilled, unsaved invoice from ("Create invoice"). */
  openFromQuotation: QuotationPrefill | null;
  onQuotationConsumed: () => void;
  /** Start a certificate of completion from an issued invoice. */
  onCreateCertificate: (prefill: CertificatePrefill) => void;
};

export function InvoicesManager({
  invoices,
  setInvoices,
  clients,
  studio,
  studioMissing,
  hasDatabase,
  loadError,
  requestConfirm,
  onAddClient,
  openForClientId,
  onConsumed,
  openFromQuotation,
  onQuotationConsumed,
  onCreateCertificate,
}: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  // A "New invoice" started from the Clients tab opens the editor prefilled.
  useEffect(() => {
    if (openForClientId) {
      setEditing({ mode: "new", clientId: openForClientId });
      onConsumed();
    }
  }, [openForClientId, onConsumed]);

  // "Create invoice" from a quotation opens a prefilled, unsaved invoice.
  useEffect(() => {
    if (openFromQuotation) {
      setEditing({ mode: "fromQuotation", prefill: openFromQuotation });
      onQuotationConsumed();
    }
  }, [openFromQuotation, onQuotationConsumed]);

  const nextCount = useMemo(
    () => invoices.reduce((max, inv) => Math.max(max, inv.count), INVOICES_BEFORE_SYSTEM) + 1,
    [invoices],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return invoices.filter(
      (invoice) =>
        (status === "all" || invoice.status === status) &&
        (needle === "" ||
          [invoice.number, invoice.clientName, invoice.project]
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );
  }, [invoices, query, status]);

  const onSaved = (saved: Invoice, isNew: boolean) =>
    setInvoices((list) =>
      isNew ? [saved, ...list] : list.map((inv) => (inv.id === saved.id ? saved : inv)),
    );

  const remove = (invoice: Invoice) =>
    requestConfirm({
      title: `Delete draft ${invoice.number}?`,
      body: "This draft is removed. Only drafts can be deleted; issued invoices are kept.",
      confirmLabel: "Delete draft",
      destructive: true,
      onConfirm: async () => {
        const before = invoices;
        setInvoices((list) => list.filter((inv) => inv.id !== invoice.id));
        try {
          await api(`/api/invoices/${invoice.id}`, { method: "DELETE" });
          toast("Draft deleted");
        } catch (caught) {
          setInvoices(before);
          toast((caught as Error).message, "error");
        }
      },
    });

  if (editing) {
    return (
      <InvoiceEditor
        invoice={editing.mode === "edit" || editing.mode === "duplicate" ? editing.invoice : null}
        duplicate={editing.mode === "duplicate"}
        prefillClientId={editing.mode === "new" ? editing.clientId : null}
        fromQuotation={editing.mode === "fromQuotation" ? editing.prefill : null}
        clients={clients}
        studio={studio}
        studioMissing={studioMissing}
        nextCount={nextCount}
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
          <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Invoices</h1>
          <p className="mt-3 text-smoke">
            Pick a saved client, fill in the work and the amount, and download the invoice as a PDF.
            When the work is finished, create its certificate of completion.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ mode: "new", clientId: null })}
          className={cn(buttonStyles("primary"), "h-12 pr-6 pl-5")}
        >
          <Plus size={18} strokeWidth={1.75} /> New invoice
        </button>
      </div>

      {loadError && (
        <Notice tone="error" title="The invoices couldn’t be loaded">
          {loadError}
        </Notice>
      )}
      {!hasDatabase && (
        <Notice title="No database connected">
          Invoices and clients are being saved to a local file on this computer for development.
          Add <code className="font-medium">SUPABASE_SERVICE_ROLE_KEY</code> to connect the live
          database.
        </Notice>
      )}
      {studioMissing.length > 0 && (
        <Notice title="Studio details are incomplete">
          Set <code className="font-medium">{studioMissing.join(", ")}</code> in the environment
          variables. Until then, invoices can be drafted but not downloaded as a PDF.
        </Notice>
      )}

      {invoices.length > 0 && (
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
              placeholder="Search by client, project or number"
              aria-label="Search invoices"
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

      {invoices.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-24 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-limewash">
            <FileText size={22} strokeWidth={1.5} />
          </span>
          <h2 className="mt-6 text-3xl font-light tracking-[-0.025em]">Write the first invoice</h2>
          <p className="mt-2 max-w-sm text-smoke">
            Choose a client, set out the work and the amount, and see it laid out as it will print.
            Save it as a draft or download it as a PDF.
          </p>
          <button
            type="button"
            onClick={() => setEditing({ mode: "new", clientId: null })}
            className={cn(buttonStyles("primary"), "mt-7")}
          >
            <Plus size={18} strokeWidth={1.75} /> New invoice
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-ink/10 bg-white px-6 py-16 text-center">
          <p className="text-xl">No invoices match.</p>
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
            <span>Invoice</span>
            <span>Client</span>
            <span>Project</span>
            <span>Issued</span>
            <span className="text-right">Amount due</span>
            <span>Actions</span>
          </div>
          {visible.map((invoice) => (
            <InvoiceRow
              key={invoice.id}
              invoice={invoice}
              studioMissing={studioMissing}
              onOpen={() => setEditing({ mode: "edit", invoice })}
              onDuplicate={() => setEditing({ mode: "duplicate", invoice })}
              onDelete={() => remove(invoice)}
              onCreateCertificate={() =>
                onCreateCertificate({
                  invoiceId: invoice.id,
                  invoiceNumber: invoice.number,
                  clientId: invoice.clientId,
                  clientName: invoice.clientName,
                  project: invoice.project,
                  poRef: invoice.poNumber,
                })
              }
              onBlockedDownload={() =>
                toast("The studio's TRN, IBAN and account name must be set first.", "error")
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */

function InvoiceRow({
  invoice,
  studioMissing,
  onOpen,
  onDuplicate,
  onDelete,
  onCreateCertificate,
  onBlockedDownload,
}: {
  invoice: Invoice;
  studioMissing: string[];
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onCreateCertificate: () => void;
  onBlockedDownload: () => void;
}) {
  const due = money(computeInvoiceTotals(invoice).due);
  const kind =
    invoice.status === "draft"
      ? "Draft"
      : `${invoice.stage === "advance" ? "Advance" : "Final"}, ${invoice.advancePercent}%`;
  const issued = invoice.status === "issued" ? shortDate(invoice.issueDate) || "—" : "Not issued";
  const pdfBlocked = studioMissing.length > 0;
  const fileName = `${invoice.number || "invoice"}.pdf`.replace(/[^A-Za-z0-9._-]/g, "_");

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink/8 px-6 py-4 last:border-b-0",
        ROW_GRID,
      )}
    >
      <div className="min-w-0 overflow-hidden">
        <button
          type="button"
          onClick={onOpen}
          className="block max-w-full truncate text-left font-medium hover:text-walnut"
        >
          {invoice.number}
        </button>
        <span className="block text-[0.9rem] text-smoke">{kind}</span>
      </div>
      <div className="min-w-0 truncate">{invoice.clientName || "—"}</div>
      <div className="min-w-0 truncate text-smoke">{invoice.project || "—"}</div>
      <div className="text-smoke">{issued}</div>
      <div className="tabular-nums sm:text-right">{due}</div>
      <div className="flex items-center">
        {pdfBlocked ? (
          <button
            type="button"
            aria-label="Download PDF (studio details needed)"
            title="Set the studio details to download"
            onClick={onBlockedDownload}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke/40"
          >
            <Download size={18} strokeWidth={1.5} />
          </button>
        ) : (
          <a
            href={`/api/invoices/${invoice.id}/pdf`}
            download={fileName}
            aria-label={`Download ${invoice.number} as PDF`}
            title="Download PDF"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
          >
            <Download size={18} strokeWidth={1.5} />
          </a>
        )}
        <button
          type="button"
          aria-label={`Duplicate ${invoice.number}`}
          title="Duplicate"
          onClick={onDuplicate}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Copy size={17} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={`Edit ${invoice.number}`}
          title="Edit"
          onClick={onOpen}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Pencil size={17} strokeWidth={1.5} />
        </button>
        {invoice.status === "draft" && (
          <button
            type="button"
            aria-label={`Delete draft ${invoice.number}`}
            title="Delete draft"
            onClick={onDelete}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-[#8f2f1c]"
          >
            <Trash2 size={17} strokeWidth={1.5} />
          </button>
        )}
        {invoice.status === "issued" && (
          <button
            type="button"
            onClick={onCreateCertificate}
            title="Create a certificate of completion from this invoice"
            className="ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/18 px-3.5 text-[0.9rem] font-medium whitespace-nowrap hover:border-ink/45"
          >
            Create certificate <ArrowRight size={15} strokeWidth={1.6} />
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
