import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import {
  certLongDate,
  certificateToPaperData,
  certificateTotalPages,
  chunkPhotos,
  type CertificatePaperData,
} from "@/lib/certificate-paper";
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
import { site } from "@/lib/site";
import type { StudioDetails } from "@/lib/studio";
import type { Certificate, CertificateRoom } from "@/types/certificate";

/**
 * The server-rendered PDF of the certificate of completion. It mirrors
 * CertificatePaper.tsx — same layout and wording — and shares the fonts,
 * colours and monogram with the invoice and quotation PDFs.
 *
 * The pages: page 1 is details and inventory; then one page per six photos
 * (none when there are no photos); then the sign-off. @react-pdf/renderer draws
 * JPEGs natively, so the stored photos print as real images. Every footer shows
 * "Page X of Y", counted from the rendered pages — so a very long inventory that
 * wraps onto a second page still numbers correctly.
 */

// The footer sits absolutely at the foot of every page; this reserves the flow
// space above it so wrapping inventory never overlaps it.
const FOOTER_RESERVE = pt(56);
const PHOTO_TILE_HEIGHT = pt(400);
const PHOTO_GAP = pt(14);

const styles = StyleSheet.create({
  page: {
    fontFamily: "Neue Haas",
    fontSize: pt(13),
    lineHeight: 1.45,
    color: INK,
    paddingBottom: FOOTER_RESERVE,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: LIMEWASH,
    paddingVertical: pt(18),
    paddingHorizontal: pt(56),
    fontSize: pt(12),
    color: SMOKE,
  },

  // Page 1 band header
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: LIMEWASH,
    paddingTop: pt(40),
    paddingBottom: pt(28),
    paddingHorizontal: pt(56),
  },
  title: { marginTop: pt(30), fontSize: pt(40), fontWeight: 300, letterSpacing: pt(40) * -0.035 },
  contact: { textAlign: "right" },
  contactName: { fontSize: pt(16), fontWeight: 500, marginBottom: pt(8) },

  statement: { paddingHorizontal: pt(56), paddingTop: pt(28), fontSize: pt(15), lineHeight: 1.5 },

  detailsSection: { paddingHorizontal: pt(56), paddingTop: pt(24) },
  detailsHeading: { fontSize: pt(13), fontWeight: 500, marginBottom: pt(10) },
  detailsColumns: { flexDirection: "row" },
  detailRow: { flexDirection: "row", marginBottom: pt(6) },
  detailLabel: { color: SMOKE },

  inventorySection: { paddingHorizontal: pt(56), paddingTop: pt(28) },
  inventoryGrid: { flexDirection: "row", flexWrap: "wrap" },
  roomHeading: { fontSize: pt(13), fontWeight: 500, marginBottom: pt(10) },
  invHeadRow: { flexDirection: "row", borderBottom: `${pt(1)} solid ${INK}`, paddingBottom: pt(7) },
  invHeadCell: { fontSize: pt(12), fontWeight: 500 },
  invRow: {
    flexDirection: "row",
    borderBottom: `${pt(1)} solid ${STONE}`,
    paddingVertical: pt(5),
    fontSize: pt(12.5),
  },

  // Running header (photo and sign-off pages)
  runningHeader: { paddingHorizontal: pt(56), paddingTop: pt(28) },
  runningInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: pt(16),
    borderBottom: `${pt(1)} solid ${STONE}`,
  },
  runningLabel: { fontSize: pt(12), color: SMOKE },

  pageHeading: {
    fontSize: pt(28),
    fontWeight: 300,
    letterSpacing: pt(28) * -0.02,
    marginBottom: pt(20),
    lineHeight: 1.1,
  },

  photoSection: { paddingHorizontal: pt(56), paddingTop: pt(28) },
  photoRow: { flexDirection: "row", marginBottom: PHOTO_GAP },
  photoCell: { flex: 1, height: PHOTO_TILE_HEIGHT, backgroundColor: LIMEWASH },
  photoImage: { width: "100%", height: PHOTO_TILE_HEIGHT, objectFit: "cover" },

  signSection: { paddingHorizontal: pt(56), paddingTop: pt(28) },
  signParagraph: { fontSize: pt(15), lineHeight: 1.5 },
  signColumns: { flexDirection: "row", marginTop: pt(56) },
  signColHeading: { fontSize: pt(15), fontWeight: 500, marginBottom: pt(12) },
  signLabel: { fontSize: pt(12), color: SMOKE },
  signRuleLabel: {
    paddingTop: pt(8),
    borderTop: `${pt(1)} solid ${INK}`,
    fontSize: pt(12),
    color: SMOKE,
  },
});

const INV_COLS = { no: "11%", description: "67%", qty: "22%" } as const;

// The page number is computed ahead of time and passed in, rather than using
// @react-pdf's dynamic `render={({ pageNumber, totalPages }) => …}` callback:
// that callback is broken in @react-pdf/renderer 4.9.2 and silently renders
// nothing, which (inside this absolutely-positioned band) blanks the whole page.
function Footer({ pageLabel }: { pageLabel: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>thew9y.com</Text>
      <Text>{pageLabel}</Text>
    </View>
  );
}

function RunningHeader({ project }: { project: string }) {
  return (
    <View style={styles.runningHeader}>
      <View style={styles.runningInner}>
        <Monogram height={22} />
        <Text style={styles.runningLabel}>Certificate of Completion, {project || DASH}</Text>
      </View>
    </View>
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

function RoomColumn({ room, index }: { room: CertificateRoom; index: number }) {
  const onLeft = index % 2 === 0;
  return (
    <View
      style={{
        width: "50%",
        paddingRight: onLeft ? pt(16) : 0,
        paddingLeft: onLeft ? 0 : pt(16),
        marginBottom: pt(28),
      }}
    >
      {/* Keep the heading and the column headings with the first rows. */}
      <View wrap={false}>
        <Text style={styles.roomHeading}>{(room.name || "Room") + " inventory"}</Text>
        <View style={styles.invHeadRow}>
          <Text style={[styles.invHeadCell, { width: INV_COLS.no }]}>No.</Text>
          <Text style={[styles.invHeadCell, { width: INV_COLS.description }]}>Item description</Text>
          <Text style={[styles.invHeadCell, { width: INV_COLS.qty, textAlign: "right" }]}>Qty</Text>
        </View>
      </View>
      {room.items.map((item, i) => (
        <View style={styles.invRow} key={i} wrap={false}>
          <Text style={{ width: INV_COLS.no, color: SMOKE, paddingRight: pt(10) }}>{i + 1}</Text>
          <Text style={{ width: INV_COLS.description, paddingRight: pt(10) }}>
            {item.description || DASH}
          </Text>
          <Text style={{ width: INV_COLS.qty, textAlign: "right" }}>{item.qty || DASH}</Text>
        </View>
      ))}
    </View>
  );
}

function CertificateDocument({
  data,
  studio,
}: {
  data: CertificatePaperData;
  studio: StudioDetails;
}) {
  const project = data.project || DASH;
  const photoPages = chunkPhotos(data.photos);
  const totalPages = certificateTotalPages(data.photos.length);

  return (
    <Document title={`Certificate of Completion ${data.project}`.trim()} author={studio.name}>
      {/* Page 1: details and inventory */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Monogram />
            <Text style={styles.title}>Certificate of Completion</Text>
          </View>
          <View style={styles.contact}>
            <Text style={styles.contactName}>{studio.name}</Text>
            <Text>{studio.contactName}</Text>
            <Text>{studio.phone}</Text>
            <Text>{studio.email}</Text>
          </View>
        </View>

        <View style={styles.statement}>
          <Text>
            All the interior design work assigned as per the terms for{" "}
            <Text style={{ fontWeight: 500 }}>{project}</Text> is now completed. We hereby confirm
            that the quality of work meets the criteria as per your need.
          </Text>
        </View>

        <View style={styles.detailsSection}>
          <Text style={styles.detailsHeading}>Project details</Text>
          <View style={styles.detailsColumns}>
            <View style={{ flex: 1, paddingRight: pt(16) }}>
              <Detail label="Customer name" value={data.clientName || DASH} labelWidth={pt(124)} />
              <Detail label="Project name" value={project} labelWidth={pt(124)} />
              <Detail
                label="Date of completion"
                value={certLongDate(data.completionDate) || DASH}
                labelWidth={pt(124)}
              />
            </View>
            <View style={{ flex: 1, paddingLeft: pt(16) }}>
              <Detail label="PO ref. no." value={data.poRef || DASH} labelWidth={pt(96)} />
              <Detail label="Scope of work" value={data.scope || DASH} labelWidth={pt(96)} />
            </View>
          </View>
        </View>

        <View style={styles.inventorySection}>
          <View style={styles.inventoryGrid}>
            {data.rooms.map((room, index) => (
              <RoomColumn key={index} room={room} index={index} />
            ))}
          </View>
        </View>

        <Footer pageLabel={`Page 1 of ${totalPages}`} />
      </Page>

      {/* Photo pages: six to a page */}
      {photoPages.map((photos, pageIndex) => (
        <Page size="A4" style={styles.page} key={pageIndex}>
          <RunningHeader project={data.project} />
          <View style={styles.photoSection}>
            {pageIndex === 0 && <Text style={styles.pageHeading}>Photos</Text>}
            {chunkRows(photos).map((row, rowIndex) => (
              <View style={styles.photoRow} key={rowIndex}>
                {row.map((src, cellIndex) => (
                  <View
                    style={[styles.photoCell, { marginRight: cellIndex < 2 ? PHOTO_GAP : 0 }]}
                    key={cellIndex}
                  >
                    {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image, not an HTML img */}
                    <Image src={src} style={styles.photoImage} />
                  </View>
                ))}
                {/* Pad a short final row so the remaining tiles keep their width. */}
                {fillers(row.length).map((_, fillerIndex) => (
                  <View
                    style={[
                      styles.photoCell,
                      { backgroundColor: "transparent", marginRight: fillerIndex < 1 ? PHOTO_GAP : 0 },
                    ]}
                    key={`filler-${fillerIndex}`}
                  />
                ))}
              </View>
            ))}
          </View>
          <Footer pageLabel={`Page ${2 + pageIndex} of ${totalPages}`} />
        </Page>
      ))}

      {/* Sign-off */}
      <Page size="A4" style={styles.page}>
        <RunningHeader project={data.project} />
        <View style={styles.signSection}>
          <Text style={styles.pageHeading}>Acknowledgement</Text>
          <Text style={[styles.signParagraph, { marginBottom: pt(10), maxWidth: pt(620) }]}>
            Thank you for choosing our services. We hope the interior design meets your expectations
            and enhances your living experience in {project}.
          </Text>
          <Text style={styles.signParagraph}>
            Please sign below to acknowledge the above information.
          </Text>

          <View style={styles.signColumns}>
            <View style={{ flex: 1, paddingRight: pt(28) }}>
              <Text style={styles.signColHeading}>We certify the above</Text>
              <Text style={styles.signLabel}>Name</Text>
              <Text>{site.legalName}</Text>
              {/* 132px of clear space; the owner adds the signature and stamp
                  after downloading. Do not draw either. */}
              <Text style={[styles.signRuleLabel, { marginTop: pt(132) }]}>Signature and stamp</Text>
              <Text style={[styles.signRuleLabel, { marginTop: pt(44) }]}>Date</Text>
            </View>
            <View style={{ flex: 1, paddingLeft: pt(28) }}>
              <Text style={styles.signColHeading}>We accept the above</Text>
              <Text style={styles.signLabel}>For</Text>
              <Text>{data.clientName || "the client"}</Text>
              <Text style={[styles.signRuleLabel, { marginTop: pt(44) }]}>Name</Text>
              <Text style={[styles.signRuleLabel, { marginTop: pt(62) }]}>Signature</Text>
              <Text style={[styles.signRuleLabel, { marginTop: pt(44) }]}>Date</Text>
            </View>
          </View>
        </View>
        <Footer pageLabel={`Page ${totalPages} of ${totalPages}`} />
      </Page>
    </Document>
  );
}

/** Split a page's (up to six) photos into rows of three. */
function chunkRows(photos: string[]): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < photos.length; i += 3) rows.push(photos.slice(i, i + 3));
  return rows;
}

/** Empty cells needed to pad a short row back to three across. */
function fillers(rowLength: number): undefined[] {
  return Array.from({ length: Math.max(0, 3 - rowLength) });
}

/** Render the certificate to a PDF buffer. */
export async function renderCertificatePdf(
  certificate: Certificate,
  studio: StudioDetails,
): Promise<Buffer> {
  registerFonts();
  const data = certificateToPaperData(certificate);
  return renderToBuffer(<CertificateDocument data={data} studio={studio} />);
}
