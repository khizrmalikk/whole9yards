"use client";

import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  api,
  buttonStyles,
  inputStyles,
  useToast,
  type ConfirmRequest,
} from "@/components/manager/ui";
import { INVOICES_BEFORE_SYSTEM } from "@/types/invoice";
import type { Client } from "@/types/client";
import type { Invoice } from "@/types/invoice";
import { cn } from "@/lib/utils";

/** "Emaar Properties" suggests EMAAR: the first word, letters only, up to five. */
function suggestCode(name: string): string {
  return (name.trim().split(/\s+/)[0] || "").replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase();
}

type Props = {
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  invoices: Invoice[];
  loadError: string | null;
  requestConfirm: (request: ConfirmRequest) => void;
  onNewInvoice: (clientId: string) => void;
};

export function ClientsManager({
  clients,
  setClients,
  invoices,
  loadError,
  requestConfirm,
  onNewInvoice,
}: Props) {
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [address, setAddress] = useState("");
  const [trn, setTrn] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const shownCode = codeTouched ? code : suggestCode(name);
  const nextCount = useMemo(
    () => invoices.reduce((max, inv) => Math.max(max, inv.count), INVOICES_BEFORE_SYSTEM) + 1,
    [invoices],
  );

  const reset = () => {
    setEditingId(null);
    setName("");
    setCode("");
    setCodeTouched(false);
    setAddress("");
    setTrn("");
    setError(false);
  };

  const startEdit = (client: Client) => {
    setEditingId(client.id);
    setName(client.name);
    setCode(client.code);
    setCodeTouched(true);
    setAddress(client.address);
    setTrn(client.trn);
    setError(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    if (!name.trim()) {
      setError(true);
      return;
    }
    setBusy(true);
    const body = JSON.stringify({ name, code: shownCode, address, trn });
    try {
      if (editingId) {
        const updated = await api<Client>(`/api/clients/${editingId}`, { method: "PUT", body });
        setClients((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        toast("Changes saved");
      } else {
        const created = await api<Client>("/api/clients", { method: "POST", body });
        setClients((list) => [...list, created]);
        toast("Client saved");
      }
      reset();
    } catch (caught) {
      toast((caught as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = (client: Client) =>
    requestConfirm({
      title: `Delete “${client.name}”?`,
      body: "The client is removed. Their past invoices keep their own copy of the details and are not changed.",
      confirmLabel: "Delete client",
      destructive: true,
      onConfirm: async () => {
        const before = clients;
        setClients((list) => list.filter((c) => c.id !== client.id));
        if (editingId === client.id) reset();
        try {
          await api(`/api/clients/${client.id}`, { method: "DELETE" });
          toast("Client deleted");
        } catch (caught) {
          setClients(before);
          toast((caught as Error).message, "error");
        }
      },
    });

  const count = clients.length;

  return (
    <>
      <div>
        <h1 className="text-5xl font-light tracking-[-0.035em] sm:text-6xl">Clients</h1>
        <p className="mt-3 text-smoke">
          {count === 0
            ? "No clients yet. Add your first on the right."
            : `${count} saved ${count === 1 ? "client" : "clients"}.`}
        </p>
      </div>

      {loadError && (
        <div role="alert" className="mt-8 rounded-2xl border border-[#8f2f1c]/30 bg-[#8f2f1c]/6 p-5">
          <p className="font-medium">The clients couldn’t be loaded</p>
          <p className="mt-1 text-[0.95rem] text-ink/75">{loadError}</p>
        </div>
      )}

      <div className="mt-10 flex flex-col items-start gap-6 lg:flex-row">
        {/* Saved clients table */}
        <div className="w-full min-w-0 overflow-x-auto rounded-3xl border border-ink/10 bg-white lg:flex-[999_1_0]">
          {count === 0 ? (
            <p className="px-6 py-16 text-center text-smoke">
              Saved clients appear here. Choosing one on an invoice fills in their details.
            </p>
          ) : (
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-ink/10 text-[13.5px] text-smoke">
                  <th className="w-[26%] py-3.5 pr-4 pl-6 font-normal">Client</th>
                  <th className="w-[12%] px-4 py-3.5 font-normal">Code</th>
                  <th className="w-[34%] px-4 py-3.5 font-normal">Address</th>
                  <th className="w-[28%] px-4 py-3.5 font-normal">TRN</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id} className="border-b border-ink/8 last:border-b-0">
                    <th scope="row" className="py-4 pr-4 pl-6 align-top font-normal">
                      <button
                        type="button"
                        onClick={() => startEdit(client)}
                        className="block text-left text-[1.1rem] hover:text-walnut"
                      >
                        {client.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNewInvoice(client.id)}
                        className="mt-1 text-[0.9rem] text-smoke underline-offset-2 hover:text-ink hover:underline"
                      >
                        New invoice
                      </button>
                    </th>
                    <td className="px-4 py-4 align-top tabular-nums">{client.code}</td>
                    <td className="px-4 py-4 align-top text-[0.95rem] text-smoke">
                      {client.address || "—"}
                    </td>
                    <td className="px-4 py-4 align-top tabular-nums">{client.trn || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Add / edit card */}
        <div className="w-full rounded-3xl border border-ink/10 bg-white p-7 lg:max-w-[420px] lg:flex-[1_1_340px]">
          <h2 className="text-2xl font-light tracking-[-0.02em]">
            {editingId ? "Edit client" : "Add a client"}
          </h2>
          <p className="mt-1.5 text-[0.9rem] text-smoke">
            {editingId
              ? "Changes here don’t alter invoices already saved for this client."
              : "Save their details once. After that, choosing them fills in the invoice."}
          </p>

          <div className="mt-6 flex flex-col gap-[18px]">
            <div>
              <label htmlFor="c-name" className="mb-1.5 block text-[0.9rem] font-medium">
                Client name
              </label>
              <input
                id="c-name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(false);
                }}
                placeholder="e.g. Stay by Latinem"
                aria-invalid={error}
                className={cn(inputStyles, error && "border-[#8f2f1c]")}
              />
              {error && (
                <p role="alert" className="mt-1.5 text-[0.9rem] text-[#8f2f1c]">
                  Add the client’s name.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="c-code" className="mb-1.5 block text-[0.9rem] font-medium">
                Short code
              </label>
              <input
                id="c-code"
                type="text"
                value={shownCode}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  setCodeTouched(true);
                }}
                placeholder="STAY"
                className={inputStyles}
              />
              <p className="mt-1.5 text-[0.8rem] text-smoke">
                Goes in the middle of their invoice numbers: TW9Y-{shownCode || "CODE"}-{nextCount}
              </p>
            </div>

            <div>
              <label htmlFor="c-address" className="mb-1.5 block text-[0.9rem] font-medium">
                Address
              </label>
              <textarea
                id="c-address"
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Sobha Saphire, 13th floor, Al Khail Road, Business Bay, Dubai"
                className={cn(inputStyles, "h-auto resize-y py-3")}
              />
            </div>

            <div>
              <label htmlFor="c-trn" className="mb-1.5 block text-[0.9rem] font-medium">
                Client’s TRN
              </label>
              <input
                id="c-trn"
                type="text"
                inputMode="numeric"
                value={trn}
                onChange={(event) => setTrn(event.target.value)}
                placeholder="e.g. 100123456700003 (15 digits)"
                className={inputStyles}
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={save}
                disabled={busy}
                className={cn(buttonStyles("primary"), "h-12 flex-1")}
              >
                {editingId ? "Save changes" : "Save client"}
              </button>
              {editingId && (
                <>
                  <button
                    type="button"
                    onClick={() => remove(clients.find((c) => c.id === editingId)!)}
                    className={cn(buttonStyles("danger"), "h-12")}
                  >
                    <Trash2 size={17} strokeWidth={1.5} /> Delete
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    className={cn(buttonStyles("ghost"), "h-12")}
                  >
                    New
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
