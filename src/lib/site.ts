import type { Category } from "@/types/project";

/**
 * Site-wide content. Everything the studio is likely to want to reword
 * lives here, so copy changes never mean hunting through components.
 */
export const site = {
  name: "The Whole 9 Yards",
  /** The registered trading name, as it appears on the company stamp and the
   * certificate of completion sign-off. Printed in this exact casing. */
  legalName: "The Whole Nine Yards for Design Services",
  shortName: "W9Y",
  url: "https://www.thew9y.com",
  description:
    "A Dubai interior design studio creating calm, layered homes, holiday homes and workspaces across the UAE.",
  founder: "Sana Malik",
  email: "Sana@thew9y.com",
  phone: "+971 50 156 2323",
  phoneHref: "tel:+971501562323",
  instagram: "https://www.instagram.com/thewhole9yards.ae/",
  instagramHandle: "@thewhole9yards.ae",
  location: "Dubai, United Arab Emirates",
} as const;

export const navLinks = [
  { label: "Work", href: "/work" },
  { label: "Studio", href: "/studio" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
] as const;

export const spaces: {
  category: Category;
  name: string;
  line: string;
  description: string;
  fallbackImage: string;
}[] = [
  {
    category: "Residential",
    name: "Homes",
    line: "Layered apartments and villas",
    description:
      "Understated apartments and villas that balance calm palettes with one-of-a-kind objects.",
    fallbackImage: "/bgs/UC_06048.JPG",
  },
  {
    category: "Holiday Homes",
    name: "Holiday homes",
    line: "Boutique stays and rentals",
    description:
      "Guest experiences for rentals and boutique stays, built with resilient materials and curated art.",
    fallbackImage: "/bgs/UC_06123.JPG",
  },
  {
    category: "Commercial",
    name: "Workspaces",
    line: "Studios, offices and retail",
    description:
      "Studios and offices that pair ergonomic planning with tactile finishes and considered lighting.",
    fallbackImage: "/bgs/UC_05990.JPG",
  },
];

export const principles = [
  {
    title: "Design that feels",
    description:
      "Spaces that feel as good as they look. Your aesthetic, our elegant touches, and an ambience that settles you the moment you walk in.",
  },
  {
    title: "Purposeful design",
    description:
      "Every space has its own potential. We make the most of every inch while keeping harmony and flow.",
  },
  {
    title: "Craftsmanship and quality",
    description:
      "Trusted artisans and high-end materials, so your space feels elevated and lasts. Every detail is chosen for durability and a quiet luxury.",
  },
  {
    title: "Carefully curated",
    description:
      "From bespoke furnishings to curated art, every finish is sourced to make your home feel singular.",
  },
] as const;

export const approach = [
  {
    title: "A bespoke partnership",
    description:
      "We keep the studio intentionally small so every client works directly with Sana, from mood boards and sourcing to the final styling day.",
  },
  {
    title: "Layered materiality",
    description:
      "Our wabi-sabi lens pairs limewash, raw timber, handmade textiles and curated art to create soulful rooms that feel collected rather than staged.",
  },
  {
    title: "Purposeful furnishing",
    description:
      "We mix heirloom-quality pieces with vintage finds, reupholster what you love, and source statement items that add character without visual noise.",
  },
] as const;

export const metrics = [
  { value: 10, suffix: "+", label: "Years crafting interiors" },
  { value: 120, suffix: "", label: "Completed spaces" },
  { value: 12, suffix: "", label: "Boutique builds each year" },
  { value: 350, suffix: "+", label: "Custom pieces sourced" },
] as const;
