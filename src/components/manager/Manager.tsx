"use client";

import Image from "next/image";
import { AnimatePresence, Reorder, motion, useDragControls } from "motion/react";
import {
  ExternalLink,
  GripVertical,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { GalleryManager } from "@/components/manager/GalleryManager";
import { ClientsManager } from "@/components/manager/ClientsManager";
import { InvoicesManager } from "@/components/manager/InvoicesManager";
import { QuotationsManager } from "@/components/manager/QuotationsManager";
import { CertificatesManager } from "@/components/manager/CertificatesManager";
import type { QuotationPrefill } from "@/components/manager/InvoiceEditor";
import type { CertificatePrefill } from "@/components/manager/CertificateEditor";
import { ProjectEditor } from "@/components/manager/ProjectEditor";
import {
  ConfirmDialog,
  ToastProvider,
  api,
  buttonStyles,
  inputStyles,
  useToast,
  type ConfirmRequest,
} from "@/components/manager/ui";
import { LogoMark } from "@/components/site/Logo";
import { CATEGORIES, type Category, type Project } from "@/types/project";
import type { GalleryImage } from "@/types/gallery";
import type { Client } from "@/types/client";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";
import type { Certificate } from "@/types/certificate";
import type { StudioDetails } from "@/lib/studio";
import { cn } from "@/lib/utils";

type View = "projects" | "gallery" | "quotations" | "invoices" | "certificates" | "clients";

type ManagerProps = {
  initialProjects: Project[];
  loadError: string | null;
  hasDatabase: boolean;
  uploadsReady: boolean;
  initialGallery: GalleryImage[];
  galleryLoadError: string | null;
  initialClients: Client[];
  clientsLoadError: string | null;
  initialInvoices: Invoice[];
  invoicesLoadError: string | null;
  initialQuotations: Quotation[];
  quotationsLoadError: string | null;
  initialCertificates: Certificate[];
  certificatesLoadError: string | null;
  /** Studio details for the invoice/quotation preview; private fields may be blank. */
  studio: StudioDetails;
  /** Which private studio env vars block an invoice PDF (TRN, IBAN, account name). */
  studioMissing: string[];
  /** Which block a quotation PDF (IBAN, account name only). */
  quotationStudioMissing: string[];
  /** Whether a Supabase service-role key is set for invoices/clients/quotations. */
  hasInvoiceDatabase: boolean;
};

/** Desktop table columns: order handle, Project, Category, Status, Actions. */
const ROW_GRID = "sm:grid sm:grid-cols-[2.5rem_minmax(0,1fr)_minmax(6rem,0.5fr)_11.5rem_10.5rem]";

export function Manager(props: ManagerProps) {
  return (
    <ToastProvider>
      <ManagerInner {...props} />
    </ToastProvider>
  );
}

type StatusFilter = "all" | "published" | "draft";

function ManagerInner({
  initialProjects,
  loadError,
  hasDatabase,
  uploadsReady,
  initialGallery,
  galleryLoadError,
  initialClients,
  clientsLoadError,
  initialInvoices,
  invoicesLoadError,
  initialQuotations,
  quotationsLoadError,
  initialCertificates,
  certificatesLoadError,
  studio,
  studioMissing,
  quotationStudioMissing,
  hasInvoiceDatabase,
}: ManagerProps) {
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = useState<View>("projects");
  const [projects, setProjects] = useState(initialProjects);
  const [clients, setClients] = useState(initialClients);
  const [invoices, setInvoices] = useState(initialInvoices);
  const [quotations, setQuotations] = useState(initialQuotations);
  const [certificates, setCertificates] = useState(initialCertificates);
  const [pendingClientForInvoice, setPendingClientForInvoice] = useState<string | null>(null);
  const [pendingQuotationForInvoice, setPendingQuotationForInvoice] =
    useState<QuotationPrefill | null>(null);
  const [pendingInvoiceForCertificate, setPendingInvoiceForCertificate] =
    useState<CertificatePrefill | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | Category>("All");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const latest = useRef(projects);
  latest.current = projects;

  const counts = useMemo(
    () => ({
      published: projects.filter((p) => p.status === "published").length,
      draft: projects.filter((p) => p.status === "draft").length,
      featured: projects.filter((p) => p.featured).length,
    }),
    [projects],
  );

  const filtering = query.trim() !== "" || category !== "All" || status !== "all";

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter(
      (project) =>
        (category === "All" || project.category === category) &&
        (status === "all" || project.status === status) &&
        (needle === "" ||
          [project.title, project.location, project.type].join(" ").toLowerCase().includes(needle)),
    );
  }, [projects, query, category, status]);

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setStatus("all");
  };

  /* ------------------------------ mutations ------------------------------ */

  const patch = async (
    project: Project,
    changes: Partial<Pick<Project, "status" | "featured">>,
  ) => {
    const before = latest.current;
    setProjects((list) => list.map((p) => (p.id === project.id ? { ...p, ...changes } : p)));
    try {
      await api(`/api/projects/${project.id}`, { method: "PATCH", body: JSON.stringify(changes) });
      if (changes.status) toast(changes.status === "published" ? "Published" : "Moved to drafts");
      if (changes.featured !== undefined) {
        toast(changes.featured ? "Added to the home page" : "Removed from the home page");
      }
    } catch (error) {
      setProjects(before);
      toast((error as Error).message, "error");
    }
  };

  const saveOrder = useCallback(async () => {
    try {
      await api("/api/projects/reorder", {
        method: "POST",
        body: JSON.stringify({ ids: latest.current.map((p) => p.id) }),
      });
      toast("Order saved");
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }, [toast]);

  const remove = (project: Project) =>
    setConfirm({
      title: `Delete “${project.title}”?`,
      body: "The project and its photos are removed from the site. This cannot be undone.",
      confirmLabel: "Delete project",
      destructive: true,
      onConfirm: async () => {
        const before = latest.current;
        setProjects((list) => list.filter((p) => p.id !== project.id));
        try {
          await api(`/api/projects/${project.id}`, { method: "DELETE" });
          toast("Project deleted");
        } catch (error) {
          setProjects(before);
          toast((error as Error).message, "error");
        }
      },
    });

  const onSaved = (saved: Project, isNew: boolean) => {
    setProjects((list) =>
      isNew ? [saved, ...list] : list.map((p) => (p.id === saved.id ? saved : p)),
    );
    setEditing(null);
    toast(saved.status === "published" ? (isNew ? "Published" : "Changes saved") : "Draft saved");
  };

  const signOut = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.refresh();
  };

  const typeSuggestions = useMemo(
    () => [...new Set(projects.map((p) => p.type).filter(Boolean))].sort(),
    [projects],
  );

  /* -------------------------------- render ------------------------------- */

  return (
    <div className="min-h-screen bg-limewash/60">
      <header className="sticky top-0 z-30 border-b border-ink/8 bg-chalk/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <LogoMark className="h-6 w-auto" />
            <span className="hidden text-[0.95rem] text-smoke sm:block">Portfolio manager</span>
          </div>
          <div className="flex items-center gap-1">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className={cn(buttonStyles("quiet"), "h-10 px-4")}
            >
              View site <ExternalLink size={15} strokeWidth={1.5} />
            </a>
            <button
              type="button"
              onClick={signOut}
              className={cn(buttonStyles("quiet"), "h-10 px-4")}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pt-10 pb-28 sm:px-8 sm:pt-14">
        <Segmented
          label="Section"
          value={view}
          onChange={(value) => setView(value as View)}
          options={[
            { value: "projects", label: "Projects" },
            { value: "gallery", label: "Gallery" },
            { value: "quotations", label: "Quotations" },
            { value: "invoices", label: "Invoices" },
            { value: "certificates", label: "Certificates" },
            { value: "clients", label: "Clients" },
          ]}
          className="mb-8 w-fit"
        />

        {view === "gallery" ? (
          <GalleryManager
            initialImages={initialGallery}
            loadError={galleryLoadError}
            hasDatabase={hasDatabase}
            uploadsReady={uploadsReady}
            requestConfirm={setConfirm}
          />
        ) : view === "quotations" ? (
          <QuotationsManager
            quotations={quotations}
            setQuotations={setQuotations}
            clients={clients}
            invoices={invoices}
            studio={studio}
            studioMissing={quotationStudioMissing}
            hasDatabase={hasInvoiceDatabase}
            loadError={quotationsLoadError}
            requestConfirm={setConfirm}
            onAddClient={() => setView("clients")}
            onCreateInvoice={(prefill) => {
              setPendingQuotationForInvoice(prefill);
              setView("invoices");
            }}
          />
        ) : view === "invoices" ? (
          <InvoicesManager
            invoices={invoices}
            setInvoices={setInvoices}
            clients={clients}
            studio={studio}
            studioMissing={studioMissing}
            hasDatabase={hasInvoiceDatabase}
            loadError={invoicesLoadError}
            requestConfirm={setConfirm}
            onAddClient={() => setView("clients")}
            openForClientId={pendingClientForInvoice}
            onConsumed={() => setPendingClientForInvoice(null)}
            openFromQuotation={pendingQuotationForInvoice}
            onQuotationConsumed={() => setPendingQuotationForInvoice(null)}
            onCreateCertificate={(prefill) => {
              setPendingInvoiceForCertificate(prefill);
              setView("certificates");
            }}
          />
        ) : view === "certificates" ? (
          <CertificatesManager
            certificates={certificates}
            setCertificates={setCertificates}
            clients={clients}
            studio={studio}
            uploadsReady={uploadsReady}
            hasDatabase={hasInvoiceDatabase}
            loadError={certificatesLoadError}
            requestConfirm={setConfirm}
            onAddClient={() => setView("clients")}
            openFromInvoice={pendingInvoiceForCertificate}
            onInvoiceConsumed={() => setPendingInvoiceForCertificate(null)}
          />
        ) : view === "clients" ? (
          <ClientsManager
            clients={clients}
            setClients={setClients}
            invoices={invoices}
            loadError={clientsLoadError}
            requestConfirm={setConfirm}
            onNewInvoice={(clientId) => {
              setPendingClientForInvoice(clientId);
              setView("invoices");
            }}
          />
        ) : (
          <>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Projects</h1>
            <p className="mt-3 text-smoke">
              {projects.length === 0
                ? "Nothing here yet."
                : `${counts.published} published, ${counts.draft} ${counts.draft === 1 ? "draft" : "drafts"}, ${counts.featured} on the home page`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className={cn(buttonStyles("primary"), "h-12 pr-6 pl-5")}
          >
            <Plus size={18} strokeWidth={1.75} /> New project
          </button>
        </div>

        {loadError && (
          <Notice tone="error" title="The database didn't respond">
            Projects can&apos;t be loaded or saved right now. Check that the Supabase project is
            running (free projects pause after a week without use). Details: {loadError}
          </Notice>
        )}
        {!hasDatabase && (
          <Notice title="No database connected">
            Projects are being saved to a local file on this computer. Add the Supabase keys to
            connect the live database.
          </Notice>
        )}
        {!uploadsReady && (
          <Notice title="Photo uploads are off">
            Add <code className="font-medium">BLOB_READ_WRITE_TOKEN</code> to the environment
            variables to upload photos.
          </Notice>
        )}

        {projects.length > 0 && (
          <div className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-72">
              <Search
                size={17}
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-smoke"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search projects"
                aria-label="Search projects"
                className={cn(inputStyles, "h-11 rounded-full pl-11")}
              />
            </div>
            <Segmented
              label="Category"
              value={category}
              onChange={(value) => setCategory(value as "All" | Category)}
              options={[
                { value: "All", label: "All" },
                ...CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />
            <Segmented
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as StatusFilter)}
              options={[
                { value: "all", label: "Any status" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Drafts" },
              ]}
              className="lg:ml-auto"
            />
          </div>
        )}

        {projects.length > 0 && (
          <p className="mt-6 text-[0.9rem] text-smoke">
            {filtering
              ? `Showing ${visible.length} of ${projects.length}. Clear the filters to change the order.`
              : "Drag the handle to set the order shown on the site. Starred projects appear on the home page."}
          </p>
        )}

        {projects.length === 0 ? (
          <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-24 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-limewash">
              <ImageIcon size={22} strokeWidth={1.5} />
            </span>
            <h2 className="mt-6 text-3xl font-light tracking-[-0.025em]">Add the first project</h2>
            <p className="mt-2 max-w-sm text-smoke">
              Give it a title, a few lines about the space and some photos. You can save it as a
              draft and publish later.
            </p>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className={cn(buttonStyles("primary"), "mt-7")}
            >
              <Plus size={18} strokeWidth={1.75} /> New project
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-ink/10 bg-white px-6 py-16 text-center">
            <p className="text-xl">No projects match.</p>
            <button
              type="button"
              onClick={clearFilters}
              className={cn(buttonStyles("ghost"), "mt-5")}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-3xl border border-ink/10 bg-white">
            <div
              className={cn(
                "hidden border-b border-ink/10 py-3.5 pr-5 pl-2 text-[13.5px] text-smoke sm:items-center sm:gap-x-4",
                ROW_GRID,
              )}
            >
              <span className="sr-only">Order</span>
              <span>Project</span>
              <span>Category</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            <Reorder.Group
              axis="y"
              values={filtering ? visible : projects}
              onReorder={(next) => {
                if (!filtering) setProjects(next);
              }}
            >
              <AnimatePresence initial={false}>
                {visible.map((project) => (
                  <Row
                    key={project.id}
                    project={project}
                    canReorder={!filtering}
                    onDrop={saveOrder}
                    onEdit={() => setEditing(project)}
                    onDelete={() => remove(project)}
                    onToggleFeatured={() => patch(project, { featured: !project.featured })}
                    onToggleStatus={() =>
                      patch(project, {
                        status: project.status === "published" ? "draft" : "published",
                      })
                    }
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          </div>
        )}
          </>
        )}
      </main>

      <AnimatePresence>
        {editing && (
          <ProjectEditor
            key={editing === "new" ? "new" : editing.id}
            project={editing === "new" ? null : editing}
            typeSuggestions={typeSuggestions}
            uploadsReady={uploadsReady}
            onClose={() => setEditing(null)}
            onSaved={onSaved}
            requestConfirm={setConfirm}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Row({
  project,
  canReorder,
  onDrop,
  onEdit,
  onDelete,
  onToggleFeatured,
  onToggleStatus,
}: {
  project: Project;
  canReorder: boolean;
  onDrop: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFeatured: () => void;
  onToggleStatus: () => void;
}) {
  const controls = useDragControls();
  const published = project.status === "published";
  const photoLabel = `${project.pictures.length} ${project.pictures.length === 1 ? "photo" : "photos"}`;
  // Desktop shows Category in its own column, so the second line drops it there.
  const metaRest = [project.location, photoLabel].filter(Boolean).join(", ");

  return (
    <Reorder.Item
      value={project}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0 }}
      whileDrag={{ boxShadow: "0 18px 50px rgba(27,26,23,0.18)", zIndex: 5 }}
      className={cn(
        "relative flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink/8 bg-white py-3 pr-3 pl-2 last:border-b-0 sm:gap-x-4 sm:pr-5",
        ROW_GRID,
      )}
    >
      <button
        type="button"
        aria-label={
          canReorder ? `Drag to reorder ${project.title}` : "Clear the filters to reorder"
        }
        title={canReorder ? "Drag to reorder" : "Clear the filters to reorder"}
        disabled={!canReorder}
        onPointerDown={(event) => canReorder && controls.start(event)}
        className={cn(
          "flex h-10 w-8 shrink-0 touch-none items-center justify-center rounded-lg text-smoke",
          canReorder
            ? "cursor-grab hover:bg-ink/5 hover:text-ink active:cursor-grabbing"
            : "opacity-25",
        )}
      >
        <GripVertical size={18} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={onEdit}
        className="group flex min-w-0 flex-1 items-center gap-4 text-left"
      >
        <span className="relative block h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-limewash sm:w-24">
          {project.thumbnail ? (
            <Image src={project.thumbnail} alt="" fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-smoke">
              <ImageIcon size={18} strokeWidth={1.5} />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[1.1rem] group-hover:text-walnut">
            {project.title}
          </span>
          <span className="block truncate text-[0.9rem] text-smoke">
            {/* Category rides the second line on phones; desktop has its own column. */}
            <span className="sm:hidden">
              {[project.category, metaRest].filter(Boolean).join(", ")}
            </span>
            <span className="hidden sm:inline">{metaRest}</span>
          </span>
        </span>
      </button>

      <span className="hidden text-[0.95rem] text-smoke sm:block">{project.category}</span>

      {/* On phones the controls wrap onto their own line under the title; on desktop
          `contents` lets the switch and actions become their own grid columns. */}
      <div className="flex w-full items-center justify-between pl-11 sm:contents">
        <button
          type="button"
          role="switch"
          aria-checked={published}
          aria-label={`${project.title} is ${published ? "published" : "a draft"}. Switch to ${published ? "draft" : "published"}`}
          onClick={onToggleStatus}
          className="flex shrink-0 items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 text-[0.9rem] hover:bg-ink/5"
        >
          <span
            className={cn(
              "relative h-6 w-10 rounded-full transition-colors duration-300",
              published ? "bg-ink" : "bg-stone",
            )}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className={cn(
                "absolute top-1 h-4 w-4 rounded-full bg-white",
                published ? "right-1" : "left-1",
              )}
            />
          </span>
          <span className="w-[4.6rem] text-left">{published ? "Published" : "Draft"}</span>
        </button>

        <div className="flex shrink-0 items-center">
          <IconButton
            label={project.featured ? "Remove from the home page" : "Show on the home page"}
            pressed={project.featured}
            onClick={onToggleFeatured}
          >
            <Star
              size={18}
              strokeWidth={1.5}
              className={project.featured ? "fill-lamp text-lamp" : undefined}
            />
          </IconButton>
          <a
            href={`/work/${project.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`${published ? "View" : "Preview"} ${project.title} on the site`}
            title={published ? "View on the site" : "Preview the draft"}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
          >
            <ExternalLink size={17} strokeWidth={1.5} />
          </a>
          <IconButton label={`Edit ${project.title}`} onClick={onEdit}>
            <Pencil size={17} strokeWidth={1.5} />
          </IconButton>
          <IconButton label={`Delete ${project.title}`} onClick={onDelete} danger>
            <Trash2 size={17} strokeWidth={1.5} />
          </IconButton>
        </div>
      </div>
    </Reorder.Item>
  );
}

function IconButton({
  label,
  onClick,
  children,
  pressed,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  pressed?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-lg text-smoke transition-colors duration-200 hover:bg-ink/5",
        danger ? "hover:text-[#8f2f1c]" : "hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function Segmented({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-ink/10 bg-white p-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative h-9 shrink-0 rounded-full px-3.5 text-[0.9rem] whitespace-nowrap transition-colors duration-200",
              active ? "text-chalk" : "text-ink hover:bg-ink/5",
            )}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${label}`}
                className="absolute inset-0 rounded-full bg-ink"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Notice({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "info" | "error";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "mt-8 rounded-2xl border p-5",
        tone === "error" ? "border-[#8f2f1c]/30 bg-[#8f2f1c]/6" : "border-lamp/45 bg-lamp/10",
      )}
    >
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-[0.95rem] text-ink/75">{children}</p>
    </div>
  );
}
