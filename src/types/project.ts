export const CATEGORIES = ["Residential", "Commercial", "Holiday Homes"] as const;
export type Category = (typeof CATEGORIES)[number];

export type ProjectStatus = "draft" | "published";

export interface Project {
  id: string;
  title: string;
  description: string;
  category: Category;
  type: string;
  size: string;
  location: string;
  thumbnail: string;
  pictures: string[];
  /** Completion year, free text so "2024" or "2023–24" both work. */
  year: string;
  status: ProjectStatus;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
}

/** The fields the portfolio manager can write. */
export type ProjectInput = Omit<Project, "id" | "createdAt" | "sortOrder">;
