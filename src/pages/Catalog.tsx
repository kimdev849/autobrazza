import { useState } from "react";
import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import VehicleCard from "../components/VehicleCard";

import ContactBand from "../components/ContactBand";
import { useVehicles } from "../lib/hooks";
import { whatsappLink } from "../lib/whatsapp";
import { openAssistant } from "../lib/assistant";
import { useCompare } from "../lib/compare";

const CATEGORIES = ["all", "SUV", "Berline", "Citadine", "Pick-up", "4x4", "Utilitaire", "Monospace", "Break", "Coupé"];

export default function Catalog() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minYear, setMinYear] = useState("");
  const [sort, setSort] = useState("recent");

  const params: Record<string, string> = {};
  if (query.trim()) params.q = query.trim();
  if (category !== "all") params.category = category;
  if (minPrice) params.minPrice = minPrice;
  if (maxPrice) params.maxPrice = maxPrice;
  if (minYear) params.minYear = minYear;
  if (sort) params.sort = sort;

  const { data: vehicles, loading } = useVehicles(params);
  const { ids: compareIds } = useCompare();
  const hasFilters = !!(query.trim() || category !== "all" || minPrice || maxPrice || minYear);
  const reset = () => {
    setQuery("");
    setCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setMinYear("");
    setSort("recent");
  };

  return (
    <div className="bg-[#F4F1EA] min-h-screen">
      <PageHero
        eyebrow="Catalogue"
        title="Nos véhicules"
        description="Parcourez les modèles disponibles, filtrez selon vos critères et découvrez chaque détail."
      >
        <button type="button" onClick={() => openAssistant()} className="btn btn-light">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12Z" />
            <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          Décrire mon besoin à l'assistant IA
        </button>
      </PageHero>

      <section className="container-x relative z-10 -mt-8 md:-mt-10">
        <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] shadow-[0_24px_48px_-28px_rgba(11,26,47,0.4)] p-4 md:p-5">
          <div className="grid grid-cols-2 lg:grid-cols-[1.5fr_1.1fr_0.8fr_0.8fr_0.8fr_1.1fr] gap-3">
            <div className="col-span-2 lg:col-span-1">
              <label htmlFor="f-q" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Recherche</label>
              <div className="relative">
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#63625B]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
                </svg>
                <input id="f-q" type="text" placeholder="Marque ou modèle" value={query} onChange={(e) => setQuery(e.target.value)} className="field field-icon" />
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="f-cat" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Catégorie</label>
              <select id="f-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c === "all" ? "Toutes" : c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f-min" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Prix min</label>
              <input id="f-min" type="number" placeholder="FCFA" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="f-max" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Prix max</label>
              <input id="f-max" type="number" placeholder="FCFA" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="f-year" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Année min</label>
              <input id="f-year" type="number" placeholder="2020" value={minYear} onChange={(e) => setMinYear(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="f-sort" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-1.5">Trier par</label>
              <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)} className="field">
                <option value="recent">Plus récents</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <p className="text-sm text-[#63625B]">
            {loading ? "Chargement du catalogue…" : (
              <>
                <span className="font-heading font-bold text-[#252A30]">{vehicles.length}</span>{" "}
                {vehicles.length > 1 ? "véhicules disponibles" : "véhicule disponible"}
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {compareIds.length > 0 && (
              <Link to="/comparateur" className="text-sm font-semibold text-[#142D4E] hover:text-[#2A6BB8] inline-flex items-center gap-1.5 transition-colors">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 6h7M3 12h7M3 18h7M17 4v16M14 7l3-3 3 3" />
                </svg>
                Comparateur ({compareIds.length})
              </Link>
            )}
            {hasFilters && (
              <button type="button" onClick={reset} className="text-sm font-semibold text-[#2A6BB8] hover:underline">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#E4DED2]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 rounded bg-[#E4DED2]" />
                  <div className="h-5 w-40 rounded bg-[#E4DED2]" />
                  <div className="h-4 w-28 rounded bg-[#E4DED2]" />
                </div>
              </div>
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="relative overflow-hidden rounded-[2rem] border border-[#DDD6C8] bg-[#FAF8F3]">
            <div className="absolute inset-0 bg-grid-light opacity-70" aria-hidden="true" />
            <div className="relative px-6 py-14 md:py-20 max-w-2xl mx-auto text-center">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-[#142D4E] text-white flex items-center justify-center mb-6">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 14l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 9l2 5v4h-2.5M5.5 18H3v-4" />
                  <circle cx="7.5" cy="17.5" r="1.6" /><circle cx="16.5" cy="17.5" r="1.6" />
                  <path d="M9.2 17.5h5.6M3 14h18" />
                </svg>
              </div>
              <h2 className="font-heading font-bold text-2xl md:text-3xl text-[#252A30]">
                {hasFilters ? "Aucun véhicule ne correspond à votre recherche." : "Votre prochaine voiture commence par une recherche."}
              </h2>
              <p className="mt-3 text-[#63625B] leading-relaxed">
                {hasFilters
                  ? "Essayez des critères plus larges, ou écrivez-nous : nous pouvons rechercher le véhicule que vous souhaitez."
                  : "Aucun véhicule n'est publié pour le moment. Indiquez-nous ce que vous recherchez : nous vous aidons à trouver le bon modèle."}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {hasFilters ? (
                  <button type="button" onClick={reset} className="btn btn-primary">Réinitialiser les filtres</button>
                ) : (
                  <a
                    href={whatsappLink("Bonjour Auto Brazza, prévenez-moi des prochains véhicules disponibles.")}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                  >
                    Être prévenu d'un arrivage
                  </a>
                )}
                <a
                  href={whatsappLink("Bonjour Auto Brazza, je recherche un véhicule.")}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                >
                  Demander un véhicule
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 stagger">
            {vehicles.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        )}
      </section>

      <ContactBand
        title={"Vous cherchez un modèle précis\u00A0?"}
        description="Dites-nous la marque, le budget et la ville. Nous vous répondons directement sur WhatsApp ou par téléphone."
        message="Bonjour Auto Brazza, je recherche un véhicule précis."
      />
    </div>
  );
}
