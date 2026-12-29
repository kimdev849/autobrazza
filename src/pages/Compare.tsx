import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import ContactBand from "../components/ContactBand";
import { useVehicles } from "../lib/hooks";
import { useCompare, MAX_COMPARE } from "../lib/compare";
import { formatFCFA, formatKm } from "../lib/format";
import { vehicleEnquiryMessage, whatsappLink } from "../lib/whatsapp";
import { openAssistant } from "../lib/assistant";
import type { ApiVehicle } from "../lib/hooks";

function photoOf(v: ApiVehicle) {
  return v.photos?.[0] || v.images?.[0]?.url || null;
}

export default function Compare() {
  const { data: vehicles, loading } = useVehicles({});
  const { ids, has, toggle, remove, clear, full } = useCompare();

  const selected = ids
    .map((id) => vehicles.find((v) => v.id === id))
    .filter((v): v is ApiVehicle => !!v)
    .slice(0, MAX_COMPARE);

  const others = vehicles.filter((v) => !ids.includes(v.id));

  const cheapest = selected.length > 1 ? Math.min(...selected.map((v) => v.price)) : null;
  const newest = selected.length > 1 ? Math.max(...selected.map((v) => v.year)) : null;

  const askAiCompare = () => {
    if (selected.length === 0) {
      openAssistant("Aidez-moi à comparer des véhicules disponibles.");
      return;
    }
    const names = selected.map((v) => `${v.brand} ${v.model}`).join(", ");
    openAssistant(`Comparez ${names} pour moi : prix, année, kilométrage et caractéristiques.`);
  };

  const rows: { label: string; value: (v: ApiVehicle) => string; best?: "price" | "year" }[] = [
    { label: "Prix", value: (v) => formatFCFA(v.price), best: "price" },
    { label: "Année", value: (v) => String(v.year), best: "year" },
    { label: "Catégorie", value: (v) => v.category },
    { label: "Version", value: (v) => v.version || "Non renseignée" },
    { label: "Kilométrage", value: (v) => (v.mileage != null ? formatKm(v.mileage) : "Non renseigné") },
    { label: "Boîte", value: (v) => v.transmission || "Non renseignée" },
    { label: "Carburant", value: (v) => v.fuel || "Non renseigné" },
    { label: "Motorisation", value: (v) => v.engine || "Non renseignée" },
    { label: "État", value: (v) => v.condition || "Non communiqué" },
    { label: "Localisation", value: (v) => v.location },
    {
      label: "Disponibilité",
      value: (v) => (v.status === "reserved" ? "Réservé" : v.status === "sold" || !v.available ? "Vendu" : "Disponible"),
    },
  ];

  return (
    <div className="bg-[#F4F1EA] min-h-screen">
      <PageHero
        eyebrow="Comparateur"
        title="Comparez avant de choisir."
        description="Ajoutez jusqu'à trois véhicules publiés et comparez prix, année, kilométrage et caractéristiques à partir des données réelles du catalogue."
      >
        <button type="button" onClick={askAiCompare} className="btn btn-light">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12Z" />
            <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          Demander une comparaison à l'IA
        </button>
      </PageHero>

      <section className="container-x relative z-10 -mt-8 md:-mt-10 pb-16 md:pb-20">
        {loading ? (
          <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-8 text-center text-[#63625B] animate-pulse">
            Chargement du catalogue…
          </div>
        ) : vehicles.length === 0 ? (
          <div className="relative overflow-hidden rounded-[2rem] border border-[#DDD6C8] bg-[#FAF8F3]">
            <div className="absolute inset-0 bg-grid-light opacity-70" aria-hidden="true" />
            <div className="relative px-6 py-14 md:py-20 max-w-2xl mx-auto text-center">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-[#0B1A2F] text-white flex items-center justify-center mb-6">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 6h7M3 12h7M3 18h7M17 4v16M14 7l3-3 3 3" />
                </svg>
              </div>
              <h2 className="font-heading font-bold text-2xl md:text-3xl text-[#252A30]">
                Le comparateur s'active avec les premiers véhicules.
              </h2>
              <p className="mt-3 text-[#63625B] leading-relaxed">
                Aucune annonce n'est publiée pour le moment. Dès qu'un véhicule est en ligne, vous pourrez
                le comparer ici avec d'autres. En attendant, l'assistant peut répondre à vos questions.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => openAssistant()} className="btn btn-primary">Parler à l'assistant</button>
                <Link to="/vehicules" className="btn btn-outline">Voir le catalogue</Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Barre d'état */}
            <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] shadow-[0_24px_48px_-28px_rgba(11,26,47,0.4)] p-4 md:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-heading font-bold text-[#252A30]">
                  {selected.length === 0
                    ? "Choisissez vos véhicules à comparer"
                    : `${selected.length} véhicule${selected.length > 1 ? "s" : ""} sélectionné${selected.length > 1 ? "s" : ""} sur ${MAX_COMPARE}`}
                </div>
                <div className="text-sm text-[#63625B] mt-0.5">
                  {selected.length === 0
                    ? "Ajoutez un véhicule depuis la liste ci-dessous ou depuis les fiches du catalogue."
                    : selected.length === 1
                      ? "Ajoutez un deuxième véhicule (ou un troisième) pour lancer la comparaison."
                      : "Les meilleures valeurs sont mises en avant."}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {full && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="add-compare" className="sr-only">Remplacer un véhicule</label>
                    <select
                      id="add-compare"
                      value=""
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        if (!id) return;
                        const oldest = selected[0];
                        remove(oldest.id);
                        // replace the first selected vehicle with the new one
                        window.setTimeout(() => toggle(id), 0);
                      }}
                      className="field w-auto text-sm"
                    >
                      <option value="">Remplacer…</option>
                      {others.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.brand} {v.model}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {selected.length > 0 && (
                  <button type="button" onClick={clear} className="text-sm font-semibold text-[#2A6BB8] hover:underline px-2">
                    Tout retirer
                  </button>
                )}
              </div>
            </div>

            {/* Tableau comparatif */}
            {selected.length > 0 && (
              <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] overflow-hidden shadow-[0_24px_48px_-28px_rgba(11,26,47,0.4)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse min-w-[640px]">
                    <thead>
                      <tr className="align-top bg-[#F4F1EA]">
                        <th scope="col" className="sticky left-0 z-10 bg-[#F4F1EA] text-left px-4 md:px-5 py-5 w-36 md:w-44 border-b border-[#DDD6C8]">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-[#63625B] font-semibold">Comparaison</span>
                          <div className="font-heading font-bold text-[#252A30] mt-1">Véhicules</div>
                        </th>
                        {selected.map((v) => (
                          <th key={v.id} scope="col" className="text-left px-4 md:px-5 py-5 border-b border-l border-[#DDD6C8] min-w-[220px] font-normal">
                            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#E4DED2] mb-3">
                              {photoOf(v) ? (
                                <img src={photoOf(v)!} alt={`${v.brand} ${v.model}`} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-medium uppercase tracking-wider text-[#142D4E]/50">
                                  Photos à venir
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => remove(v.id)}
                                aria-label={`Retirer ${v.brand} ${v.model} du comparateur`}
                                className="absolute top-2 right-2 h-7 w-7 rounded-full bg-[#0B1A2F]/85 text-white text-sm flex items-center justify-center hover:bg-[#0B1A2F] transition-colors"
                              >
                                ×
                              </button>
                            </div>
                            <div className="text-[11px] uppercase tracking-[0.14em] text-[#2A6BB8] font-semibold">
                              {v.category} · {v.year}
                            </div>
                            <Link to={`/vehicules/${v.slug}`} className="block font-heading font-bold text-lg text-[#252A30] leading-tight mt-1 hover:text-[#2A6BB8] transition-colors">
                              {v.brand} {v.model}
                            </Link>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Link to={`/vehicules/${v.slug}`} className="btn btn-primary btn-sm">Voir la fiche</Link>
                              <a
                                href={whatsappLink(vehicleEnquiryMessage(`${v.brand} ${v.model}`, v.reference || String(v.id)))}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-wa btn-sm"
                              >
                                WhatsApp
                              </a>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, ri) => (
                        <tr key={row.label} className={ri % 2 === 1 ? "bg-[#F7F4ED]" : ""}>
                          <th scope="row" className={`sticky left-0 z-10 text-left px-4 md:px-5 py-3.5 font-medium text-[#63625B] ${ri % 2 === 1 ? "bg-[#F7F4ED]" : "bg-[#FAF8F3]"} border-t border-[#E4DED2]`}>
                            {row.label}
                          </th>
                          {selected.map((v) => {
                            const best =
                              row.best === "price" && cheapest != null && v.price === cheapest && selected.filter((s) => s.price === cheapest).length === 1
                                ? "Prix le plus bas"
                                : row.best === "year" && newest != null && v.year === newest && selected.filter((s) => s.year === newest).length === 1
                                  ? "Plus récent"
                                  : null;
                            return (
                              <td key={v.id} className="px-4 md:px-5 py-3.5 border-t border-l border-[#E4DED2] text-[#252A30] align-top">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium">{row.value(v)}</span>
                                  {best && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#E7F3EC] text-[#145C33] border border-[#BFE0CD] rounded-full px-2 py-0.5">
                                      {best}
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Ajouter des véhicules */}
            {others.length > 0 && (
              <div className="pt-2">
                <div className="flex items-end justify-between gap-4 mb-4">
                  <div>
                    <span className="eyebrow">Ajouter au comparatif</span>
                    <h2 className="font-heading font-bold text-xl md:text-2xl text-[#252A30] mt-2">
                      {selected.length === 0 ? "Véhicules disponibles" : "Autres véhicules disponibles"}
                    </h2>
                  </div>
                  <span className="text-xs text-[#63625B] shrink-0">Maximum {MAX_COMPARE}</span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {others.map((v) => (
                    <div key={v.id} className="flex items-center gap-3 bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-3">
                      <div className="w-20 h-16 shrink-0 rounded-lg overflow-hidden bg-[#E4DED2]">
                        {photoOf(v) ? (
                          <img src={photoOf(v)!} alt="" loading="lazy" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] uppercase tracking-[0.14em] text-[#2A6BB8] font-semibold">{v.category} · {v.year}</div>
                        <Link to={`/vehicules/${v.slug}`} className="block font-heading font-bold text-[#252A30] leading-tight truncate hover:text-[#2A6BB8]">
                          {v.brand} {v.model}
                        </Link>
                        <div className="font-heading font-bold text-sm text-[#142D4E] mt-0.5">{formatFCFA(v.price)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(v.id)}
                        disabled={full || has(v.id)}
                        className="shrink-0 btn btn-primary btn-sm disabled:opacity-40 disabled:cursor-not-allowed"
                        title={full ? "Retirez un véhicule pour en ajouter un autre" : "Ajouter au comparateur"}
                      >
                        {has(v.id) ? "Ajouté" : "Comparer"}
                      </button>
                    </div>
                  ))}
                </div>
                {full && <p className="text-xs text-[#63625B] mt-3">La comparaison est complète (3 véhicules). Retirez-en un pour en ajouter un autre.</p>}
              </div>
            )}
          </div>
        )}
      </section>

      <ContactBand
        title="Un doute entre deux véhicules ?"
        description="L'assistant Auto Brazza ou un conseiller peut vous aider à choisir selon votre budget, votre usage et vos préférences."
        message="Bonjour Auto Brazza, j'hésite entre plusieurs véhicules."
      />
    </div>
  );
}
