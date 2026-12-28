import { PHOTOS_PER_PAGE, type Certificate, type CertificateRoom } from "@/types/certificate";

/**
 * The exact shape the certificate sheets (CertificatePaper) draw. Both the live
 * preview in the editor and the server-rendered PDF build one of these, so the
 * two always show the same pages.
 */
export type CertificatePaperData = {
  clientName: string;
  project: string;
  poRef: string;
  scope: string;
  completionDate: string | null;
  rooms: CertificateRoom[];
  photos: string[];
};

/** Build the sheet data from a saved certificate (used by the PDF route). */
export function certificateToPaperData(certificate: Certificate): CertificatePaperData {
  return {
    clientName: certificate.clientName,
    project: certificate.project,
    poRef: certificate.poRef,
    scope: certificate.scope,
    completionDate: certificate.completionDate,
    rooms: certificate.rooms,
    photos: certificate.photos,
  };
}

/**
 * Long date for the certificate, with no weekday: "10 November 2025".
 * (The invoice uses a weekday; the certificate, like the quotation, does not.)
 */
export function certLongDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** How many photo pages this certificate needs. None if there are no photos. */
export function photoPageCount(photoCount: number): number {
  return Math.ceil(photoCount / PHOTOS_PER_PAGE);
}

/**
 * Total pages: page 1 (details and inventory), one page per six photos, then
 * the sign-off. The on-screen preview assumes the inventory fits on page 1; the
 * PDF counts physical pages so a very long inventory still numbers correctly.
 */
export function certificateTotalPages(photoCount: number): number {
  return 2 + photoPageCount(photoCount);
}

/** Split the photos into pages of six, in order. */
export function chunkPhotos<T>(photos: T[]): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < photos.length; i += PHOTOS_PER_PAGE) {
    pages.push(photos.slice(i, i + PHOTOS_PER_PAGE));
  }
  return pages;
}

/** Count rooms and items for the "2 rooms, 29 items" summaries. */
export function inventoryCounts(rooms: CertificateRoom[]): { rooms: number; items: number } {
  return {
    rooms: rooms.length,
    items: rooms.reduce((sum, room) => sum + room.items.length, 0),
  };
}

/** "2 rooms, 29 items" — pluralised, for the list and the editor summary. */
export function inventorySummary(rooms: CertificateRoom[]): string {
  const counts = inventoryCounts(rooms);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return `${plural(counts.rooms, "room")}, ${plural(counts.items, "item")}`;
}
