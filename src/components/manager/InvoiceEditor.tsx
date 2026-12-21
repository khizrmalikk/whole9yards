"use client";

import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { InvoicePaper } from "@/components/manager/InvoicePaper";
import { api, buttonStyles, inputStyles, useToast } from "@/components/manager/ui";
import { computeInvoiceTotals, defaultDueDate, money } from "@/lib/invoice-math";
import type { InvoicePaperData } from "@/lib/invoice-paper";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import {
  DEFAULT_TERMS,
  type Invoice,
  type InvoiceLine,
  type InvoiceStage,
} from "@/types/invoice";
import { cn } from "@/lib/utils";

/** The line shape while editing: everything a string, so inputs behave. */
type EditLine = {
  service: string;
  description: string;
  floor: string;
  percent: string;
  amount: string;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function toEditLine(line: InvoiceLine): EditLine {
  return {
    service: line.service,
    description: line.description,
    floor: line.floor,
    percent: line.percent === null ? "" : String(line.percent),
    amount: line.amount ? String(line.amount) : "",
  };
}

function toInvoiceLine(line: EditLine): InvoiceLine {
  return {
    service: line.service.trim(),
    description: line.description.trim(),
    floor: line.floor.trim(),
    percent: line.percent.trim() === "" ? null : Number(line.percent) || 0,
    amount: Number(line.amount) || 0,
  };
}

const blankLine: EditLine = { service: "", description: "", floor: "", percent: "100", amount: "" };

/** The middle segment of an invoice number, e.g. STAY in TW9Y-STAY-118. */
function codeFromNumber(number: string): string {
  const parts = number.split("-");
  return parts.length >= 3 ? parts[1] : "";
}

/**
 * Everything the invoice editor needs to open prefilled from a quotation.
 * Built in QuotationsManager; carried through Manager to here.
 */
export type QuotationPrefill = {
  quotationId: string;
  quotationNumber: string;
  clientId: string | null;
  clientName: string;
  clientAddress: string;
  vat: boolean;
  lines: InvoiceLine[];
};

type Props = {
  /** The invoice being edited, or null for a brand-new one. */
  invoice: Invoice | null;
  /** When true, `invoice` is a template: a fresh number and today's date. */
  duplicate?: boolean;
  /** For a new invoice started from the Clients tab. */
  prefillClientId?: string | null;
  /** For a new invoice started from a quotation ("Create invoice"). */
  fromQuotation?: QuotationPrefill | null;
  clients: Client[];
  studio: StudioDetails;
  studioMissing: string[];
  nextCount: number;
  onBack: () => void;
  onSaved: (invoice: Invoice, isNew: boolean) => void;
  onAddClient: () => void;
};

export function InvoiceEditor({
  invoice,
  duplicate = false,
  prefillClientId = null,
  fromQuotation = null,
  clients,
  studio,
  studioMissing,
  nextCount,
  onBack,
  onSaved,
  onAddClient,
}: Props) {
  const toast = useToast();
  const isEditing = Boolean(invoice) && !duplicate;

  // One running count across every client. Edits keep their number.
  const [initial] = useState(() => {
    const source = invoice;
    if (source && isEditing) {
      return {
        count: source.count,
        number: source.number,
        clientId: source.clientId ?? "",
        clientName: source.clientName,
        clientAddress: source.clientAddress,
        clientTrn: source.clientTrn,
        quotationId: source.quotationId,
        fromQuotationNumber: null as string | null,
        project: source.project,
        subject: source.subject,
        poNumber: source.poNumber,
        issueDate: source.issueDate ?? todayIso(),
        dueDate: source.dueDate ?? defaultDueDate(source.issueDate ?? todayIso()),
        lines: source.lines.length ? source.lines.map(toEditLine) : [blankLine],
        stage: source.stage,
        advancePercent: String(source.advancePercent),
        vat: source.vat,
        terms: source.terms || DEFAULT_TERMS,
      };
    }

    const issue = todayIso();
    if (source && duplicate) {
      const client = clients.find((c) => c.id === source.clientId);
      const code = client?.code ?? codeFromNumber(source.number);
      return {
        count: nextCount,
        number: code ? `TW9Y-${code}-${nextCount}` : "",
        clientId: source.clientId ?? "",
        clientName: source.clientName,
        clientAddress: source.clientAddress,
        clientTrn: source.clientTrn,
        quotationId: null as string | null,
        fromQuotationNumber: null as string | null,
        project: source.project,
        subject: source.subject,
        poNumber: source.poNumber,
        issueDate: issue,
        dueDate: defaultDueDate(issue),
        lines: source.lines.length ? source.lines.map(toEditLine) : [blankLine],
        stage: source.stage,
        advancePercent: String(source.advancePercent),
        vat: source.vat,
        terms: source.terms || DEFAULT_TERMS,
      };
    }

    // Started from a quotation: client from the record if it still exists, else
    // the name and address frozen on the quotation with the TRN blank.
    if (fromQuotation) {
      const client = clients.find((c) => c.id === fromQuotation.clientId) ?? null;
      return {
        count: nextCount,
        number: client ? `TW9Y-${client.code}-${nextCount}` : "",
        clientId: client?.id ?? "",
        clientName: client?.name ?? fromQuotation.clientName,
        clientAddress: client?.address ?? fromQuotation.clientAddress,
        clientTrn: client?.trn ?? "",
        quotationId: fromQuotation.quotationId as string | null,
        fromQuotationNumber: fromQuotation.quotationNumber as string | null,
        project: "",
        subject: "",
        poNumber: "",
        issueDate: issue,
        dueDate: defaultDueDate(issue),
        lines: fromQuotation.lines.length ? fromQuotation.lines.map(toEditLine) : [blankLine],
        stage: "advance" as InvoiceStage,
        advancePercent: "50",
        vat: fromQuotation.vat,
        terms: DEFAULT_TERMS,
      };
    }

    const prefill = clients.find((c) => c.id === prefillClientId) ?? null;
    return {
      count: nextCount,
      number: prefill ? `TW9Y-${prefill.code}-${nextCount}` : "",
      clientId: prefill?.id ?? "",
      clientName: prefill?.name ?? "",
      clientAddress: prefill?.address ?? "",
      clientTrn: prefill?.trn ?? "",
      quotationId: null as string | null,
      fromQuotationNumber: null as string | null,
      project: "",
      subject: "",
      poNumber: "",
      issueDate: issue,
      dueDate: defaultDueDate(issue),
      lines: [blankLine],
      stage: "advance" as InvoiceStage,
      advancePercent: "50",
      vat: true,
      terms: DEFAULT_TERMS,
    };
  });

  const [count] = useState(initial.count);
  const [quotationId] = useState(initial.quotationId);
  const [fromQuotationNumber] = useState(initial.fromQuotationNumber);
  const [number, setNumber] = useState(initial.number);
  const [clientId, setClientId] = useState(initial.clientId);
  const [clientName, setClientName] = useState(initial.clientName);
  const [clientAddress, setClientAddress] = useState(initial.clientAddress);
  const [clientTrn, setClientTrn] = useState(initial.clientTrn);
  const [project, setProject] = useState(initial.project);
  const [subject, setSubject] = useState(initial.subject);
  const [poNumber, setPoNumber] = useState(initial.poNumber);
  const [issueDate, setIssueDate] = useState(initial.issueDate);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [lines, setLines] = useState<EditLine[]>(initial.lines);
  const [stage, setStage] = useState<InvoiceStage>(initial.stage);
  const [advancePercent, setAdvancePercent] = useState(initial.advancePercent);
  const [vat, setVat] = useState(initial.vat);
  const [terms, setTerms] = useState(initial.terms);
  const [busy, setBusy] = useState<"draft" | "pdf" | null>(null);

  const pdfBlocked = studioMissing.length > 0;

  const pickClient = (id: string) => {
    setClientId(id);
    const client = clients.find((c) => c.id === id);
    if (client) {
      setClientName(client.name);
      setClientAddress(client.address);
      setClientTrn(client.trn);
      // Choosing a client only changes the code in the middle; the count stays.
      setNumber(`TW9Y-${client.code}-${count}`);
    } else {
      setClientName("");
      setClientAddress("");
      setClientTrn("");
    }
  };

  const setLine = (index: number, key: keyof EditLine, value: string) =>
    setLines((list) => list.map((line, i) => (i === index ? { ...line, [key]: value } : line)));

  const addLine = () => setLines((list) => [...list, blankLine]);
  const removeLine = (index: number) =>
    setLines((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));

  const paperData: InvoicePaperData = useMemo(
    () => ({
      number,
      issueDate,
      dueDate,
      subject,
      project,
      poNumber,
      clientName: clientName || (clientId ? "" : "Choose a client"),
      clientAddress,
      clientTrn,
      lines: lines.map(toInvoiceLine),
      vat,
      stage,
      advancePercent: Number(advancePercent) || 0,
      terms,
    }),
    [
      number, issueDate, dueDate, subject, project, poNumber, clientName, clientId,
      clientAddress, clientTrn, lines, vat, stage, advancePercent, terms,
    ],
  );

  const totals = useMemo(() => computeInvoiceTotals(paperData), [paperData]);

  const buildPayload = (status: "draft" | "issued") => ({
    count,
    number: number.trim(),
    status,
    clientId: clientId || null,
    clientName: clientName.trim(),
    clientAddress: clientAddress.trim(),
    clientTrn: clientTrn.trim(),
    quotationId,
    project: project.trim(),
    subject: subject.trim(),
    poNumber: poNumber.trim(),
    issueDate: issueDate || null,
    dueDate: dueDate || null,
    lines: lines.map(toInvoiceLine),
    vat,
    stage,
    advancePercent: Number(advancePercent) || 0,
    terms: terms.trim() || DEFAULT_TERMS,
  });

  const persist = async (status: "draft" | "issued"): Promise<Invoice> => {
    const body = JSON.stringify(buildPayload(status));
    if (isEditing && invoice) {
      return api<Invoice>(`/api/invoices/${invoice.id}`, { method: "PUT", body });
    }
    return api<Invoice>("/api/invoices", { method: "POST", body });
  };

  const saveDraft = async () => {
    if (busy) return;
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
    if (busy) return;
    if (pdfBlocked) {
      toast("The studio's TRN, IBAN and account name must be set first.", "error");
      return;
    }
    setBusy("pdf");
    try {
      const saved = await persist("issued");
      onSaved(saved, !isEditing);
      // The route returns the file as an attachment; an anchor click downloads it.
      const link = document.createElement("a");
      link.href = `/api/invoices/${saved.id}/pdf`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast("Invoice saved. The PDF is downloading.");
      onBack();
    } catch (caught) {
      toast((caught as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-1.5 text-smoke hover:text-ink"
      >
        <ArrowLeft size={17} strokeWidth={1.5} /> All invoices
      </button>
      <h1 className="mt-1 text-4xl font-light tracking-[-0.035em] sm:text-5xl">
        {isEditing ? invoice!.number : "New invoice"}
      </h1>
      {fromQuotationNumber && (
        <p className="mt-1 text-[0.9rem] text-smoke">From quotation {fromQuotationNumber}</p>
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
            <label htmlFor="inv-client" className="mt-2 mb-1.5 block text-[0.9rem] font-medium">
              Bill to
            </label>
            <select
              id="inv-client"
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
            {clientName && (
              <dl className="mt-4 grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-xl bg-limewash p-4 text-[0.9rem]">
                <dt className="text-smoke">Address</dt>
                <dd>{clientAddress || "—"}</dd>
                <dt className="text-smoke">Client’s TRN</dt>
                <dd>{clientTrn || "—"}</dd>
              </dl>
            )}
          </Card>

          {/* Details */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Details</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField label="Invoice number" id="inv-number" value={number} onChange={setNumber}
                placeholder="TW9Y-STAY-118" hint="Carries on the count from the last invoice" />
              <TextField label="Project name" id="inv-project" value={project} onChange={setProject}
                placeholder="Creek Vista Grande" />
              <TextField label="Date of issue" id="inv-issue" type="date" value={issueDate} onChange={setIssueDate} />
              <TextField label="Due date" id="inv-due" type="date" value={dueDate} onChange={setDueDate} />
              <TextField label="Subject" id="inv-subject" value={subject} onChange={setSubject}
                placeholder="Interior design works" />
              <TextField label="PO number" id="inv-po" value={poNumber} onChange={setPoNumber}
                placeholder="e.g. PO-2026-014 (optional)" />
            </div>
            <p className="mt-5 text-[0.9rem] text-smoke">
              Your TRN{studio.trn ? `, ${studio.trn},` : ""} is printed on every invoice.
            </p>
          </Card>

          {/* Work and amount */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Work and amount</h2>
            <div className="flex flex-col gap-5">
              {lines.map((line, index) => (
                <fieldset
                  key={index}
                  className="border-0 border-b border-ink/10 pb-5 last:border-b-0 last:pb-0"
                >
                  <legend className="text-[0.8rem] text-smoke">Line {index + 1}</legend>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <LineField label="Service" value={line.service} placeholder="Interior design works"
                      onChange={(v) => setLine(index, "service", v)} />
                    <LineField label="Description" value={line.description}
                      placeholder="Apartment 2910, Creek Vista Grande"
                      onChange={(v) => setLine(index, "description", v)} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <LineField label="Floor" value={line.floor} className="flex-[0_0_84px]"
                      placeholder="29" onChange={(v) => setLine(index, "floor", v)} />
                    <LineField label="Payment %" type="number" value={line.percent}
                      className="flex-[0_0_110px]" placeholder="100"
                      onChange={(v) => setLine(index, "percent", v)} />
                    <LineField label="Amount, AED" type="number" value={line.amount}
                      className="flex-[1_1_120px]" placeholder="24000"
                      onChange={(v) => setLine(index, "amount", v)} />
                    <button
                      type="button"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() => removeLine(index)}
                      disabled={lines.length === 1}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-smoke hover:bg-ink/5 hover:text-ink disabled:opacity-30"
                    >
                      <Trash2 size={17} strokeWidth={1.5} />
                    </button>
                  </div>
                </fieldset>
              ))}
            </div>
            <button
              type="button"
              onClick={addLine}
              className={cn(buttonStyles("ghost"), "mt-4")}
            >
              <Plus size={16} strokeWidth={1.75} /> Add another line
            </button>
          </Card>

          {/* Payment */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Payment</h2>
            <p id="stage-label" className="mb-1.5 text-[0.9rem] font-medium">
              This invoice is for the
            </p>
            <div role="radiogroup" aria-labelledby="stage-label" className="grid grid-cols-2 gap-2">
              {(
                [
                  { key: "advance", label: "Advance", help: "The first payment, before work starts" },
                  { key: "final", label: "Final", help: "The balance, after the advance" },
                ] as const
              ).map((option) => {
                const on = stage === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setStage(option.key)}
                    className={cn(
                      "min-h-16 rounded-xl border px-4 py-2.5 text-left transition-colors",
                      on ? "border-ink bg-ink text-chalk" : "border-ink/18 bg-white hover:border-ink/45",
                    )}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="block text-[0.85rem] opacity-75">{option.help}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-end gap-5">
              <LineField label="Advance, %" type="number" value={advancePercent}
                className="flex-[0_0_150px]" placeholder="50" onChange={setAdvancePercent} />
              <label className="flex min-h-12 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={vat}
                  onChange={(event) => setVat(event.target.checked)}
                  className="h-[18px] w-[18px] accent-ink"
                />
                Add 5% VAT
              </label>
            </div>
            <label htmlFor="inv-terms" className="mt-5 mb-1.5 block text-[0.9rem] font-medium">
              Terms
            </label>
            <input
              id="inv-terms"
              type="text"
              value={terms}
              placeholder="Payment to be received within 14 days"
              onChange={(event) => setTerms(event.target.value)}
              className={inputStyles}
            />
            <dl className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t border-ink/10 pt-5">
              <dt className="text-smoke">Subtotal</dt>
              <dd className="text-right tabular-nums">{money(totals.subtotal)}</dd>
              <dt className="text-smoke">VAT 5%</dt>
              <dd className="text-right tabular-nums">{money(totals.vat)}</dd>
              <dt className="text-smoke">Total</dt>
              <dd className="text-right tabular-nums">{money(totals.total)}</dd>
              <dt className="text-lg font-medium">{totals.dueLabel}</dt>
              <dd className="text-right text-lg font-medium tabular-nums">{money(totals.due)}</dd>
            </dl>
            <p className="mt-2 text-[0.9rem] text-smoke">
              The amount in words is written on the invoice for you.
            </p>
          </Card>

          {pdfBlocked && (
            <p className="text-[0.9rem] text-[#8f2f1c]">
              Download PDF is off until the studio’s {studioMissing.join(", ")} are set.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.9rem] text-smoke">
              Saved invoices stay in your list, so you can download them again.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={saveDraft}
                disabled={busy !== null}
                className={cn(buttonStyles("ghost"), "h-12")}
              >
                {busy === "draft" ? "Saving…" : "Save draft"}
              </button>
              <button
                type="button"
                onClick={downloadPdf}
                disabled={busy !== null || pdfBlocked}
                className={cn(buttonStyles("primary"), "h-12")}
              >
                <Download size={17} strokeWidth={1.6} />
                {busy === "pdf" ? "Saving…" : "Download PDF"}
              </button>
            </div>
          </div>
        </form>

        {/* Preview */}
        <aside
          aria-label="Invoice preview"
          className="flex-[1_1_520px] self-start lg:sticky lg:top-24"
        >
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="text-[0.9rem] font-medium">Preview</h2>
            <span className="text-[0.8rem] text-smoke">A4, updates as you type</span>
          </div>
          <div className="rounded-3xl bg-[#e6e4dd] p-5 sm:p-7">
            <ScaledPaper>
              <InvoicePaper data={paperData} studio={studio} />
            </ScaledPaper>
          </div>
        </aside>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                      */
/* -------------------------------------------------------------------------- */

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-ink/10 bg-white p-7">{children}</section>;
}

function TextField({
  label,
  id,
  value,
  onChange,
  type = "text",
  hint,
  placeholder,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.9rem] font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={inputStyles}
      />
      {hint && <p className="mt-1.5 text-[0.8rem] text-smoke">{hint}</p>}
    </div>
  );
}

function LineField({
  label,
  value,
  onChange,
  type = "text",
  className,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
  placeholder?: string;
}) {
  return (
    <label className={cn("block text-[0.9rem] font-medium", className)}>
      {label}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputStyles, "mt-1.5 font-normal")}
      />
    </label>
  );
}

/**
 * Scales the fixed 794px invoice sheet down to fit its container, capped at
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
        <div style={{ width: 794, height: 1123, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
