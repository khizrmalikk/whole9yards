export interface GalleryImage {
  id: string;
  url: string;
  /** Optional caption, kept for alt text and future display. */
  caption: string;
  sortOrder: number;
  createdAt: string;
}

/** The fields the portfolio manager can write for a new gallery image. */
export type GalleryImageInput = { url: string; caption?: string };
