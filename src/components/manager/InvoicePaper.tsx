import { LogoMark } from "@/components/site/Logo";
import { computeInvoiceTotals, inWords, longDate, money } from "@/lib/invoice-math";
import type { InvoicePaperData } from "@/lib/invoice-paper";
import type { StudioDetails } from "@/lib/studio";

/**
 * The A4 tax invoice (794 x 1123 px at 96 dpi), built from the studio's
 * design reference (design_handoff_w9y_invoices/InvoicePaper.dc.html). This is
 * the on-screen version, drawn in the editor's live preview at 68% scale. The
 * PDF (invoice-pdf.tsx) mirrors it, and every figure comes from invoice-math.
 */

const DASH = "—";
const FONT = "var(--font-neue-haas), 'Helvetica Neue', Arial, sans-serif";
const INK = "#1b1a17";
const SMOKE = "#6f6c65";
const LIMEWASH = "#efeee9";
const STONE = "#dcdad2";

function percentLabel(percent: number | null): string {
  return percent === null ? "" : `${percent}%`;
}

export function InvoicePaper({
  data,
  studio,
}: {
  data: InvoicePaperData;
  studio: StudioDetails;
}) {
  const totals = computeInvoiceTotals(data);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        width: 794,
        height: 1123,
        background: "#ffffff",
        color: INK,
        fontFamily: FONT,
        fontSize: 13,
        lineHeight: 1.45,
        WebkitFontSmoothing: "antialiased",
      }}
    >
      {/* Header band */}
      <header
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 32,
          padding: "40px 56px 28px",
          background: LIMEWASH,
        }}
      >
        <div>
          <LogoMark className="block h-9 w-auto" title={studio.name} />
          <h1
            style={{
              margin: "30px 0 0",
              fontSize: 46,
              lineHeight: 1,
              letterSpacing: "-0.035em",
              fontWeight: 300,
            }}
          >
            Tax Invoice
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 500 }}>{studio.name}</p>
          <p style={{ margin: 0 }}>{studio.contactName}</p>
          <p style={{ margin: 0 }}>{studio.phone}</p>
          <p style={{ margin: 0 }}>{studio.email}</p>
        </div>
      </header>

      {/* Two columns: invoice details and bill to */}
      <section style={{ display: "flex", gap: 48, padding: "28px 56px 0" }}>
        <div style={{ flex: "1 1 0" }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 500 }}>Invoice details</h2>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "104px minmax(0, 1fr)",
              gap: "6px 12px",
              margin: 0,
            }}
          >
            <dt style={{ color: SMOKE }}>Invoice #</dt>
            <dd style={{ margin: 0, fontWeight: 500 }}>{data.number || DASH}</dd>
            <dt style={{ color: SMOKE }}>Date of issue</dt>
            <dd style={{ margin: 0 }}>{longDate(data.issueDate) || DASH}</dd>
            <dt style={{ color: SMOKE }}>Due date</dt>
            <dd style={{ margin: 0 }}>{longDate(data.dueDate) || DASH}</dd>
            <dt style={{ color: SMOKE }}>Subject</dt>
            <dd style={{ margin: 0 }}>{data.subject || DASH}</dd>
            <dt style={{ color: SMOKE }}>Project</dt>
            <dd style={{ margin: 0 }}>{data.project || DASH}</dd>
            <dt style={{ color: SMOKE }}>PO number</dt>
            <dd style={{ margin: 0 }}>{data.poNumber || DASH}</dd>
            <dt style={{ color: SMOKE }}>TRN</dt>
            <dd style={{ margin: 0 }}>{studio.trn || DASH}</dd>
          </dl>
        </div>
        <div style={{ flex: "1 1 0" }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 500 }}>Bill to</h2>
          <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 500 }}>
            {data.clientName || DASH}
          </p>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "64px minmax(0, 1fr)",
              gap: "6px 12px",
              margin: 0,
            }}
          >
            <dt style={{ color: SMOKE }}>Address</dt>
            <dd style={{ margin: 0 }}>{data.clientAddress || DASH}</dd>
            <dt style={{ color: SMOKE }}>TRN</dt>
            <dd style={{ margin: 0 }}>{data.clientTrn || DASH}</dd>
          </dl>
        </div>
      </section>

      {/* Lines table */}
      <section style={{ flex: "1 1 auto", padding: "28px 56px 0" }}>
        <table
          style={{
            width: "100%",
            textAlign: "left",
            borderCollapse: "separate",
            borderSpacing: 0,
          }}
        >
          <thead>
            <tr>
              {(
                [
                  ["Service", "24%", "left"],
                  ["Description", "35%", "left"],
                  ["Floor", "8%", "left"],
                  ["Percentage payment", "15%", "left"],
                  ["Amount", "18%", "right"],
                ] as const
              ).map(([label, width, align]) => (
                <th
                  key={label}
                  scope="col"
                  style={{
                    width,
                    padding: align === "right" ? "0 0 10px" : "0 12px 10px 0",
                    borderBottom: `1px solid ${INK}`,
                    fontSize: 12,
                    fontWeight: 500,
                    textAlign: align,
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.lines.map((line, index) => (
              <tr key={index}>
                <th
                  scope="row"
                  style={{
                    padding: "9px 12px 9px 0",
                    borderBottom: `1px solid ${STONE}`,
                    fontWeight: 500,
                    verticalAlign: "top",
                  }}
                >
                  {line.service || DASH}
                </th>
                <td
                  style={{
                    padding: "9px 12px 9px 0",
                    borderBottom: `1px solid ${STONE}`,
                    verticalAlign: "top",
                  }}
                >
                  {line.description || DASH}
                </td>
                <td
                  style={{
                    padding: "9px 12px 9px 0",
                    borderBottom: `1px solid ${STONE}`,
                    verticalAlign: "top",
                  }}
                >
                  {line.floor || DASH}
                </td>
                <td
                  style={{
                    padding: "9px 12px 9px 0",
                    borderBottom: `1px solid ${STONE}`,
                    verticalAlign: "top",
                  }}
                >
                  {percentLabel(line.percent)}
                </td>
                <td
                  style={{
                    padding: "9px 0",
                    borderBottom: `1px solid ${STONE}`,
                    textAlign: "right",
                    verticalAlign: "top",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {money(line.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Bottom block: terms + totals */}
      <section
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 48,
          padding: "0 56px 32px",
        }}
      >
        <div style={{ flex: "1 1 0" }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 500 }}>Terms</h2>
          <p style={{ margin: "0 0 10px" }}>{data.terms || DASH}</p>
          <p style={{ margin: "0 0 10px" }}>
            <span style={{ fontWeight: 500 }}>Payable to:</span> {studio.accountName || DASH}
          </p>
          <p style={{ margin: 0 }}>
            <span style={{ fontWeight: 500 }}>Bank details:</span> {studio.accountName || DASH}
          </p>
          <p style={{ margin: "0 0 18px" }}>IBAN: {studio.iban || DASH}</p>
          <p style={{ margin: "0 0 4px", fontWeight: 500 }}>Payment to be received</p>
          <p style={{ margin: 0, fontSize: 12, letterSpacing: "0.02em" }}>{inWords(totals.due)}</p>
        </div>
        <div style={{ flex: "0 0 300px" }}>
          <Row label="Subtotal" value={money(totals.subtotal)} muted />
          {data.vat && <Row label="VAT 5%" value={money(totals.vat)} muted />}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 0",
              borderTop: `1px solid ${INK}`,
              fontWeight: 500,
            }}
          >
            <span>Total</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{money(totals.total)}</span>
          </div>
          {totals.showReceived && (
            <Row label={totals.receivedLabel} value={money(totals.advance)} muted />
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginTop: 8,
              padding: "12px 14px",
              background: LIMEWASH,
              fontWeight: 500,
            }}
          >
            <span>{totals.dueLabel}</span>
            <span style={{ fontSize: 17, fontVariantNumeric: "tabular-nums" }}>
              {money(totals.due)}
            </span>
          </div>
          <p
            style={{
              margin: "44px 0 0",
              paddingTop: 8,
              borderTop: `1px solid ${INK}`,
              fontSize: 12,
              color: SMOKE,
            }}
          >
            Authorised signatory
          </p>
        </div>
      </section>

      {/* Footer band */}
      <footer
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "18px 56px",
          background: LIMEWASH,
          fontSize: 12,
          color: SMOKE,
        }}
      >
        <span>thew9y.com</span>
        <span>Dubai, United Arab Emirates</span>
      </footer>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "7px 0" }}>
      <span style={muted ? { color: SMOKE } : undefined}>{label}</span>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}
