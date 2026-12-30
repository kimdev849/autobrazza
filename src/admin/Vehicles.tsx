import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiDelete } from "../lib/api";
import { Icon, PageHeader, Card, StatusBadge, EmptyState, Spinner } from "./ui";

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "published", label: "Publiés" },
  { value: "draft", label: "Brouillons" },
  { value: "reserved", label: "Réservés" },
  { value: "sold", label: "Vendus" },
];

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    setError("");
    apiGet<any[]>("/api/vehicles?all=1")
      .then(setVehicles)
      .catch((e) => setError(e.message || "Chargement impossible"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const remove = async (id: number, name: string) => {
    if (!confirm(`Supprimer définitivement « ${name} » et toutes ses photos ?`)) return;
    setDeletingId(id);
    try {
      await apiDelete(`/api/vehicles/${id}`);
      setVehicles((list) => list.filter((v) => v.id !== id));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeletingId(null);
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: vehicles.length };
    for (const v of vehicles) c[v.status] = (c[v.status] || 0) + 1;
    return c;
  }, [vehicles]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (status !== "all" && v.status !== status) return false;
      if (!q) return true;
      return `${v.brand} ${v.model} ${v.version || ""} ${v.reference || ""} ${v.year}`.toLowerCase().includes(q);
    });
  }, [vehicles, query, status]);

  const coverOf = (v: any) => v.images?.[0]?.url || v.photos?.[0] || null;

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Catalogue"
        title="Gestion des véhicules"
        description="Ajoutez, modifiez et publiez vos annonces. Chaque véhicule peut contenir plusieurs photos."
        actions={
          <Link to="/admin/vehicules/nouveau" className="btn btn-primary btn-sm">
            <Icon name="plus" size={15} /> Ajouter un véhicule
          </Link>
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Icon name="search" size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#63625B]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher marque, modèle, référence…"
            className="field field-icon"
            aria-label="Rechercher un véhicule"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setStatus(t.value)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                status === t.value
                  ? "bg-[#142D4E] text-white border-[#142D4E]"
                  : "bg-[#FBFAF6] text-[#142D4E] border-[#E4DED2] hover:border-[#3478C7]"
              }`}
            >
              {t.label} <span className="opacity-60">({counts[t.value] || 0})</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">{error}</p>}

      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-white/70 border border-[#E4DED2] animate-pulse" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <Card>
          <EmptyState
            icon="car"
            title="Aucun véhicule enregistré"
            description="Créez votre première annonce : informations, caractéristiques et photos sont regroupées dans une seule fiche guidée."
            action={
              <Link to="/admin/vehicules/nouveau" className="btn btn-primary btn-sm">
                <Icon name="plus" size={15} /> Ajouter un véhicule
              </Link>
            }
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon="search"
            title="Aucun résultat"
            description="Essayez une autre recherche ou un autre statut."
            action={
              <button type="button" onClick={() => { setQuery(""); setStatus("all"); }} className="btn btn-outline btn-sm">
                Réinitialiser les filtres
              </button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Tableau desktop */}
          <Card className="hidden md:block overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F4F1EA]/80 text-[#63625B] text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold">Véhicule</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Année</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Prix</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Photos</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Statut</th>
                  <th className="text-right px-5 py-3.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE9DF]">
                {visible.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F4F1EA]/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-12 rounded-xl overflow-hidden bg-[#E4DED2] flex items-center justify-center shrink-0 text-[#63625B]">
                          {coverOf(v) ? <img src={coverOf(v)} alt="" className="w-full h-full object-cover" /> : <Icon name="image" size={18} />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#252A30] truncate">{v.brand} {v.model}</div>
                          <div className="text-xs text-[#63625B] mt-0.5 truncate">
                            {v.version ? `${v.version} · ` : ""}{v.category}{v.reference ? ` · ${v.reference}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#252A30]">{v.year}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#142D4E] whitespace-nowrap">
                      {new Intl.NumberFormat("fr-FR").format(v.price)} FCFA
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${v.images?.length ? "text-[#252A30]" : "text-amber-700"}`}>
                        <Icon name="image" size={14} /> {v.images?.length || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={v.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/vehicules/${v.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#142D4E] hover:bg-[#142D4E]/5 transition-colors"
                        >
                          <Icon name="settings" size={14} /> Modifier
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(v.id, `${v.brand} ${v.model}`)}
                          disabled={deletingId === v.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50"
                        >
                          {deletingId === v.id ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="trash" size={14} />}
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Cartes mobile */}
          <div className="md:hidden space-y-3">
            {visible.map((v) => (
              <Card key={v.id} className="overflow-hidden">
                <div className="flex gap-3 p-3.5">
                  <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#E4DED2] flex items-center justify-center shrink-0 text-[#63625B]">
                    {coverOf(v) ? <img src={coverOf(v)} alt="" className="w-full h-full object-cover" /> : <Icon name="image" size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-heading font-bold text-sm text-[#142D4E] leading-tight">{v.brand} {v.model}</div>
                      <StatusBadge status={v.status} />
                    </div>
                    <div className="text-xs text-[#63625B] mt-1">{v.year} · {v.category} · {v.images?.length || 0} photo{(v.images?.length || 0) > 1 ? "s" : ""}</div>
                    <div className="font-heading font-bold text-sm text-[#142D4E] mt-1.5">
                      {new Intl.NumberFormat("fr-FR").format(v.price)} FCFA
                    </div>
                  </div>
                </div>
                <div className="flex border-t border-[#EEE9DF] divide-x divide-[#EEE9DF]">
                  <Link
                    to={`/admin/vehicules/${v.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-[#142D4E] hover:bg-[#F4F1EA]/60"
                  >
                    <Icon name="settings" size={14} /> Modifier
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(v.id, `${v.brand} ${v.model}`)}
                    disabled={deletingId === v.id}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    {deletingId === v.id ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="trash" size={14} />}
                    Supprimer
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
