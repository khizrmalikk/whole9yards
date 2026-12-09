import type { Metadata } from "next";
import { Login } from "@/components/manager/Login";
import { Manager } from "@/components/manager/Manager";
import { isAuthConfigured, isAuthenticated } from "@/lib/auth";
import { listGalleryImages } from "@/lib/gallery";
import { hasDatabase, listAllProjects } from "@/lib/projects";
import type { GalleryImage } from "@/types/gallery";
import type { Project } from "@/types/project";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio manager",
  robots: { index: false, follow: false },
};

export default async function PortfolioManagerPage() {
  if (!(await isAuthenticated())) {
    return <Login configured={isAuthConfigured()} />;
  }

  let projects: Project[] = [];
  let loadError: string | null = null;
  try {
    projects = await listAllProjects();
  } catch (error) {
    loadError = (error as Error).message;
  }

  let gallery: GalleryImage[] = [];
  let galleryLoadError: string | null = null;
  try {
    gallery = await listGalleryImages();
  } catch (error) {
    galleryLoadError = (error as Error).message;
  }

  return (
    <Manager
      initialProjects={projects}
      loadError={loadError}
      hasDatabase={hasDatabase}
      uploadsReady={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      initialGallery={gallery}
      galleryLoadError={galleryLoadError}
    />
  );
}
