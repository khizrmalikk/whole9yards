import type { Project } from "@/types/project";

/**
 * Placeholder projects. They are shown ONLY when the database returns
 * nothing (not configured, unreachable, or empty) so the layout never
 * collapses. Replace them by publishing real projects in the manager.
 */
export const sampleProjects: Project[] = [
  {
    id: "sample-office",
    title: "Modern Office Space",
    description:
      "A modern office in the heart of the city with open layouts and premium finishes. Natural light, sustainable materials and flexible workspaces adapt to the way the team works.",
    category: "Commercial",
    type: "Office",
    size: "2,500 sq ft",
    location: "Downtown Dubai",
    thumbnail: "/bgs/UC_05990.JPG",
    pictures: ["/bgs/UC_05990.JPG", "/bgs/UC_06123.JPG", "/bgs/UC_06048.JPG"],
    year: "",
    status: "published",
    featured: true,
    sortOrder: 0,
    createdAt: "2025-01-01T00:00:00.000Z",
  },
  {
    id: "sample-apartment",
    title: "Luxury Apartment",
    description:
      "An apartment with city views, custom furnishings and a restrained palette that makes for a serene place to live. Custom millwork and a curated art collection balance comfort and style.",
    category: "Residential",
    type: "Apartment",
    size: "1,200 sq ft",
    location: "Dubai Marina",
    thumbnail: "/bgs/UC_06048.JPG",
    pictures: ["/bgs/UC_06048.JPG", "/bgs/UC_05990.JPG"],
    year: "",
    status: "published",
    featured: true,
    sortOrder: 1,
    createdAt: "2025-01-01T00:00:00.000Z",
  },
  {
    id: "sample-retail",
    title: "Retail Storefront",
    description:
      "A retail space planned around how customers move through it, with layout, lighting and display working together to invite people in and keep them exploring.",
    category: "Commercial",
    type: "Retail",
    size: "800 sq ft",
    location: "Jumeirah 1",
    thumbnail: "/bgs/UC_06123.JPG",
    pictures: ["/bgs/UC_06123.JPG", "/bgs/UC_06048.JPG"],
    year: "",
    status: "published",
    featured: true,
    sortOrder: 2,
    createdAt: "2025-01-01T00:00:00.000Z",
  },
];
