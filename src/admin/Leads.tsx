import { useEffect, useState } from "react";
import { apiGet, apiPut, apiDelete } from "../lib/api";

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
    <div className={`rounded-2xl border p-5 ${lead.status === "new" ? "bg-[#FAF8F3] border-[#DDD6C8]" : "bg-[#F4F1EA] border-[#E4DED2]"}`}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${lead.status === "new" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`}>
          {lead.status === "new" ? "À traiter" : "Traitée"}
        </span>
        {lead.vehicle_name && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E9E2D4] text-[#142D4E]">
            {lead.vehicle_name}{lead.vehicle_id ? ` · réf. véhicule interne ${lead.vehicle_id}` : ""}
          </span>
        )}
        <span className="text-xs text-[#63625B] ml-auto">{new Date(lead.created_at).toLocaleString("fr-FR")}</span>
      </div>
      <p className="text-[#252A30] text-sm md:text-[15px] leading-relaxed whitespace-pre-line">« {lead.message} »</p>
      {lead.label && <p className="text-xs text-[#63625B] mt-2">Action proposée : {lead.label}</p>}

      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Nom du prospect (facultatif)</label>
          <input value={form.prospect_name} onChange={(e) => setField("prospect_name", e.target.value)} className="field text-sm" placeholder="Seulement si communiqué" />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Téléphone (facultatif)</label>
          <input value={form.prospect_phone} onChange={(e) => setField("prospect_phone", e.target.value)} className="field text-sm" placeholder="Seulement si communiqué" />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Budget annoncé (FCFA)</label>
          <input type="number" value={form.budget_xaf} onChange={(e) => setField("budget_xaf", e.target.value)} className="field text-sm" />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Véhicule recherché</label>
          <input value={form.vehicle_interested} onChange={(e) => setField("vehicle_interested", e.target.value)} className="field text-sm" placeholder="Ex. SUV familial" />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Source du contact</label>
          <select value={form.source} onChange={(e) => setField("source", e.target.value)} className="field text-sm">
            {SOURCES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-3">
        <label className="block text-[11px] font-semibold text-[#252A30] mb-1">Notes commerciales internes (jamais transmises à l'IA ni au public)</label>
        <textarea value={form.internal_notes} onChange={(e) => setField("internal_notes", e.target.value)} rows={2} className="field text-sm resize-y" placeholder="Suivi, rappel prévu, informations internes…" />
      </div>

      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => save()} disabled={saving} className="btn btn-primary btn-sm disabled:opacity-60">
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
        <button type="button" onClick={remove} className="text-sm font-semibold text-red-700 hover:underline px-1">
          Supprimer
        </button>
        {saved && <span className="text-sm text-[#146737]">Enregistré.</span>}
      </div>
    </div>
  );
}

export default function LeadsAdmin() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "new" | "handled">("all");
  const [error, setError] = useState("");

  const load = () => {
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
    <div className="p-8 max-w-5xl">
      <h1 className="font-heading font-bold text-2xl text-[#252A30]">Demandes reçues depuis l'assistant</h1>
      <p className="text-sm text-[#63625B] mt-1.5 max-w-3xl">
        Chaque demande de contact, de négociation ou de réservation passée par l'assistant est enregistrée ici.
        Le nom et le téléphone ne sont enregistrés que si le visiteur les communique lui-même. Les notes internes restent privées :
        elles ne sont jamais transmises à l'IA publique.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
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
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
              filter === key ? "bg-[#142D4E] text-white border-[#142D4E]" : "bg-[#FAF8F3] text-[#252A30] border-[#DDD6C8] hover:border-[#3478C7]"
            }`}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => { setLoading(true); load(); }} className="ml-auto text-sm font-semibold text-[#2A6BB8] hover:underline">
          Actualiser
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      <div className="mt-6">
        {loading ? (
          <div className="text-[#63625B] text-sm">Chargement…</div>
        ) : visible.length === 0 ? (
          <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-10 text-center">
            <div className="font-heading font-bold text-lg text-[#252A30]">
              {leads.length === 0 ? "Aucune demande pour le moment." : "Aucune demande dans cette catégorie."}
            </div>
            <p className="text-sm text-[#63625B] mt-2 max-w-md mx-auto">
              Les demandes apparaîtront ici dès qu'un visiteur écrira à l'assistant pour être contacté, négocier ou réserver un véhicule.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visible.map((l) => (
              <LeadCard key={l.id} lead={l} onChanged={load} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
