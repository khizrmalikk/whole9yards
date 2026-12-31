"use client";

import { ArrowRight, Copy, Download, FileText, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { QuotationEditor } from "@/components/manager/QuotationEditor";
import type { QuotationPrefill } from "@/components/manager/InvoiceEditor";
import { api, buttonStyles, inputStyles, useToast, type ConfirmRequest } from "@/components/manager/ui";
import { money, shortDate } from "@/lib/invoice-math";
import {
  computeQuotationTotals,
  nextQuotationCount,
  quotationItemsToInvoiceLines,
  splitItemDescription,
} from "@/lib/quotation-math";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "issued" | "draft";

type Editing =
  | null
  | { mode: "new" }
  | { mode: "edit"; quotation: Quotation }
  | { mode: "duplicate"; quotation: Quotation };

/** Desktop columns: Quotation, Client, For, Date, Grand total, Actions. */
const ROW_GRID =
  "sm:grid sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_6.5rem_7.5rem_16.5rem] sm:items-center sm:gap-x-3";

type Props = {
  quotations: Quotation[];
  setQuotations: React.Dispatch<React.SetStateAction<Quotation[]>>;
  clients: Client[];
  /** Used to show which invoices a quotation has been turned into. */
  invoices: Invoice[];
  studio: StudioDetails;
  studioMissing: string[];
  hasDatabase: boolean;
  loadError: string | null;
  requestConfirm: (request: ConfirmRequest) => void;
  onAddClient: () => void;
  onCreateInvoice: (prefill: QuotationPrefill) => void;
};

export function QuotationsManager({
  quotations,
  setQuotations,
  clients,
  invoices,
  studio,
  studioMissing,
  hasDatabase,
  loadError,
  requestConfirm,
  onAddClient,
  onCreateInvoice,
}: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const nextCount = useMemo(
    () => nextQuotationCount(quotations.map((q) => q.count)),
    [quotations],
  );

  // Which invoice numbers were created from each quotation.
  const invoiceNumbersByQuotation = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const invoice of invoices) {
      if (!invoice.quotationId) continue;
      const list = map.get(invoice.quotationId) ?? [];
      list.push(invoice.number);
      map.set(invoice.quotationId, list);
    }
    return map;
  }, [invoices]);

  const firstItemTitle = (quotation: Quotation) =>
    quotation.items.length ? splitItemDescription(quotation.items[0].description).title : "";

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return quotations.filter(
      (quotation) =>
        (status === "all" || quotation.status === status) &&
        (needle === "" ||
          [quotation.number, quotation.clientName, firstItemTitle(quotation)]
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );
  }, [quotations, query, status]);

  const onSaved = (saved: Quotation, isNew: boolean) =>
    setQuotations((list) =>
      isNew ? [saved, ...list] : list.map((q) => (q.id === saved.id ? saved : q)),
    );

  const remove = (quotation: Quotation) =>
    requestConfirm({
      title: `Delete draft Quotation ${quotation.number}?`,
      body: "This draft is removed. Only drafts can be deleted; issued quotations are kept.",
      confirmLabel: "Delete draft",
      destructive: true,
      onConfirm: async () => {
        const before = quotations;
        setQuotations((list) => list.filter((q) => q.id !== quotation.id));
        try {
          await api(`/api/quotations/${quotation.id}`, { method: "DELETE" });
          toast("Draft deleted");
        } catch (caught) {
          setQuotations(before);
          toast((caught as Error).message, "error");
        }
      },
    });

  const createInvoice = (quotation: Quotation) =>
    onCreateInvoice({
      quotationId: quotation.id,
      quotationNumber: quotation.number,
      clientId: quotation.clientId,
      clientName: quotation.clientName,
      clientAddress: quotation.clientAddress,
      vat: quotation.vat,
      lines: quotationItemsToInvoiceLines(quotation.items),
    });

  if (editing) {
    return (
      <QuotationEditor
        quotation={editing.mode === "new" ? null : editing.quotation}
        duplicate={editing.mode === "duplicate"}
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
          <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Quotations</h1>
          <p className="mt-3 text-smoke">
            Pick a saved client, list the items and prices, and download the quotation as a PDF.
            Once the client agrees, turn it into an invoice.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ mode: "new" })}
          className={cn(buttonStyles("primary"), "h-12 pr-6 pl-5")}
        >
          <Plus size={18} strokeWidth={1.75} /> New quotation
        </button>
      </div>

      {loadError && (
        <Notice tone="error" title="The quotations couldn’t be loaded">
          {loadError}
        </Notice>
      )}
      {!hasDatabase && (
        <Notice title="No database connected">
          Quotations are being saved to a local file on this computer for development. Add{" "}
          <code className="font-medium">SUPABASE_SERVICE_ROLE_KEY</code> to connect the live
          database.
        </Notice>
      )}
      {studioMissing.length > 0 && (
        <Notice title="Studio details are incomplete">
          Set <code className="font-medium">{studioMissing.join(", ")}</code> in the environment
          variables. Until then, quotations can be drafted but not downloaded as a PDF.
        </Notice>
      )}

      {quotations.length > 0 && (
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
              placeholder="Search by client, item or number"
              aria-label="Search quotations"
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

      {quotations.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-24 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-limewash">
            <FileText size={22} strokeWidth={1.5} />
          </span>
          <h2 className="mt-6 text-3xl font-light tracking-[-0.025em]">Write the first quotation</h2>
          <p className="mt-2 max-w-sm text-smoke">
            Choose a client, list the items and prices, and see it laid out as it will print. Save
            it as a draft or download it as a PDF.
          </p>
          <button
            type="button"
            onClick={() => setEditing({ mode: "new" })}
            className={cn(buttonStyles("primary"), "mt-7")}
          >
            <Plus size={18} strokeWidth={1.75} /> New quotation
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-ink/10 bg-white px-6 py-16 text-center">
          <p className="text-xl">No quotations match.</p>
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
            <span>Quotation</span>
            <span>Client</span>
            <span>For</span>
            <span>Date</span>
            <span className="text-right">Grand total</span>
            <span>Actions</span>
          </div>
          {visible.map((quotation) => (
            <QuotationRow
              key={quotation.id}
              quotation={quotation}
              invoiceNumbers={invoiceNumbersByQuotation.get(quotation.id) ?? []}
              forText={firstItemTitle(quotation)}
              studioMissing={studioMissing}
              onOpen={() => setEditing({ mode: "edit", quotation })}
              onDuplicate={() => setEditing({ mode: "duplicate", quotation })}
              onDelete={() => remove(quotation)}
              onCreateInvoice={() => createInvoice(quotation)}
              onBlockedDownload={() =>
                toast("The studio's IBAN and account name must be set first.", "error")
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */

function QuotationRow({
  quotation,
  invoiceNumbers,
  forText,
  studioMissing,
  onOpen,
  onDuplicate,
  onDelete,
  onCreateInvoice,
  onBlockedDownload,
}: {
  quotation: Quotation;
  invoiceNumbers: string[];
  forText: string;
  studioMissing: string[];
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onCreateInvoice: () => void;
  onBlockedDownload: () => void;
}) {
  const total = money(computeQuotationTotals(quotation).total);
  const kind =
    invoiceNumbers.length > 0
      ? `Invoiced as ${invoiceNumbers.join(", ")}`
      : quotation.status === "issued"
        ? "Issued"
        : "Draft";
  const date =
    quotation.status === "issued" ? shortDate(quotation.quoteDate) || "—" : "Not issued";
  const pdfBlocked = studioMissing.length > 0;
  const fileName = `Quotation-${quotation.number || "quotation"}.pdf`.replace(/[^A-Za-z0-9._-]/g, "_");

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
          Quotation {quotation.number}
        </button>
        <span className="block truncate text-[0.9rem] text-smoke">{kind}</span>
      </div>
      <div className="min-w-0 truncate">{quotation.clientName || "—"}</div>
      <div className="min-w-0 truncate text-smoke">{forText || "—"}</div>
      <div className="text-smoke">{date}</div>
      <div className="tabular-nums sm:text-right">{total}</div>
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
            href={`/api/quotations/${quotation.id}/pdf`}
            download={fileName}
            aria-label={`Download Quotation ${quotation.number} as PDF`}
            title="Download PDF"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
          >
            <Download size={18} strokeWidth={1.5} />
          </a>
        )}
        <button
          type="button"
          aria-label={`Duplicate Quotation ${quotation.number}`}
          title="Duplicate"
          onClick={onDuplicate}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Copy size={17} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={`Edit Quotation ${quotation.number}`}
          title="Edit"
          onClick={onOpen}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
        >
          <Pencil size={17} strokeWidth={1.5} />
        </button>
        {quotation.status === "draft" && (
          <button
            type="button"
            aria-label={`Delete draft Quotation ${quotation.number}`}
            title="Delete draft"
            onClick={onDelete}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-[#8f2f1c]"
          >
            <Trash2 size={17} strokeWidth={1.5} />
          </button>
        )}
        {quotation.status === "issued" && (
          <button
            type="button"
            onClick={onCreateInvoice}
            title="Create an invoice from this quotation"
            className="ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/18 px-3.5 text-[0.9rem] font-medium whitespace-nowrap hover:border-ink/45"
          >
            Create invoice <ArrowRight size={15} strokeWidth={1.6} />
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
