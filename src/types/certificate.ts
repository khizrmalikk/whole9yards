export type CertificateStatus = "draft" | "issued";

/**
 * One line of a room's inventory. Item numbers are NOT stored: they are always
 * 1, 2, 3 by position within the room (see certificate-paper.ts). Quantity is
 * free text — a number, or words such as "Lump sum".
 */
export interface CertificateItem {
  description: string;
  qty: string;
}

export interface CertificateRoom {
  name: string;
  items: CertificateItem[];
}

export interface Certificate {
  id: string;
  status: CertificateStatus;

  /** Which saved client it was written for. Kept if the client is later deleted. */
  clientId: string | null;
  /** A copy of the client's name as it was, frozen onto this certificate. */
  clientName: string;

  project: string;
  poRef: string;
  scope: string;
  /** ISO date (yyyy-mm-dd) or null for a draft with no date yet. */
  completionDate: string | null;

  rooms: CertificateRoom[];
  /** Public Vercel Blob URLs, in print order. */
  photos: string[];

  /** The invoice this certificate was created from, if any. Kept (as null) if
   * the invoice is later deleted. */
  invoiceId: string | null;

  createdAt: string;
  updatedAt: string;
}

/** The fields the portfolio manager can write for a certificate. */
export type CertificateInput = {
  status: CertificateStatus;
  clientId: string | null;
  clientName: string;
  project: string;
  poRef: string;
  scope: string;
  completionDate: string | null;
  rooms: CertificateRoom[];
  photos: string[];
  invoiceId: string | null;
};

/** Six photos fit on each A4 photo page. */
export const PHOTOS_PER_PAGE = 6;

/** Guard rails shared by the client and the server validator. */
export const CERTIFICATE_LIMITS = {
  maxRooms: 30,
  maxItemsPerRoom: 100,
  maxPhotos: 30,
} as const;
