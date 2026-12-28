import type { Metadata } from "next";
import { Login } from "@/components/manager/Login";
import { Manager } from "@/components/manager/Manager";
import { isAuthConfigured, isAuthenticated, isTotpConfigured } from "@/lib/auth";
import { listGalleryImages } from "@/lib/gallery";
import { hasDatabase, listAllProjects } from "@/lib/projects";
import { listClients } from "@/lib/clients";
import { hasDatabase as hasInvoiceDatabase, listInvoices } from "@/lib/invoices";
import { listQuotations } from "@/lib/quotations";
import { listCertificates } from "@/lib/certificates";
import {
  getStudioDetails,
  missingQuotationStudioDetails,
  missingStudioDetails,
} from "@/lib/studio";
import type { GalleryImage } from "@/types/gallery";
import type { Project } from "@/types/project";
import type { Client } from "@/types/client";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";
import type { Certificate } from "@/types/certificate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio manager",
  robots: { index: false, follow: false },
};

export default async function PortfolioManagerPage() {
  if (!(await isAuthenticated())) {
    return <Login configured={isAuthConfigured()} twoFactor={isTotpConfigured()} />;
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

  let clients: Client[] = [];
  let clientsLoadError: string | null = null;
  try {
    clients = await listClients();
  } catch (error) {
    clientsLoadError = (error as Error).message;
  }

  let invoices: Invoice[] = [];
  let invoicesLoadError: string | null = null;
  try {
    invoices = await listInvoices();
  } catch (error) {
    invoicesLoadError = (error as Error).message;
  }

  let quotations: Quotation[] = [];
  let quotationsLoadError: string | null = null;
  try {
    quotations = await listQuotations();
  } catch (error) {
    quotationsLoadError = (error as Error).message;
  }

  let certificates: Certificate[] = [];
  let certificatesLoadError: string | null = null;
  try {
    certificates = await listCertificates();
  } catch (error) {
    certificatesLoadError = (error as Error).message;
  }

  return (
    <Manager
      initialProjects={projects}
      loadError={loadError}
      hasDatabase={hasDatabase}
      uploadsReady={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      initialGallery={gallery}
      galleryLoadError={galleryLoadError}
      initialClients={clients}
      clientsLoadError={clientsLoadError}
      initialInvoices={invoices}
      invoicesLoadError={invoicesLoadError}
      initialQuotations={quotations}
      quotationsLoadError={quotationsLoadError}
      initialCertificates={certificates}
      certificatesLoadError={certificatesLoadError}
      studio={getStudioDetails()}
      studioMissing={missingStudioDetails()}
      quotationStudioMissing={missingQuotationStudioDetails()}
      hasInvoiceDatabase={hasInvoiceDatabase}
    />
  );
}
