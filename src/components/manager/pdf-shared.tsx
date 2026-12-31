import { Font, G, Path, Svg } from "@react-pdf/renderer";
import { LOGO_MARK_PATHS } from "@/components/site/Logo";
import { site } from "@/lib/site";

/**
 * Pieces shared by the invoice and quotation PDFs: the brand colours, the
 * px-to-point scale, the font registration and the W9Y monogram. Both PDFs
 * import these instead of copying them.
 */

export const INK = "#1b1a17";
export const SMOKE = "#6f6c65";
export const LIMEWASH = "#efeee9";
export const STONE = "#dcdad2";
export const DASH = "—";

// The design sheets are measured in CSS pixels at 96 dpi (794 x 1123 px = A4).
// PDF units are points at 72 dpi, so every dimension is scaled by 72/96 = 0.75
// to land the same layout on a real A4 page.
export const S = 0.75;
export const pt = (px: number) => px * S;

let fontsRegistered = false;
export function registerFonts() {
  if (fontsRegistered) return;
  // Register the fonts by URL, not by filesystem path. On Vercel the `public`
  // folder is served by the CDN but is NOT part of the serverless function's
  // filesystem, so reading the .ttf files from disk at render time throws and
  // the PDF never renders ("Could not make the PDF."). Fetching them from the
  // CDN works in every environment. The files live in public/fonts and are
  // therefore served at /fonts.
  const base = site.url;
  Font.register({
    family: "Neue Haas",
    fonts: [
      { src: `${base}/fonts/NeueHaasDisplayLight.ttf`, fontWeight: 300 },
      { src: `${base}/fonts/NeueHaasDisplayRoman.ttf`, fontWeight: 400 },
      { src: `${base}/fonts/NeueHaasDisplayMediu.ttf`, fontWeight: 500 },
    ],
  });
  // Long lines must not be broken mid-word by the layout.
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

/** The W9Y monogram, drawn at `height` px tall (default 36, scaled to points). */
export function Monogram({ height = 36 }: { height?: number } = {}) {
  const width = (height * 2600) / 1013.54; // keep the viewBox aspect ratio
  return (
    <Svg width={pt(width)} height={pt(height)} viewBox="0 0 2600 1013.54">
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
