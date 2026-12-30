import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../lib/api";
import { Icon, PageHeader, Card, StatusBadge, EmptyState } from "./ui";

const formatFCFA = (n: number | null | undefined) =>
  n == null ? "—" : `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

const timeAgo = (iso: string) => {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const mins = Math.max(0, Math.round((Date.now() - d) / 60000));
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return new Date(iso).toLocaleDateString("fr-FR");
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGet("/api/stats").then(setStats).catch((e) => setError(e.message || "Chargement impossible"));
  }, []);

  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  if (!stats) {
    return (
      <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
        <PageHeader eyebrow="Administration" title="Tableau de bord" description={error || "Chargement de l'activité…"} />
        {error ? (
          <Card><EmptyState icon="shield" title="Impossible de charger les statistiques" description={error} /></Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-white/70 border border-[#E4DED2] animate-pulse" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const statusRows = [
    { key: "published", label: "Publiés", count: stats.published, color: "#1F8A5B" },
    { key: "reserved", label: "Réservés", count: stats.reserved, color: "#C98A1C" },
    { key: "sold", label: "Vendus", count: stats.sold, color: "#B45353" },
    { key: "draft", label: "Brouillons", count: stats.drafts, color: "#8A93A0" },
  ];
  const totalStatus = Math.max(1, statusRows.reduce((s, r) => s + (r.count || 0), 0));
  const byCategory: { category: string; count: number }[] = stats.byCategory || [];
  const maxCat = Math.max(1, ...byCategory.map((c) => c.count));

  const kpis = [
    { label: "Véhicules publiés", value: stats.published ?? 0, icon: "car", tone: "bg-emerald-50 text-emerald-700", to: "/admin/vehicules" },
    { label: "Réservés", value: stats.reserved ?? 0, icon: "clock", tone: "bg-amber-50 text-amber-700", to: "/admin/vehicules" },
    { label: "Vendus", value: stats.sold ?? 0, icon: "check", tone: "bg-rose-50 text-rose-700", to: "/admin/vehicules" },
    { label: "Total véhicules", value: stats.total ?? 0, icon: "dashboard", tone: "bg-[#142D4E]/5 text-[#142D4E]", to: "/admin/vehicules" },
    { label: "Vues cumulées", value: stats.views ?? 0, icon: "eye", tone: "bg-sky-50 text-sky-700" },
    { label: "Demandes à traiter", value: stats.leadsNew ?? 0, icon: "inbox", tone: "bg-[#3478C7]/10 text-[#2A6BB8]", to: "/admin/demandes" },
  ];

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow={today}
        title="Tableau de bord"
        description="Vue d'ensemble de l'activité Auto Brazza : véhicules, demandes clients et dernières actions."
        actions={
          <>
            <Link to="/" className="btn btn-outline btn-sm">
              <Icon name="external" size={15} /> Voir le site
            </Link>
            <Link to="/admin/vehicules/nouveau" className="btn btn-primary btn-sm">
              <Icon name="plus" size={15} /> Ajouter un véhicule
            </Link>
          </>
        }
      />

      {/* Indicateurs principaux */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpis.map((k) => {
          const inner = (
            <Card className="p-4 h-full hover:border-[#3478C7]/50 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#63625B] leading-tight">{k.label}</span>
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${k.tone}`}>
                  <Icon name={k.icon} size={16} />
                </span>
              </div>
              <div className="font-heading font-extrabold text-2xl md:text-[1.7rem] text-[#142D4E] mt-2.5 tabular-nums">
                {new Intl.NumberFormat("fr-FR").format(k.value)}
              </div>
            </Card>
          );
          return k.to ? (
            <Link key={k.label} to={k.to} className="block h-full">
              {inner}
            </Link>
          ) : (
            <div key={k.label} className="h-full">{inner}</div>
          );
        })}
      </div>

      {/* Graphiques sobres */}
      <div className="grid lg:grid-cols-2 gap-4 mt-5">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Répartition par statut</h2>
            <span className="text-xs text-[#63625B]">{stats.total} véhicule{stats.total > 1 ? "s" : ""}</span>
          </div>
          {stats.total === 0 ? (
            <p className="text-sm text-[#63625B]">Aucun véhicule enregistré pour le moment.</p>
          ) : (
            <>
              <div className="flex h-3 rounded-full overflow-hidden bg-[#EDE8DD]">
                {statusRows.filter((r) => r.count > 0).map((r) => (
                  <div
                    key={r.key}
                    title={`${r.label} : ${r.count}`}
                    style={{ width: `${(r.count / totalStatus) * 100}%`, backgroundColor: r.color }}
                    className="h-full transition-all"
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                {statusRows.map((r) => (
                  <div key={r.key} className="rounded-xl bg-[#F4F1EA]/70 px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#63625B]">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                      {r.label}
                    </div>
                    <div className="font-heading font-bold text-lg text-[#142D4E] mt-0.5 tabular-nums">{r.count}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Véhicules par carrosserie</h2>
            <Icon name="chart" size={17} className="text-[#63625B]" />
          </div>
          {byCategory.length === 0 ? (
            <p className="text-sm text-[#63625B]">Les catégories apparaîtront dès le premier véhicule ajouté.</p>
          ) : (
            <div className="space-y-3">
              {byCategory.slice(0, 6).map((c) => (
                <div key={c.category}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#252A30] capitalize">{c.category}</span>
                    <span className="font-semibold text-[#142D4E] tabular-nums">{c.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDE8DD] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#142D4E] to-[#3478C7]" style={{ width: `${Math.max(6, (c.count / maxCat) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Listes : dernières annonces + demandes */}
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-4 mt-5">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 sm:px-6 pt-5 sm:pt-6 pb-3">
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Dernières annonces ajoutées</h2>
            <Link to="/admin/vehicules" className="text-xs font-semibold text-[#2A6BB8] hover:underline inline-flex items-center gap-1">
              Tout voir <Icon name="arrowRight" size={13} />
            </Link>
          </div>
          {!stats.recentVehicles?.length ? (
            <EmptyState
              icon="car"
              title="Aucune annonce pour le moment"
              description="Ajoutez votre premier véhicule avec ses photos pour le voir apparaître ici."
              action={<Link to="/admin/vehicules/nouveau" className="btn btn-primary btn-sm"><Icon name="plus" size={14} /> Ajouter un véhicule</Link>}
            />
          ) : (
            <ul className="divide-y divide-[#EEE9DF]">
              {stats.recentVehicles.map((v: any) => (
                <li key={v.id}>
                  <Link to={`/admin/vehicules/${v.id}`} className="flex items-center gap-3.5 px-5 sm:px-6 py-3 hover:bg-[#F4F1EA]/60 transition-colors">
                    <div className="w-14 h-11 rounded-xl overflow-hidden bg-[#E4DED2] flex items-center justify-center shrink-0 text-[#63625B]">
                      {v.cover ? <img src={v.cover} alt="" className="w-full h-full object-cover" /> : <Icon name="image" size={18} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#252A30] truncate">{v.brand} {v.model}</div>
                      <div className="text-xs text-[#63625B] mt-0.5">{v.year} · {formatFCFA(v.price)}</div>
                    </div>
                    <StatusBadge status={v.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 sm:px-6 pt-5 sm:pt-6 pb-3">
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Dernières demandes clients</h2>
            <Link to="/admin/demandes" className="text-xs font-semibold text-[#2A6BB8] hover:underline inline-flex items-center gap-1">
              Tout voir <Icon name="arrowRight" size={13} />
            </Link>
          </div>
          {!stats.recentLeads?.length ? (
            <EmptyState icon="inbox" title="Aucune demande reçue" description="Les demandes envoyées via l'assistant apparaîtront ici." />
          ) : (
            <ul className="divide-y divide-[#EEE9DF]">
              {stats.recentLeads.map((l: any) => (
                <li key={l.id} className="px-5 sm:px-6 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      l.status === "new" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"
                    }`}>
                      {l.status === "new" ? "À traiter" : "Traitée"}
                    </span>
                    <span className="text-[11px] text-[#63625B] ml-auto">{timeAgo(l.created_at)}</span>
                  </div>
                  <p className="text-sm text-[#252A30] line-clamp-2 leading-snug">« {l.message} »</p>
                  {l.vehicle_name && <p className="text-[11px] text-[#63625B] mt-1">Véhicule : {l.vehicle_name}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Activité + raccourcis */}
      <div className="grid lg:grid-cols-[1fr_320px] gap-4 mt-5">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 sm:px-6 pt-5 sm:pt-6 pb-3">
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Dernières activités administratives</h2>
            <span className="text-xs text-[#63625B] inline-flex items-center gap-1.5">
              <Icon name="activity" size={14} /> Journal réel
            </span>
          </div>
          {!stats.activity?.length ? (
            <p className="px-5 sm:px-6 pb-6 text-sm text-[#63625B]">
              Aucune activité enregistrée pour le moment. Les créations, modifications, photos et paramètres sont journalisés ici.
            </p>
          ) : (
            <ul className="px-5 sm:px-6 pb-5 space-y-0">
              {stats.activity.map((a: any, i: number) => (
                <li key={a.id} className="relative flex gap-3.5 pb-4 last:pb-1">
                  {i < stats.activity.length - 1 && (
                    <span className="absolute left-[15px] top-8 bottom-0 w-px bg-[#E4DED2]" aria-hidden="true" />
                  )}
                  <span className="relative w-8 h-8 rounded-full bg-[#142D4E]/5 text-[#142D4E] flex items-center justify-center shrink-0">
                    <Icon name={actionIcon(a.action)} size={14} />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="text-sm font-medium text-[#252A30]">
                      {a.action}
                      {a.details?.name && <span className="font-normal text-[#63625B]"> · {a.details.name}</span>}
                      {a.details?.count && <span className="font-normal text-[#63625B]"> ({a.details.count})</span>}
                    </div>
                    <div className="text-[11px] text-[#63625B] mt-0.5">
                      {new Date(a.created_at).toLocaleString("fr-FR")}
                      {a.admin_email ? ` · ${a.admin_email}` : ""}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-heading font-bold text-base text-[#142D4E] mb-3.5">Raccourcis</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { to: "/admin/vehicules/nouveau", label: "Nouveau véhicule", icon: "plus" },
                { to: "/admin/demandes", label: "Demandes clients", icon: "inbox" },
                { to: "/admin/faq", label: "FAQ assistant", icon: "help" },
                { to: "/admin/parametres", label: "Paramètres", icon: "settings" },
              ].map((q) => (
                <Link
                  key={q.to}
                  to={q.to}
                  className="flex flex-col gap-2 rounded-xl border border-[#E4DED2] bg-white p-3 text-xs font-semibold text-[#142D4E] hover:border-[#3478C7] hover:shadow-[0_8px_20px_-16px_rgba(11,26,47,0.5)] transition-all"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#142D4E]/5 flex items-center justify-center">
                    <Icon name={q.icon} size={14} />
                  </span>
                  {q.label}
                </Link>
              ))}
            </div>
          </Card>

          {stats.top?.length > 0 && (
            <Card className="p-5">
              <h2 className="font-heading font-bold text-base text-[#142D4E] mb-3.5">Véhicules les plus vus</h2>
              <ul className="space-y-2.5">
                {stats.top.map((t: any, i: number) => (
                  <li key={t.id} className="flex items-center gap-2.5 text-sm">
                    <span className="w-5 text-xs font-bold text-[#63625B] tabular-nums">{i + 1}</span>
                    <span className="flex-1 truncate text-[#252A30]">{t.brand} {t.model}</span>
                    <span className="text-xs text-[#63625B] whitespace-nowrap inline-flex items-center gap-1">
                      <Icon name="eye" size={12} /> {t.views}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function actionIcon(action: string) {
  if (action.startsWith("Création")) return "plus";
  if (action.startsWith("Suppression")) return "trash";
  if (action.includes("Photo") || action.includes("photo")) return "image";
  if (action.startsWith("Paramètres")) return "settings";
  if (action.startsWith("Modification")) return "car";
  return "activity";
}
