import { useEffect, useState } from "react";
import { apiGet, apiPut, apiDelete } from "../lib/api";

type Lead = {
  id: number;
  message: string;
  label: string;
  vehicle_id: number | null;
  vehicle_name: string | null;
  status: "new" | "handled";
  created_at: string;
};

export default function LeadsAdmin() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "new" | "handled">("all");
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    apiGet<Lead[]>("/api/assistant/leads")
      .then(setLeads)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const setStatus = async (lead: Lead, status: "new" | "handled") => {
    await apiPut(`/api/assistant/leads/${lead.id}`, { status });
    load();
  };

  const remove = async (lead: Lead) => {
    if (!confirm("Supprimer cette demande ?")) return;
    await apiDelete(`/api/assistant/leads/${lead.id}`);
    load();
  };

  const newCount = leads.filter((l) => l.status === "new").length;
  const visible = leads.filter((l) => filter === "all" || l.status === filter);

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="font-heading font-bold text-2xl text-[#252A30]">Demandes reçues depuis l'assistant</h1>
      <p className="text-sm text-[#63625B] mt-1.5 max-w-2xl">
        Lorsqu'un visiteur demande à négocier, réserver, acheter ou parler à un conseiller, l'assistant
        enregistre sa demande ici (message et véhicule concerné, sans donnée personnelle).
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
              filter === key
                ? "bg-[#142D4E] text-white border-[#142D4E]"
                : "bg-[#FAF8F3] text-[#252A30] border-[#DDD6C8] hover:border-[#3478C7]"
            }`}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={load} className="ml-auto text-sm font-semibold text-[#2A6BB8] hover:underline">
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
              Les demandes apparaîtront ici dès qu'un visiteur écrira à l'assistant pour être contacté,
              négocier ou réserver un véhicule.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((l) => (
              <div
                key={l.id}
                className={`rounded-2xl border p-5 ${
                  l.status === "new" ? "bg-[#FAF8F3] border-[#DDD6C8]" : "bg-[#F4F1EA] border-[#E4DED2]"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      l.status === "new"
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200"
                    }`}
                  >
                    {l.status === "new" ? "À traiter" : "Traitée"}
                  </span>
                  {l.vehicle_name && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E9E2D4] text-[#142D4E]">
                      {l.vehicle_name}{l.vehicle_id ? ` · réf. ${l.vehicle_id}` : ""}
                    </span>
                  )}
                  <span className="text-xs text-[#63625B] ml-auto">{l.created_at}</span>
                </div>
                <p className="text-[#252A30] text-sm md:text-[15px] leading-relaxed whitespace-pre-line">« {l.message} »</p>
                {l.label && <p className="text-xs text-[#63625B] mt-2">Action proposée : {l.label}</p>}
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  {l.status === "new" ? (
                    <button type="button" onClick={() => setStatus(l, "handled")} className="btn btn-primary btn-sm">
                      Marquer comme traitée
                    </button>
                  ) : (
                    <button type="button" onClick={() => setStatus(l, "new")} className="btn btn-outline btn-sm">
                      Rouvrir
                    </button>
                  )}
                  <button type="button" onClick={() => remove(l)} className="text-sm font-semibold text-red-700 hover:underline px-1">
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
