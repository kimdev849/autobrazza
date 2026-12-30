import { useEffect, useState } from "react";
import { apiGet, apiPut, apiDelete } from "../lib/api";
import { Icon, PageHeader, Card, EmptyState, Spinner } from "./ui";

type Lead = {
  id: number;
  message: string;
  label: string;
  vehicle_id: number | null;
  vehicle_name: string | null;
  vehicle_interested: string | null;
  budget_xaf: number | null;
  prospect_name: string | null;
  prospect_phone: string | null;
  source: "site" | "assistant" | "whatsapp";
  status: "new" | "handled";
  internal_notes: string | null;
  created_at: string;
};

const SOURCES: { value: Lead["source"]; label: string }[] = [
  { value: "assistant", label: "Assistant IA" },
  { value: "site", label: "Site" },
  { value: "whatsapp", label: "WhatsApp" },
];

function LeadCard({ lead, onChanged }: { lead: Lead; onChanged: () => void }) {
  const [form, setForm] = useState({
    prospect_name: lead.prospect_name || "",
    prospect_phone: lead.prospect_phone || "",
    budget_xaf: lead.budget_xaf != null ? String(lead.budget_xaf) : "",
    vehicle_interested: lead.vehicle_interested || "",
    source: lead.source,
    internal_notes: lead.internal_notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(lead.status === "new");

  const save = async (patch: Record<string, any> = {}) => {
    setSaving(true);
    setErr("");
    setSaved(false);
    try {
      await apiPut(`/api/assistant/leads/${lead.id}`, {
        prospect_name: form.prospect_name || null,
        prospect_phone: form.prospect_phone || null,
        budget_xaf: form.budget_xaf === "" ? null : Number(form.budget_xaf),
        vehicle_interested: form.vehicle_interested || null,
        source: form.source,
        internal_notes: form.internal_notes || null,
        ...patch,
      });
      setSaved(true);
      onChanged();
    } catch (e: any) {
      setErr(e.message || "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const setField = (k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setSaved(false);
  };

  const remove = async () => {
    if (!confirm("Supprimer cette demande ?")) return;
    await apiDelete(`/api/assistant/leads/${lead.id}`);
    onChanged();
  };

  return (
    <Card className="overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
            lead.status === "new" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${lead.status === "new" ? "bg-amber-500" : "bg-emerald-500"}`} />
            {lead.status === "new" ? "À traiter" : "Traitée"}
          </span>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#142D4E]/5 text-[#142D4E]">
            {SOURCES.find((s) => s.value === lead.source)?.label || lead.source}
          </span>
          {lead.vehicle_name && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#E9E2D4] text-[#142D4E]">
              <Icon name="car" size={12} /> {lead.vehicle_name}
            </span>
          )}
          <span className="text-[11px] text-[#63625B] ml-auto whitespace-nowrap">{new Date(lead.created_at).toLocaleString("fr-FR")}</span>
        </div>

        <p className="text-[#252A30] text-sm md:text-[15px] leading-relaxed whitespace-pre-line rounded-xl bg-[#F4F1EA]/60 px-3.5 py-3">
          « {lead.message} »
        </p>
        {lead.label && (
          <p className="text-xs text-[#63625B] mt-2 flex items-center gap-1.5">
            <Icon name="sparkle" size={13} /> Action proposée : {lead.label}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#142D4E] hover:text-[#3478C7]"
          >
            <Icon name={open ? "down" : "arrowRight"} size={14} />
            {open ? "Masquer la fiche client" : "Ouvrir la fiche client"}
          </button>
          {!open && (lead.prospect_name || lead.prospect_phone) && (
            <span className="text-xs text-[#63625B]">
              {lead.prospect_name || "—"}{lead.prospect_phone ? ` · ${lead.prospect_phone}` : ""}
            </span>
          )}
        </div>

        {open && (
          <div className="mt-4 pt-4 border-t border-[#EEE9DF]">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <LeadField label="Nom du prospect (facultatif)">
                <input value={form.prospect_name} onChange={(e) => setField("prospect_name", e.target.value)} className="field text-sm" placeholder="Seulement si communiqué" />
              </LeadField>
              <LeadField label="Téléphone (facultatif)">
                <input value={form.prospect_phone} onChange={(e) => setField("prospect_phone", e.target.value)} className="field text-sm" placeholder="Seulement si communiqué" />
              </LeadField>
              <LeadField label="Budget annoncé (FCFA)">
                <input type="number" value={form.budget_xaf} onChange={(e) => setField("budget_xaf", e.target.value)} className="field text-sm" />
              </LeadField>
              <LeadField label="Véhicule recherché">
                <input value={form.vehicle_interested} onChange={(e) => setField("vehicle_interested", e.target.value)} className="field text-sm" placeholder="Ex. SUV familial" />
              </LeadField>
              <LeadField label="Source du contact">
                <select value={form.source} onChange={(e) => setField("source", e.target.value)} className="field text-sm">
                  {SOURCES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </LeadField>
            </div>
            <div className="mt-3.5">
              <LeadField label="Notes commerciales internes (jamais transmises à l'IA ni au public)">
                <textarea value={form.internal_notes} onChange={(e) => setField("internal_notes", e.target.value)} rows={2} className="field text-sm resize-y" placeholder="Suivi, rappel prévu, informations internes…" />
              </LeadField>
            </div>
          </div>
        )}

        {err && <p className="mt-3 text-sm text-rose-700">{err}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => save()} disabled={saving} className="btn btn-primary btn-sm disabled:opacity-60">
            {saving ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="check" size={14} />}
            {saving ? "Enregistrement…" : "Enregistrer la fiche"}
          </button>
          {lead.status === "new" ? (
            <button type="button" onClick={() => save({ status: "handled" })} disabled={saving} className="btn btn-outline btn-sm">
              Marquer comme traitée
            </button>
          ) : (
            <button type="button" onClick={() => save({ status: "new" })} disabled={saving} className="btn btn-outline btn-sm">
              Rouvrir
            </button>
          )}
          <button type="button" onClick={remove} className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline px-1">
            <Icon name="trash" size={14} /> Supprimer
          </button>
          {saved && <span className="text-xs font-medium text-emerald-700">Enregistré.</span>}
        </div>
      </div>
    </Card>
  );
}

function LeadField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-semibold text-[#142D4E] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export default function LeadsAdmin() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "new" | "handled">("all");
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    apiGet<Lead[]>("/api/assistant/leads")
      .then(setLeads)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const newCount = leads.filter((l) => l.status === "new").length;
  const visible = leads.filter((l) => filter === "all" || l.status === filter);

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-5xl mx-auto">
      <PageHeader
        eyebrow="Relation client"
        title="Demandes clients"
        description="Chaque demande de contact, de négociation ou de réservation passée par l'assistant est enregistrée ici. Le nom et le téléphone ne sont enregistrés que si le visiteur les communique lui-même."
        actions={
          <button type="button" onClick={load} className="btn btn-outline btn-sm">
            <Icon name="activity" size={15} /> Actualiser
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {(
          [
            ["new", `À traiter (${newCount})`],
            ["handled", "Traitées"],
            ["all", `Toutes (${leads.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              filter === key ? "bg-[#142D4E] text-white border-[#142D4E]" : "bg-[#FBFAF6] text-[#142D4E] border-[#E4DED2] hover:border-[#3478C7]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">{error}</p>}

      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white/70 border border-[#E4DED2] animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon="inbox"
            title={leads.length === 0 ? "Aucune demande pour le moment" : "Aucune demande dans cette catégorie"}
            description="Les demandes apparaîtront ici dès qu'un visiteur écrira à l'assistant pour être contacté, négocier ou réserver un véhicule."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {visible.map((l) => (
            <LeadCard key={l.id} lead={l} onChanged={load} />
          ))}
        </div>
      )}
    </div>
  );
}
