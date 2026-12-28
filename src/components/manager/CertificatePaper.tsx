import { LogoMark } from "@/components/site/Logo";
import { certLongDate } from "@/lib/certificate-paper";
import type { CertificatePaperData } from "@/lib/certificate-paper";
import { site } from "@/lib/site";
import type { StudioDetails } from "@/lib/studio";
import type { CertificateRoom } from "@/types/certificate";

/**
 * The A4 certificate of completion (794 x 1123 px at 96 dpi), built from the
 * studio's design references (design_handoff_w9y_certificates/design/Cert*.dc.html).
 * These are the on-screen versions, drawn in the editor's live preview at 68%
 * scale. The PDF (certificate-pdf.tsx) mirrors them exactly.
 *
 * Three page kinds: the details/inventory page, a photo page (six per page) and
 * the sign-off page.
 */

const DASH = "—";
const FONT = "var(--font-neue-haas), 'Helvetica Neue', Arial, sans-serif";
const INK = "#1b1a17";
const SMOKE = "#6f6c65";
const LIMEWASH = "#efeee9";
const STONE = "#dcdad2";

const PAGE_STYLE: React.CSSProperties = {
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
};

function Footer({ pageLabel }: { pageLabel: string }) {
  return (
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
      <span>{pageLabel}</span>
    </footer>
  );
}

/** The running header on the photo and sign-off pages. */
function RunningHeader({ project }: { project: string }) {
  return (
    <header style={{ padding: "28px 56px 0" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          paddingBottom: 16,
          borderBottom: `1px solid ${STONE}`,
        }}
      >
        <LogoMark className="block h-[22px] w-auto" title={site.name} />
        <span style={{ fontSize: 12, color: SMOKE }}>
          Certificate of Completion, {project || DASH}
        </span>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Page 1: details and inventory                                              */
/* -------------------------------------------------------------------------- */

export function CertificateDetails({
  data,
  studio,
  pageLabel,
}: {
  data: CertificatePaperData;
  studio: StudioDetails;
  pageLabel: string;
}) {
  const project = data.project || DASH;

  return (
    <div style={PAGE_STYLE}>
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
              fontSize: 40,
              lineHeight: 1,
              letterSpacing: "-0.035em",
              fontWeight: 300,
            }}
          >
            Certificate of Completion
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 500 }}>{studio.name}</p>
          <p style={{ margin: 0 }}>{studio.contactName}</p>
          <p style={{ margin: 0 }}>{studio.phone}</p>
          <p style={{ margin: 0 }}>{studio.email}</p>
        </div>
      </header>

      {/* Opening statement */}
      <section style={{ padding: "28px 56px 0" }}>
        <p style={{ margin: 0, maxWidth: 640, fontSize: 15, lineHeight: 1.5 }}>
          All the interior design work assigned as per the terms for{" "}
          <span style={{ fontWeight: 500 }}>{project}</span> is now completed. We hereby confirm
          that the quality of work meets the criteria as per your need.
        </p>
      </section>

      {/* Project details */}
      <section style={{ padding: "24px 56px 0" }}>
        <h2 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 500 }}>Project details</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "0 32px",
          }}
        >
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "124px minmax(0, 1fr)",
              gap: "6px 12px",
              margin: 0,
              alignContent: "start",
            }}
          >
            <dt style={{ color: SMOKE }}>Customer name</dt>
            <dd style={{ margin: 0, fontWeight: 500 }}>{data.clientName || "Choose a client"}</dd>
            <dt style={{ color: SMOKE }}>Project name</dt>
            <dd style={{ margin: 0 }}>{project}</dd>
            <dt style={{ color: SMOKE }}>Date of completion</dt>
            <dd style={{ margin: 0 }}>{certLongDate(data.completionDate) || DASH}</dd>
          </dl>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "96px minmax(0, 1fr)",
              gap: "6px 12px",
              margin: 0,
              alignContent: "start",
            }}
          >
            <dt style={{ color: SMOKE }}>PO ref. no.</dt>
            <dd style={{ margin: 0 }}>{data.poRef || DASH}</dd>
            <dt style={{ color: SMOKE }}>Scope of work</dt>
            <dd style={{ margin: 0 }}>{data.scope || DASH}</dd>
          </dl>
        </div>
      </section>

      {/* Inventory */}
      <section style={{ flex: "1 1 auto", padding: "28px 56px 0" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "28px 32px",
            alignItems: "start",
          }}
        >
          {data.rooms.map((room, index) => (
            <RoomTable key={index} room={room} />
          ))}
        </div>
      </section>

      <Footer pageLabel={pageLabel} />
    </div>
  );
}

function RoomTable({ room }: { room: CertificateRoom }) {
  return (
    <div>
      <h2 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 500 }}>
        {(room.name || "Room") + " inventory"}
      </h2>
      <table
        style={{
          width: "100%",
          textAlign: "left",
          fontSize: 12.5,
          lineHeight: 1.35,
          borderCollapse: "separate",
          borderSpacing: 0,
        }}
      >
        <thead>
          <tr>
            <th
              scope="col"
              style={{
                width: "11%",
                padding: "0 10px 7px 0",
                borderBottom: `1px solid ${INK}`,
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              No.
            </th>
            <th
              scope="col"
              style={{
                width: "67%",
                padding: "0 10px 7px 0",
                borderBottom: `1px solid ${INK}`,
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              Item description
            </th>
            <th
              scope="col"
              style={{
                width: "22%",
                padding: "0 0 7px",
                borderBottom: `1px solid ${INK}`,
                fontSize: 12,
                fontWeight: 500,
                textAlign: "right",
              }}
            >
              Qty
            </th>
          </tr>
        </thead>
        <tbody>
          {room.items.map((item, index) => (
            <tr key={index}>
              <td
                style={{
                  padding: "5px 10px 5px 0",
                  borderBottom: `1px solid ${STONE}`,
                  verticalAlign: "top",
                  color: SMOKE,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {index + 1}
              </td>
              <th
                scope="row"
                style={{
                  padding: "5px 10px 5px 0",
                  borderBottom: `1px solid ${STONE}`,
                  verticalAlign: "top",
                  fontWeight: 400,
                }}
              >
                {item.description || DASH}
              </th>
              <td
                style={{
                  padding: "5px 0",
                  borderBottom: `1px solid ${STONE}`,
                  verticalAlign: "top",
                  textAlign: "right",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {item.qty || DASH}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Photo page                                                                 */
/* -------------------------------------------------------------------------- */

export function CertificatePhotosPage({
  project,
  photos,
  showHeading,
  pageLabel,
}: {
  project: string;
  photos: string[];
  showHeading: boolean;
  pageLabel: string;
}) {
  return (
    <div style={PAGE_STYLE}>
      <RunningHeader project={project} />
      <section style={{ flex: "1 1 auto", padding: "28px 56px 0" }}>
        {showHeading && (
          <h1
            style={{
              margin: "0 0 20px",
              fontSize: 28,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              fontWeight: 300,
            }}
          >
            Photos
          </h1>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 14,
          }}
        >
          {photos.map((src, index) => (
            <div
              key={index}
              role="img"
              aria-label={`Photo ${index + 1}`}
              style={{
                height: 400,
                background: `${LIMEWASH} url(${src}) center / cover no-repeat`,
              }}
            />
          ))}
        </div>
      </section>
      <Footer pageLabel={pageLabel} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sign-off page                                                              */
/* -------------------------------------------------------------------------- */

export function CertificateSignoff({
  project,
  clientName,
  pageLabel,
}: {
  project: string;
  clientName: string;
  pageLabel: string;
}) {
  const projectLabel = project || DASH;
  const labelStyle: React.CSSProperties = { margin: 0, fontSize: 12, color: SMOKE };
  const ruleStyle = (marginTop: number): React.CSSProperties => ({
    margin: `${marginTop}px 0 0`,
    paddingTop: 8,
    borderTop: `1px solid ${INK}`,
    fontSize: 12,
    color: SMOKE,
  });

  return (
    <div style={PAGE_STYLE}>
      <RunningHeader project={project} />
      <section style={{ flex: "1 1 auto", padding: "28px 56px 0" }}>
        <h1
          style={{
            margin: "0 0 20px",
            fontSize: 28,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            fontWeight: 300,
          }}
        >
          Acknowledgement
        </h1>
        <p style={{ margin: "0 0 10px", maxWidth: 620, fontSize: 15, lineHeight: 1.5 }}>
          Thank you for choosing our services. We hope the interior design meets your expectations
          and enhances your living experience in {projectLabel}.
        </p>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
          Please sign below to acknowledge the above information.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "0 56px",
            marginTop: 56,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 500 }}>
              We certify the above
            </h2>
            <p style={labelStyle}>Name</p>
            <p style={{ margin: 0 }}>{site.legalName}</p>
            {/* 132px of clear space; the owner adds her signature and stamp after
                downloading. Do not draw a signature, a stamp or a placeholder. */}
            <p style={ruleStyle(132)}>Signature and stamp</p>
            <p style={ruleStyle(44)}>Date</p>
          </div>
          <div>
            <h2 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 500 }}>
              We accept the above
            </h2>
            <p style={labelStyle}>For</p>
            <p style={{ margin: 0 }}>{clientName || "the client"}</p>
            <p style={ruleStyle(44)}>Name</p>
            <p style={ruleStyle(62)}>Signature</p>
            <p style={ruleStyle(44)}>Date</p>
          </div>
        </div>
      </section>
      <Footer pageLabel={pageLabel} />
    </div>
  );
}
