import { useEffect, useState } from "react";
import { apiGet } from "../lib/api";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    apiGet("/api/stats").then(setStats).catch(() => {});
  }, []);

  const cards = stats
    ? [
        { label: "Véhicules total", value: stats.total },
        { label: "Publiés", value: stats.published },
        { label: "Brouillons", value: stats.drafts },
        { label: "Vendus", value: stats.sold },
        { label: "Vues cumulées", value: stats.views },
        { label: "Demandes IA à traiter", value: stats.leadsNew ?? 0 },
      ]
    : [];

  return (
    <div className="p-8">
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mb-6">Tableau de bord</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-5">
            <div className="text-xs uppercase tracking-wide text-[#252A30]/50">{c.label}</div>
            <div className="font-heading font-bold text-2xl text-[#142D4E] mt-2">{c.value}</div>
          </div>
        ))}
      </div>
      {stats?.top?.length > 0 && (
        <div className="mt-8 bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-heading font-semibold text-lg mb-4">Véhicules les plus vus</h2>
          <ul className="divide-y divide-[#E4DED2]">
            {stats.top.map((t: any) => (
              <li key={t.id} className="py-2 flex justify-between text-sm">
                <span>{t.brand} {t.model}</span>
                <span className="text-[#252A30]/60">{t.views} vues</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}