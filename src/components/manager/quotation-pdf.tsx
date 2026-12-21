import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { money } from "@/lib/invoice-math";
import {
  computeQuotationTotals,
  itemAmount,
  quoteLongDate,
  splitItemDescription,
  termsToBullets,
} from "@/lib/quotation-math";
import { quotationToPaperData, type QuotationPaperData } from "@/lib/quotation-paper";
import {
  DASH,
  INK,
  LIMEWASH,
  Monogram,
  registerFonts,
  SMOKE,
  STONE,
  pt,
} from "@/components/manager/pdf-shared";
import type { StudioDetails } from "@/lib/studio";
import type { Quotation } from "@/types/quotation";

/**
 * The server-rendered PDF of the A4 quotation. It mirrors QuotationPaper.tsx
 * exactly, shares the font registration and monogram with the invoice PDF, and
 * every figure comes from quotation-math, recalculated on the server.
 */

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
  facts: { flexDirection: "row", paddingHorizontal: pt(56), paddingTop: pt(28) },
  factLabel: { fontSize: pt(12), color: SMOKE, marginBottom: pt(4) },
  factValue: { fontSize: pt(15), fontWeight: 500 },
  itemsSection: { paddingHorizontal: pt(56), paddingTop: pt(36) },
  tableHeadRow: { flexDirection: "row", borderBottom: `${pt(1)} solid ${INK}`, paddingBottom: pt(10) },
  tableHeadCell: { fontSize: pt(12), fontWeight: 500 },
  tableRow: { flexDirection: "row", borderBottom: `${pt(1)} solid ${STONE}`, paddingVertical: pt(11) },
  itemTitle: { fontWeight: 500 },
  itemDetail: { color: SMOKE },
  spacer: { flexGrow: 1 },
  bottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: pt(56),
    paddingBottom: pt(0),
  },
  termsHeading: { fontSize: pt(13), fontWeight: 500, marginBottom: pt(8) },
  bulletRow: { flexDirection: "row", marginBottom: pt(3) },
  bullet: { width: pt(16) },
  bankLabel: { fontWeight: 500 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: pt(7) },
  grandBox: {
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
    marginTop: pt(84),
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

const COLS = {
  description: "52%",
  qty: "10%",
  price: "19%",
  total: "19%",
} as const;

function QuotationDocument({
  data,
  studio,
}: {
  data: QuotationPaperData;
  studio: StudioDetails;
}) {
  const totals = computeQuotationTotals(data);
  const bullets = termsToBullets(data.terms);

  return (
    <Document title={`Quotation ${data.number}`} author={studio.name}>
      <Page size="A4" style={styles.page}>
        {/* Header band */}
        <View style={styles.header}>
          <View>
            <Monogram />
            <Text style={styles.title}>Quotation</Text>
          </View>
          <View style={styles.contact}>
            <Text style={styles.contactName}>{studio.name}</Text>
            <Text>{studio.contactName}</Text>
            <Text>{studio.phone}</Text>
            <Text>{studio.email}</Text>
          </View>
        </View>

        {/* Three facts */}
        <View style={styles.facts}>
          <View style={{ width: pt(130) }}>
            <Text style={styles.factLabel}>Quotation no.</Text>
            <Text style={styles.factValue}>{data.number || DASH}</Text>
          </View>
          <View style={{ width: pt(170) }}>
            <Text style={styles.factLabel}>Date</Text>
            <Text style={styles.factValue}>{quoteLongDate(data.quoteDate) || DASH}</Text>
          </View>
          <View style={{ flex: 1, paddingLeft: pt(40) }}>
            <Text style={styles.factLabel}>Prepared for</Text>
            <Text style={[styles.factValue, { marginBottom: pt(4) }]}>
              {data.clientName || DASH}
            </Text>
            {data.clientAddress ? <Text style={{ color: SMOKE }}>{data.clientAddress}</Text> : null}
          </View>
        </View>

        {/* Items table */}
        <View style={styles.itemsSection}>
          <View style={styles.tableHeadRow}>
            <Text style={[styles.tableHeadCell, { width: COLS.description }]}>Item description</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.qty, textAlign: "right" }]}>Qty</Text>
            <Text style={[styles.tableHeadCell, { width: COLS.price, textAlign: "right" }]}>
              Price
            </Text>
            <Text style={[styles.tableHeadCell, { width: COLS.total, textAlign: "right" }]}>
              Total
            </Text>
          </View>
          {data.items.map((item, index) => {
            const { title, detail } = splitItemDescription(item.description);
            return (
              <View style={styles.tableRow} key={index} wrap={false}>
                <View style={{ width: COLS.description, paddingRight: pt(12) }}>
                  <Text style={styles.itemTitle}>{title || DASH}</Text>
                  {detail ? <Text style={styles.itemDetail}>{detail}</Text> : null}
                </View>
                <Text style={{ width: COLS.qty, textAlign: "right", paddingRight: pt(12) }}>
                  {item.qty ? String(item.qty) : ""}
                </Text>
                <Text style={{ width: COLS.price, textAlign: "right", paddingRight: pt(12) }}>
                  {money(item.price)}
                </Text>
                <Text style={{ width: COLS.total, textAlign: "right" }}>
                  {money(itemAmount(item))}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.spacer} />

        {/* Bottom block: terms + totals */}
        <View style={styles.bottom}>
          <View style={{ flex: 1, paddingRight: pt(48) }}>
            <Text style={styles.termsHeading}>Terms and conditions</Text>
            <View style={{ marginBottom: pt(20) }}>
              {bullets.map((term, index) => (
                <View style={styles.bulletRow} key={index}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={{ flex: 1 }}>{term}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginBottom: pt(10) }}>
              <Text style={styles.bankLabel}>Payable to</Text>
              <Text>{studio.accountName || DASH}</Text>
            </View>
            <View>
              <Text style={styles.bankLabel}>Bank details</Text>
              <Text>{studio.accountName || DASH}</Text>
              <Text>IBAN: {studio.iban || DASH}</Text>
            </View>
          </View>
          <View style={{ width: pt(300) }}>
            <View style={styles.totalsRow}>
              <Text style={{ color: SMOKE }}>Subtotal</Text>
              <Text>{money(totals.subtotal)}</Text>
            </View>
            {data.vat && (
              <View style={styles.totalsRow}>
                <Text style={{ color: SMOKE }}>VAT 5%</Text>
                <Text>{money(totals.vat)}</Text>
              </View>
            )}
            <View style={styles.grandBox}>
              <Text>Grand total</Text>
              <Text style={{ fontSize: pt(17) }}>{money(totals.total)}</Text>
            </View>
            {/* 84px of clear space, then the signature rule. The owner adds the
                signature and stamp herself after downloading. */}
            <Text style={styles.signatory}>Authorised signatory</Text>
          </View>
        </View>

        {/* Footer band */}
        <View style={styles.footer}>
          <Text>{studio.phone}</Text>
          <Text>{studio.email}</Text>
          <Text>thew9y.com</Text>
        </View>
      </Page>
    </Document>
  );
}

/** Render the quotation to a PDF buffer. Recomputes every figure server-side. */
export async function renderQuotationPdf(
  quotation: Quotation,
  studio: StudioDetails,
): Promise<Buffer> {
  registerFonts();
  const data = quotationToPaperData(quotation);
  return renderToBuffer(<QuotationDocument data={data} studio={studio} />);
}
