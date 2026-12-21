import path from "path";
import {
  Document,
  Font,
  G,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { LOGO_MARK_PATHS } from "@/components/site/Logo";
import { computeInvoiceTotals, inWords, longDate, money } from "@/lib/invoice-math";
import { invoiceToPaperData, type InvoicePaperData } from "@/lib/invoice-paper";
import type { StudioDetails } from "@/lib/studio";
import type { Invoice } from "@/types/invoice";

/**
 * The server-rendered PDF of the A4 tax invoice. It mirrors InvoicePaper.tsx
 * exactly — same layout, same wording — and every figure comes from the shared
 * invoice-math module, recalculated on the server. The text is real (not an
 * image of the page), so the PDF is selectable and searchable.
 */

const INK = "#1b1a17";
const SMOKE = "#6f6c65";
const LIMEWASH = "#efeee9";
const STONE = "#dcdad2";
const DASH = "—";

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  Font.register({
    family: "Neue Haas",
    fonts: [
      { src: path.join(dir, "NeueHaasDisplayLight.ttf"), fontWeight: 300 },
      { src: path.join(dir, "NeueHaasDisplayRoman.ttf"), fontWeight: 400 },
      { src: path.join(dir, "NeueHaasDisplayMediu.ttf"), fontWeight: 500 },
    ],
  });
  // The long amount-in-words line must not be broken mid-word by the layout.
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

// The design sheet is measured in CSS pixels at 96 dpi (794 x 1123 px = A4).
// PDF units are points at 72 dpi, so every dimension is scaled by 72/96 = 0.75
// to land the same layout on a real A4 page.
const S = 0.75;
const pt = (px: number) => px * S;

const styles = StyleSheet.create({
  page: {
    fontFamily: "Neue Haas",
    fontSize: pt(13),
    lineHeight: 1.45,
    color: INK,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: LIMEWASH,
    paddingTop: pt(40),
    paddingBottom: pt(28),
    paddingHorizontal: pt(56),
  },
  title: { marginTop: pt(30), fontSize: pt(46), fontWeight: 300, letterSpacing: pt(46) * -0.035 },
  contact: { textAlign: "right" },
  contactName: { fontSize: pt(16), fontWeight: 500, marginBottom: pt(8) },
  columns: { flexDirection: "row", paddingHorizontal: pt(56), paddingTop: pt(28) },
  colHeading: { fontSize: pt(13), fontWeight: 500, marginBottom: pt(12) },
  detailRow: { flexDirection: "row", marginBottom: pt(6) },
  detailLabel: { color: SMOKE },
  billName: { fontSize: pt(15), fontWeight: 500, marginBottom: pt(6) },
  linesSection: { paddingHorizontal: pt(56), paddingTop: pt(28) },
  tableHeadRow: { flexDirection: "row", borderBottom: `${pt(1)} solid ${INK}`, paddingBottom: pt(10) },
  tableHeadCell: { fontSize: pt(12), fontWeight: 500 },
  tableRow: { flexDirection: "row", borderBottom: `${pt(1)} solid ${STONE}`, paddingVertical: pt(9) },
  spacer: { flexGrow: 1 },
  bottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: pt(56),
    paddingTop: pt(20),
  },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: pt(7) },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: pt(10),
    borderTop: `${pt(1)} solid ${INK}`,
    fontWeight: 500,
  },
  dueBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: pt(8),
    paddingVertical: pt(12),
    paddingHorizontal: pt(14),
    backgroundColor: LIMEWASH,
    fontWeight: 500,
  },
  signatory: {
    marginTop: pt(44),
    paddingTop: pt(8),
    borderTop: `${pt(1)} solid ${INK}`,
    fontSize: pt(12),
    color: SMOKE,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: LIMEWASH,
    paddingVertical: pt(18),
    paddingHorizontal: pt(56),
    fontSize: pt(12),
    color: SMOKE,
  },
});

function Monogram() {
  return (
    <Svg width={pt(92)} height={pt(36)} viewBox="0 0 2600 1013.54">
      <G transform="translate(48 874.84) scale(1 -1)">
        <G transform="translate(44.13 -71.5) scale(1.2)">
          <Path d={LOGO_MARK_PATHS.w} fill={INK} fillOpacity={0.45} />
          <Path d={LOGO_MARK_PATHS.y} fill={INK} fillOpacity={0.45} />
          <Path d={LOGO_MARK_PATHS.nine} fill={INK} />
        </G>
      </G>
    </Svg>
  );
}

function Detail({ label, value, labelWidth }: { label: string; value: string; labelWidth: number }) {
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { width: labelWidth }]}>{label}</Text>
      <Text style={{ flex: 1 }}>{value}</Text>
    </View>
  );
}

function TotalsRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.totalsRow}>
      <Text style={{ color: SMOKE }}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

const COLS = {
  service: "24%",
  description: "35%",
  floor: "8%",
  percent: "15%",
  amount: "18%",
} as const;

function percentLabel(percent: number | null): string {
  return percent === null ? "" : `${percent}%`;
}

function InvoiceDocument({ data, studio }: { data: InvoicePaperData; studio: StudioDetails }) {
  const totals = computeInvoiceTotals(data);

  return (
    <Document title={data.number} author={studio.name}>
      <Page size="A4" style={styles.page}>
        {/* Header band */}
        <View style={styles.header}>
          <View>
            <Monogram />
            <Text style={styles.title}>Tax Invoice</Text>
          </View>
          <View style={styles.contact}>
            <Text style={styles.contactName}>{studio.name}</Text>
            <Text>{studio.contactName}</Text>
            <Text>{studio.phone}</Text>
            <Text>{studio.email}</Text>
          </View>
        </View>

        {/* Invoice details + bill to */}
        <View style={styles.columns}>
          <View style={{ flex: 1, paddingRight: pt(24) }}>
            <Text style={styles.colHeading}>Invoice details</Text>
            <Detail label="Invoice #" value={data.number || DASH} labelWidth={pt(104)} />
            <Detail label="Date of issue" value={longDate(data.issueDate) || DASH} labelWidth={pt(104)} />
            <Detail label="Due date" value={longDate(data.dueDate) || DASH} labelWidth={pt(104)} />
            <Detail label="Subject" value={data.subject || DASH} labelWidth={pt(104)} />
            <Detail label="Project" value={data.project || DASH} labelWidth={pt(104)} />
            <Detail label="PO number" value={data.poNumber || DASH} labelWidth={pt(104)} />
            <Detail label="TRN" value={studio.trn || DASH} labelWidth={pt(104)} />
          </View>
          <View style={{ flex: 1, paddingLeft: pt(24) }}>
            <Text style={styles.colHeading}>Bill to</Text>
            <Text style={styles.billName}>{data.clientName || DASH}</Text>
            <Detail label="Address" value={data.clientAddress || DASH} labelWidth={pt(64)} />
            <Detail label="TRN" value={data.clientTrn || DASH} labelWidth={pt(64)} />
          </View>
        </View>

        {/* Lines table */}
        <View style={styles.linesSection}>
          <View style={styles.tableHeadRow}>
            <Text style={[styles.tableHeadCell, { width: COLS.service }]}>Service</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.description }]}>Description</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.floor }]}>Floor</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.percent }]}>Percentage payment</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.amount, textAlign: "right" }]}>
              Amount
            </Text>
          </View>
          {data.lines.map((line, index) => (
            <View style={styles.tableRow} key={index} wrap={false}>
              <Text style={{ width: COLS.service, fontWeight: 500, paddingRight: pt(12) }}>
                {line.service || DASH}
              </Text>
              <Text style={{ width: COLS.description, paddingRight: pt(12) }}>
                {line.description || DASH}
              </Text>
              <Text style={{ width: COLS.floor, paddingRight: pt(12) }}>{line.floor || DASH}</Text>
              <Text style={{ width: COLS.percent, paddingRight: pt(12) }}>
                {percentLabel(line.percent)}
              </Text>
              <Text style={{ width: COLS.amount, textAlign: "right" }}>{money(line.amount)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.spacer} />

        {/* Bottom block: terms + totals */}
        <View style={styles.bottom}>
          <View style={{ flex: 1, paddingRight: pt(24) }}>
            <Text style={styles.colHeading}>Terms</Text>
            <Text style={{ marginBottom: pt(10) }}>{data.terms || DASH}</Text>
            <Text style={{ marginBottom: pt(10) }}>
              <Text style={{ fontWeight: 500 }}>Payable to: </Text>
              {studio.accountName || DASH}
            </Text>
            <Text>
              <Text style={{ fontWeight: 500 }}>Bank details: </Text>
              {studio.accountName || DASH}
            </Text>
            <Text style={{ marginBottom: pt(18) }}>IBAN: {studio.iban || DASH}</Text>
            <Text style={{ fontWeight: 500, marginBottom: pt(4) }}>Payment to be received</Text>
            <Text style={{ fontSize: pt(12), letterSpacing: pt(12) * 0.02 }}>
              {inWords(totals.due)}
            </Text>
          </View>
          <View style={{ width: pt(300) }}>
            <TotalsRow label="Subtotal" value={money(totals.subtotal)} />
            {data.vat && <TotalsRow label="VAT 5%" value={money(totals.vat)} />}
            <View style={styles.totalLine}>
              <Text>Total</Text>
              <Text>{money(totals.total)}</Text>
            </View>
            {totals.showReceived && (
              <TotalsRow label={totals.receivedLabel} value={money(totals.advance)} />
            )}
            <View style={styles.dueBox}>
              <Text>{totals.dueLabel}</Text>
              <Text style={{ fontSize: pt(17) }}>{money(totals.due)}</Text>
            </View>
            <Text style={styles.signatory}>Authorised signatory</Text>
          </View>
        </View>

        {/* Footer band, pushed to the bottom of the page by the spacer above */}
        <View style={styles.footer}>
          <Text>thew9y.com</Text>
          <Text>Dubai, United Arab Emirates</Text>
        </View>
      </Page>
    </Document>
  );
}

/** Render the invoice to a PDF buffer. Recomputes every figure server-side. */
export async function renderInvoicePdf(invoice: Invoice, studio: StudioDetails): Promise<Buffer> {
  registerFonts();
  const data = invoiceToPaperData(invoice);
  return renderToBuffer(<InvoiceDocument data={data} studio={studio} />);
}
