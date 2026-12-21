"use client";

import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { QuotationPaper } from "@/components/manager/QuotationPaper";
import { api, buttonStyles, inputStyles, useToast } from "@/components/manager/ui";
import { money } from "@/lib/invoice-math";
import {
  computeQuotationTotals,
  itemAmount,
  suggestedQuotationNumber,
} from "@/lib/quotation-math";
import type { QuotationPaperData } from "@/lib/quotation-paper";
import type { StudioDetails } from "@/lib/studio";
import type { Client } from "@/types/client";
import {
  DEFAULT_QUOTATION_TERMS,
  type Quotation,
  type QuotationItem,
} from "@/types/quotation";
import { cn } from "@/lib/utils";

/** The item shape while editing: everything a string, so inputs behave. */
type EditItem = { description: string; qty: string; price: string };

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function toEditItem(item: QuotationItem): EditItem {
  return {
    description: item.description,
    qty: item.qty ? String(item.qty) : "",
    price: item.price ? String(item.price) : "",
  };
}

function toItem(item: EditItem): QuotationItem {
  return {
    description: item.description.trim(),
    qty: Math.round(Number(item.qty) || 0),
    price: Number(item.price) || 0,
  };
}

const blankItem: EditItem = { description: "", qty: "1", price: "" };

type Props = {
  /** The quotation being edited, or null for a brand-new one. */
  quotation: Quotation | null;
  /** When true, `quotation` is a template: a fresh number and today's date. */
  duplicate?: boolean;
  clients: Client[];
  studio: StudioDetails;
  studioMissing: string[];
  nextCount: number;
  onBack: () => void;
  onSaved: (quotation: Quotation, isNew: boolean) => void;
  onAddClient: () => void;
};

export function QuotationEditor({
  quotation,
  duplicate = false,
  clients,
  studio,
  studioMissing,
  nextCount,
  onBack,
  onSaved,
  onAddClient,
}: Props) {
  const toast = useToast();
  const isEditing = Boolean(quotation) && !duplicate;

  const [initial] = useState(() => {
    const source = quotation;
    if (source && isEditing) {
      return {
        count: source.count,
        number: source.number,
        clientId: source.clientId ?? "",
        clientName: source.clientName,
        clientAddress: source.clientAddress,
        quoteDate: source.quoteDate ?? todayIso(),
        items: source.items.length ? source.items.map(toEditItem) : [blankItem],
        vat: source.vat,
        terms: source.terms || DEFAULT_QUOTATION_TERMS,
      };
    }
    if (source && duplicate) {
      return {
        count: nextCount,
        number: suggestedQuotationNumber(nextCount),
        clientId: source.clientId ?? "",
        clientName: source.clientName,
        clientAddress: source.clientAddress,
        quoteDate: todayIso(),
        items: source.items.length ? source.items.map(toEditItem) : [blankItem],
        vat: source.vat,
        terms: source.terms || DEFAULT_QUOTATION_TERMS,
      };
    }
    return {
      count: nextCount,
      number: suggestedQuotationNumber(nextCount),
      clientId: "",
      clientName: "",
      clientAddress: "",
      quoteDate: todayIso(),
      items: [blankItem],
      vat: true,
      terms: DEFAULT_QUOTATION_TERMS,
    };
  });

  const [count] = useState(initial.count);
  const [number, setNumber] = useState(initial.number);
  const [clientId, setClientId] = useState(initial.clientId);
  const [clientName, setClientName] = useState(initial.clientName);
  const [clientAddress, setClientAddress] = useState(initial.clientAddress);
  const [quoteDate, setQuoteDate] = useState(initial.quoteDate);
  const [items, setItems] = useState<EditItem[]>(initial.items);
  const [vat, setVat] = useState(initial.vat);
  const [terms, setTerms] = useState(initial.terms);
  const [busy, setBusy] = useState<"draft" | "pdf" | null>(null);

  const pdfBlocked = studioMissing.length > 0;

  const pickClient = (id: string) => {
    setClientId(id);
    const client = clients.find((c) => c.id === id);
    // The quotation number does not depend on the client; only the copy changes.
    setClientName(client ? client.name : "");
    setClientAddress(client ? client.address : "");
  };

  const setItem = (index: number, key: keyof EditItem, value: string) =>
    setItems((list) => list.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  const addItem = () => setItems((list) => [...list, blankItem]);
  const removeItem = (index: number) =>
    setItems((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));

  const paperData: QuotationPaperData = useMemo(
    () => ({
      number,
      quoteDate,
      clientName: clientName || (clientId ? "" : "Choose a client"),
      clientAddress,
      items: items.map(toItem),
      vat,
      terms,
    }),
    [number, quoteDate, clientName, clientId, clientAddress, items, vat, terms],
  );

  const totals = useMemo(() => computeQuotationTotals(paperData), [paperData]);

  const buildPayload = (status: "draft" | "issued") => ({
    count,
    number: number.trim(),
    status,
    clientId: clientId || null,
    clientName: clientName.trim(),
    clientAddress: clientAddress.trim(),
    quoteDate: quoteDate || null,
    items: items.map(toItem),
    vat,
    terms: terms.trim() || DEFAULT_QUOTATION_TERMS,
  });

  const persist = async (status: "draft" | "issued"): Promise<Quotation> => {
    const body = JSON.stringify(buildPayload(status));
    if (isEditing && quotation) {
      return api<Quotation>(`/api/quotations/${quotation.id}`, { method: "PUT", body });
    }
    return api<Quotation>("/api/quotations", { method: "POST", body });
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
      toast("The studio's IBAN and account name must be set first.", "error");
      return;
    }
    setBusy("pdf");
    try {
      const saved = await persist("issued");
      onSaved(saved, !isEditing);
      const link = document.createElement("a");
      link.href = `/api/quotations/${saved.id}/pdf`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast("Quotation saved. The PDF is downloading.");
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
        <ArrowLeft size={17} strokeWidth={1.5} /> All quotations
      </button>
      <h1 className="mt-1 text-4xl font-light tracking-[-0.035em] sm:text-5xl">
        {isEditing ? `Quotation ${quotation!.number}` : "New quotation"}
      </h1>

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
            <label htmlFor="quo-client" className="mt-2 mb-1.5 block text-[0.9rem] font-medium">
              Prepared for
            </label>
            <select
              id="quo-client"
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
              </dl>
            )}
          </Card>

          {/* Details */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Details</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="quo-number" className="mb-1.5 block text-[0.9rem] font-medium">
                  Quotation number
                </label>
                <input
                  id="quo-number"
                  type="text"
                  value={number}
                  placeholder="103"
                  onChange={(event) => setNumber(event.target.value)}
                  className={inputStyles}
                />
                <p className="mt-1.5 text-[0.8rem] text-smoke">
                  Carries on from the last quotation
                </p>
              </div>
              <div>
                <label htmlFor="quo-date" className="mb-1.5 block text-[0.9rem] font-medium">
                  Date
                </label>
                <input
                  id="quo-date"
                  type="date"
                  value={quoteDate}
                  onChange={(event) => setQuoteDate(event.target.value)}
                  className={inputStyles}
                />
              </div>
            </div>
          </Card>

          {/* Items */}
          <Card>
            <h2 className="mb-4 text-xl font-normal tracking-[-0.01em]">Items</h2>
            <div className="flex flex-col gap-5">
              {items.map((item, index) => (
                <fieldset
                  key={index}
                  className="border-0 border-b border-ink/10 pb-5 last:border-b-0 last:pb-0"
                >
                  <legend className="text-[0.8rem] text-smoke">Item {index + 1}</legend>
                  <label className="mt-2 block text-[0.9rem] font-medium">
                    Item description
                    <textarea
                      rows={2}
                      value={item.description}
                      placeholder="What it is, then where it is on a second line"
                      onChange={(event) => setItem(index, "description", event.target.value)}
                      className={cn(inputStyles, "mt-1.5 h-auto resize-y py-3 font-normal leading-normal")}
                    />
                  </label>
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <label className="flex-[0_0_96px] text-[0.9rem] font-medium">
                      Quantity
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={item.qty}
                        placeholder="1"
                        onChange={(event) => setItem(index, "qty", event.target.value)}
                        className={cn(inputStyles, "mt-1.5 font-normal")}
                      />
                    </label>
                    <label className="flex-[1_1_120px] text-[0.9rem] font-medium">
                      Price, AED
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.price}
                        placeholder="22000"
                        onChange={(event) => setItem(index, "price", event.target.value)}
                        className={cn(inputStyles, "mt-1.5 font-normal")}
                      />
                    </label>
                    <div className="flex-[1_1_100px]">
                      <span className="block text-[0.9rem] font-medium">Total</span>
                      <span className="mt-1.5 flex h-12 items-center tabular-nums">
                        {money(itemAmount(item))}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove item ${index + 1}`}
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-smoke hover:bg-ink/5 hover:text-ink disabled:opacity-30"
                    >
                      <Trash2 size={17} strokeWidth={1.5} />
                    </button>
                  </div>
                </fieldset>
              ))}
            </div>
            <button type="button" onClick={addItem} className={cn(buttonStyles("ghost"), "mt-4")}>
              <Plus size={16} strokeWidth={1.75} /> Add another item
            </button>
          </Card>

          {/* Total and terms */}
          <Card>
            <h2 className="mb-2 text-xl font-normal tracking-[-0.01em]">Total and terms</h2>
            <label className="flex min-h-12 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={vat}
                onChange={(event) => setVat(event.target.checked)}
                className="h-[18px] w-[18px] accent-ink"
              />
              Add 5% VAT
            </label>
            <label htmlFor="quo-terms" className="mt-3 mb-1.5 block text-[0.9rem] font-medium">
              Terms and conditions
            </label>
            <textarea
              id="quo-terms"
              rows={4}
              value={terms}
              onChange={(event) => setTerms(event.target.value)}
              className={cn(inputStyles, "h-auto resize-y py-3 font-normal leading-normal")}
            />
            <p className="mt-1.5 text-[0.8rem] text-smoke">
              One term per line. Each line prints as its own point.
            </p>
            <dl className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t border-ink/10 pt-5">
              <dt className="text-smoke">Subtotal</dt>
              <dd className="text-right tabular-nums">{money(totals.subtotal)}</dd>
              <dt className="text-smoke">VAT 5%</dt>
              <dd className="text-right tabular-nums">{money(totals.vat)}</dd>
              <dt className="text-lg font-medium">Grand total</dt>
              <dd className="text-right text-lg font-medium tabular-nums">{money(totals.total)}</dd>
            </dl>
            <p className="mt-2 text-[0.9rem] text-smoke">
              Payable to and your bank details are printed on every quotation.
            </p>
          </Card>

          {pdfBlocked && (
            <p className="text-[0.9rem] text-[#8f2f1c]">
              Download PDF is off until the studio’s {studioMissing.join(", ")} are set.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.9rem] text-smoke">
              Saved quotations stay in your list, so you can download them again.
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
          aria-label="Quotation preview"
          className="flex-[1_1_520px] self-start lg:sticky lg:top-24"
        >
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="text-[0.9rem] font-medium">Preview</h2>
            <span className="text-[0.8rem] text-smoke">A4, updates as you type</span>
          </div>
          <div className="rounded-3xl bg-[#e6e4dd] p-5 sm:p-7">
            <ScaledPaper>
              <QuotationPaper data={paperData} studio={studio} />
            </ScaledPaper>
          </div>
        </aside>
      </div>
    </>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-ink/10 bg-white p-7">{children}</section>;
}

/**
 * Scales the fixed 794px quotation sheet down to fit its container, capped at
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
          style={{ width: 794, height: 1123, transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
