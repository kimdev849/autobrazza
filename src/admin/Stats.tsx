import { useEffect, useState } from "react";
import { apiGet } from "../lib/api";
import { Icon, PageHeader, Card, EmptyState } from "./ui";

type Summary = {
  period: { from: string; to: string; granularity: string };
  current: {
    totals: { visitors: number; visits: number; pageViews: number; conversionRate: number | null; contactRate: number | null };
    series: { date: string; visitors: number; visits: number; pageViews: number }[];
    referrers: { source: string; count: number }[];
    devices: { device: string; count: number }[];
    countries: { country: string; count: number }[];
    cities: { city: string; country: string | null; count: number }[];
    topVehicles: { id: number; name: string; views: number; whatsappClicks: number; callClicks: number }[];
    commercial: { inquiries: number; whatsappClicks: number; phoneClicks: number; forms: number };
  };
  previous?: {
    totals: { visitors: number; visits: number; pageViews: number };
    commercial: { inquiries: number; whatsappClicks: number; phoneClicks: number; forms: number };
  };
  cloudflareConfigured: boolean;
  note: string;
};

const PERIODS: { key: string; label: string; days: number; granularity: string }[] = [
  { key: "7d", label: "7 jours", days: 7, granularity: "day" },
  { key: "30d", label: "30 jours", days: 30, granularity: "day" },
  { key: "90d", label: "90 jours", days: 90, granularity: "day" },
  { key: "12m", label: "12 mois", days: 365, granularity: "month" },
];

function fmt(n: number | null | undefined) {
  if (n == null) return "—";
  return new Intl.NumberFormat("fr-FR").format(n);
}

function pct(n: number | null) {
  if (n == null) return "—";
  return n.toFixed(1) + " %";
}

function delta(cur: number, prev?: number) {
  if (prev == null || prev === 0) return null;
  const d = ((cur - prev) / prev) * 100;
  return d;
}

export default function Stats() {
  const [period, setPeriod] = useState("30d");
  const [compare, setCompare] = useState(true);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const p = PERIODS.find((x) => x.key === period)!;
    const to = new Date();
    const from = new Date(to.getTime() - p.days * 24 * 3600 * 1000);
    const qs = new URLSearchParams({
      from: from.toISOString(),
      to: to.toISOString(),
      granularity: p.granularity,
      compare: compare ? "1" : "0",
    }).toString();
    apiGet<Summary>(`/api/analytics/summary?${qs}`)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || "Chargement impossible");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period, compare]);

  if (loading && !data) {
    return (
      <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
        <PageHeader eyebrow="Administration" title="Statistiques" description="Chargement des analyses…" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/70 border border-[#E4DED2] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
        <PageHeader eyebrow="Administration" title="Statistiques" description={error} />
        <Card>
          <EmptyState icon="chart" title="Impossible de charger les statistiques" description={error} />
        </Card>
      </div>
    );
  }

  const d = data!;
  const c = d.current;
  const prev = d.previous;
  const maxSeries = Math.max(1, ...c.series.map((s) => s.visitors));
  const maxRef = Math.max(1, ...c.referrers.map((r) => r.count));
  const maxDev = Math.max(1, ...c.devices.map((x) => x.count));

  const kpis = [
    { label: "Visiteurs", value: c.totals.visitors, prev: prev?.totals.visitors, icon: "globe" },
    { label: "Visites", value: c.totals.visits, prev: prev?.totals.visits, icon: "activity" },
    { label: "Pages vues", value: c.totals.pageViews, prev: prev?.totals.pageViews, icon: "eye" },
    { label: "Demandes", value: c.commercial.inquiries, prev: prev?.commercial.inquiries, icon: "inbox" },
    { label: "Clics WhatsApp", value: c.commercial.whatsappClicks, prev: prev?.commercial.whatsappClicks, icon: "phone" },
    { label: "Clics téléphone", value: c.commercial.phoneClicks, prev: prev?.commercial.phoneClicks, icon: "phone" },
    { label: "Formulaires envoyés", value: c.commercial.forms, prev: prev?.commercial.forms, icon: "mail" },
    { label: "Taux de conversion", value: c.totals.conversionRate, prev: null, icon: "chart", isPct: true },
  ];

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Analyses"
        title="Statistiques"
        description="Fréquentation, comportement des visiteurs et contacts générés. Données réellement mesurées par Auto Brazza."
        actions={
          <>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="field w-auto"
            >
              {PERIODS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-[#63625B]">
              <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
              Comparer
            </label>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((k) => {
          const dlt = k.prev != null ? delta(k.value as number, k.prev) : null;
          return (
            <Card key={k.label} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#63625B] leading-tight">{k.label}</span>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#142D4E]/5 text-[#142D4E]">
                  <Icon name={k.icon} size={16} />
                </span>
              </div>
              <div className="font-heading font-extrabold text-2xl md:text-[1.7rem] text-[#142D4E] mt-2.5 tabular-nums">
                {k.isPct ? pct(k.value as number | null) : fmt(k.value as number)}
              </div>
              {dlt != null && (
                <div className={`text-xs mt-1 font-medium ${dlt >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {dlt >= 0 ? "+" : ""}
                  {dlt.toFixed(1)} % vs période précédente
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Évolution */}
      <Card className="p-5 sm:p-6 mt-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-heading font-bold text-base text-[#142D4E]">Évolution du trafic</h2>
          <span className="text-xs text-[#63625B]">Visiteurs par {d.period.granularity === "month" ? "mois" : "jour"}</span>
        </div>
        {c.series.length === 0 ? (
          <EmptyState icon="chart" title="Aucune donnée" description="Les visites apparaîtront dès les premiers visiteurs." />
        ) : (
          <div className="flex items-end gap-1.5 h-44">
            {c.series.map((s) => (
              <div key={s.date} className="flex-1 flex flex-col items-center gap-1 min-w-0" title={`${s.date} : ${s.visitors} visiteurs, ${s.pageViews} pages`}>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-[#142D4E] to-[#3478C7]"
                  style={{ height: `${Math.max(4, (s.visitors / maxSeries) * 100)}%` }}
                />
                <span className="text-[9px] text-[#63625B] truncate w-full text-center">{s.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4 mt-5">
        {/* Origines */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading font-bold text-base text-[#142D4E] mb-4">Origine des visiteurs</h2>
          {c.referrers.length === 0 ? (
            <p className="text-sm text-[#63625B]">Aucune donnée.</p>
          ) : (
            <div className="space-y-3">
              {c.referrers.map((r) => (
                <div key={r.source}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#252A30] capitalize">{r.source}</span>
                    <span className="font-semibold text-[#142D4E] tabular-nums">{r.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDE8DD] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#142D4E] to-[#3478C7]" style={{ width: `${Math.max(6, (r.count / maxRef) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Appareils */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading font-bold text-base text-[#142D4E] mb-4">Répartition par appareil</h2>
          {c.devices.length === 0 ? (
            <p className="text-sm text-[#63625B]">Aucune donnée.</p>
          ) : (
            <div className="space-y-3">
              {c.devices.map((x) => (
                <div key={x.device}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#252A30] capitalize">{x.device}</span>
                    <span className="font-semibold text-[#142D4E] tabular-nums">{x.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDE8DD] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#142D4E] to-[#3478C7]" style={{ width: `${Math.max(6, (x.count / maxDev) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-5">
        {/* Pays */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading font-bold text-base text-[#142D4E] mb-4">Pays</h2>
          {c.countries.length === 0 ? (
            <p className="text-sm text-[#63625B]">Indisponible ou aucune donnée (nécessite un déploiement derrière Cloudflare pour les en-têtes pays).</p>
          ) : (
            <ul className="space-y-2">
              {c.countries.map((x) => (
                <li key={x.country} className="flex items-center justify-between text-sm">
                  <span className="text-[#252A30]">{x.country}</span>
                  <span className="font-semibold text-[#142D4E] tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Villes */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading font-bold text-base text-[#142D4E] mb-4">Villes</h2>
          {c.cities.length === 0 ? (
            <p className="text-sm text-[#63625B]">Indisponible ou aucune donnée.</p>
          ) : (
            <ul className="space-y-2">
              {c.cities.map((x, i) => (
                <li key={`${x.city}-${i}`} className="flex items-center justify-between text-sm">
                  <span className="text-[#252A30]">
                    {x.city} {x.country ? <span className="text-[#63625B]">({x.country})</span> : null}
                  </span>
                  <span className="font-semibold text-[#142D4E] tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Top véhicules */}
      <Card className="overflow-hidden mt-5">
        <div className="flex items-center justify-between gap-2 px-5 sm:px-6 pt-5 sm:pt-6 pb-3">
          <h2 className="font-heading font-bold text-base text-[#142D4E]">Véhicules les plus consultés</h2>
          <span className="text-xs text-[#63625B]">Consultations cumulées + contacts sur la période</span>
        </div>
        {c.topVehicles.length === 0 ? (
          <EmptyState icon="car" title="Aucun véhicule" description="Les statistiques par véhicule apparaîtront ici." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[0.12em] text-[#63625B] border-b border-[#EEE9DF]">
                  <th className="px-5 sm:px-6 py-3 font-semibold">Véhicule</th>
                  <th className="px-3 py-3 font-semibold text-right">Consultations</th>
                  <th className="px-3 py-3 font-semibold text-right">Clics WhatsApp</th>
                  <th className="px-3 py-3 font-semibold text-right">Clics appel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE9DF]">
                {c.topVehicles.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 sm:px-6 py-3 font-medium text-[#252A30]">{t.name}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmt(t.views)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmt(t.whatsappClicks)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmt(t.callClicks)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Cloudflare note */}
      <Card className="p-5 sm:p-6 mt-5">
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 rounded-xl bg-[#142D4E]/5 text-[#142D4E] flex items-center justify-center shrink-0">
            <Icon name="globe" size={16} />
          </span>
          <div>
            <h2 className="font-heading font-bold text-base text-[#142D4E]">Cloudflare Web Analytics</h2>
            <p className="text-sm text-[#63625B] mt-1 leading-relaxed">
              {d.cloudflareConfigured
                ? "Cloudflare Web Analytics est configuré côté compte. La balise est intégrée au frontend pour les pages publiques (suivi SPA activé)."
                : "Cloudflare Web Analytics n'est pas encore configuré (jeton manquant). Renseignez VITE_CF_WEB_ANALYTICS_TOKEN côté frontend pour activer la balise."}
            </p>
            <p className="text-xs text-[#63625B] mt-2">{d.note}</p>
            <p className="text-xs text-[#63625B] mt-1">
              Un clic WhatsApp ou un clic sur un numéro ne correspond pas à une conversation réellement envoyée ni à un client acquis. Les taux de conversion sont calculés uniquement lorsque les données le permettent.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}