import { LogoMark } from "@/components/site/Logo";
import { money } from "@/lib/invoice-math";
import {
  computeQuotationTotals,
  itemAmount,
  quoteLongDate,
  splitItemDescription,
  termsToBullets,
} from "@/lib/quotation-math";
import type { QuotationPaperData } from "@/lib/quotation-paper";
import type { StudioDetails } from "@/lib/studio";

/**
 * The A4 quotation (794 x 1123 px at 96 dpi), built from the studio's design
 * reference (design_handoff_w9y_quotations/QuotePaper.dc.html). This is the
 * on-screen version, drawn in the editor's live preview at 68% scale. The PDF
 * (quotation-pdf.tsx) mirrors it, and every figure comes from quotation-math.
 */

const DASH = "—";
const FONT = "var(--font-neue-haas), 'Helvetica Neue', Arial, sans-serif";
const INK = "#1b1a17";
const SMOKE = "#6f6c65";
const LIMEWASH = "#efeee9";
const STONE = "#dcdad2";

export function QuotationPaper({
  data,
  studio,
}: {
  data: QuotationPaperData;
  studio: StudioDetails;
}) {
  const totals = computeQuotationTotals(data);
  const bullets = termsToBullets(data.terms);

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
            Quotation
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 500 }}>{studio.name}</p>
          <p style={{ margin: 0 }}>{studio.contactName}</p>
          <p style={{ margin: 0 }}>{studio.phone}</p>
          <p style={{ margin: 0 }}>{studio.email}</p>
        </div>
      </header>

      {/* Three facts */}
      <section style={{ display: "flex", gap: 40, padding: "28px 56px 0" }}>
        <div style={{ flex: "0 0 130px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: SMOKE }}>Quotation no.</p>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{data.number || DASH}</p>
        </div>
        <div style={{ flex: "0 0 170px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: SMOKE }}>Date</p>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>
            {quoteLongDate(data.quoteDate) || DASH}
          </p>
        </div>
        <div style={{ flex: "1 1 0" }}>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: SMOKE }}>Prepared for</p>
          <p style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 500 }}>
            {data.clientName || DASH}
          </p>
          <p style={{ margin: 0, color: SMOKE }}>{data.clientAddress}</p>
        </div>
      </section>

      {/* Items table */}
      <section style={{ flex: "1 1 auto", padding: "36px 56px 0" }}>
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
              <th
                scope="col"
                style={{
                  width: "52%",
                  padding: "0 12px 10px 0",
                  borderBottom: `1px solid ${INK}`,
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                Item description
              </th>
              {(["Qty", "Price", "Total"] as const).map((label, i) => (
                <th
                  key={label}
                  scope="col"
                  style={{
                    width: i === 0 ? "10%" : "19%",
                    padding: i === 2 ? "0 0 10px" : "0 12px 10px 0",
                    borderBottom: `1px solid ${INK}`,
                    fontSize: 12,
                    fontWeight: 500,
                    textAlign: "right",
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => {
              const { title, detail } = splitItemDescription(item.description);
              return (
                <tr key={index}>
                  <th
                    scope="row"
                    style={{
                      padding: "11px 12px 11px 0",
                      borderBottom: `1px solid ${STONE}`,
                      verticalAlign: "top",
                      fontWeight: 400,
                    }}
                  >
                    <span style={{ display: "block", fontWeight: 500 }}>{title || DASH}</span>
                    {detail && (
                      <span style={{ display: "block", whiteSpace: "pre-line", color: SMOKE }}>
                        {detail}
                      </span>
                    )}
                  </th>
                  <td
                    style={{
                      padding: "11px 12px 11px 0",
                      borderBottom: `1px solid ${STONE}`,
                      verticalAlign: "top",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {item.qty ? String(item.qty) : ""}
                  </td>
                  <td
                    style={{
                      padding: "11px 12px 11px 0",
                      borderBottom: `1px solid ${STONE}`,
                      verticalAlign: "top",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {money(item.price)}
                  </td>
                  <td
                    style={{
                      padding: "11px 0",
                      borderBottom: `1px solid ${STONE}`,
                      verticalAlign: "top",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {money(itemAmount(item))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Bottom block: terms + totals */}
      <section
        style={{ display: "flex", alignItems: "flex-end", gap: 48, padding: "0 56px 32px" }}
      >
        <div style={{ flex: "1 1 0" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 500 }}>Terms and conditions</h2>
          <ul style={{ margin: "0 0 20px", padding: "0 0 0 16px" }}>
            {bullets.map((term, index) => (
              <li key={index} style={{ margin: "0 0 3px" }}>
                {term}
              </li>
            ))}
          </ul>
          <p style={{ margin: "0 0 10px" }}>
            <span style={{ display: "block", fontWeight: 500 }}>Payable to</span>
            {studio.accountName || DASH}
          </p>
          <p style={{ margin: 0 }}>
            <span style={{ display: "block", fontWeight: 500 }}>Bank details</span>
            {studio.accountName || DASH}
          </p>
          <p style={{ margin: 0 }}>IBAN: {studio.iban || DASH}</p>
        </div>
        <div style={{ flex: "0 0 300px" }}>
          <Row label="Subtotal" value={money(totals.subtotal)} />
          {data.vat && <Row label="VAT 5%" value={money(totals.vat)} />}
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
            <span>Grand total</span>
            <span style={{ fontSize: 17, fontVariantNumeric: "tabular-nums" }}>
              {money(totals.total)}
            </span>
          </div>
          {/* 84px of clear space, then the signature rule. The owner adds her
              signature and stamp after she downloads the PDF. */}
          <p
            style={{
              margin: "84px 0 0",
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
        <span>{studio.phone}</span>
        <span>{studio.email}</span>
        <span>thew9y.com</span>
      </footer>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "7px 0" }}>
      <span style={{ color: SMOKE }}>{label}</span>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}
