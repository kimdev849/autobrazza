import { useState, useEffect } from "react";
import { trackEvent } from "../lib/analytics";
import { useParams, Link } from "react-router-dom";
import { useVehicle, useSettings } from "../lib/hooks";
import { formatFCFA, formatKm } from "../lib/format";
import { vehicleEnquiryMessage, whatsappLink } from "../lib/whatsapp";
import ContactBand from "../components/ContactBand";
import { useCompare } from "../lib/compare";
import { openAssistant } from "../lib/assistant";

export default function VehicleDetail() {
  const { slug } = useParams();
  const { data: vehicle, loading } = useVehicle(slug || "");
  const { data: settings } = useSettings();
  const [active, setActive] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(null); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox]);
  const { has, toggle, full } = useCompare();
  const phone = settings.phone || "+242 06 781 14 62";

  if (loading) {
    return (
      <div className="bg-[#F4F1EA] min-h-screen">
        <div className="h-[55vh] min-h-[360px] bg-[#0B1A2F] relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="container-x absolute inset-x-0 bottom-0 pb-12">
            <div className="h-3 w-28 rounded bg-white/10 animate-pulse" />
            <div className="h-10 w-72 max-w-full rounded bg-white/10 mt-4 animate-pulse" />
            <div className="h-4 w-40 rounded bg-white/10 mt-4 animate-pulse" />
          </div>
        </div>
        <div className="container-x py-12 grid lg:grid-cols-[1.4fr_1fr] gap-8">
          <div className="h-72 rounded-2xl bg-[#FAF8F3] border border-[#DDD6C8] animate-pulse" />
          <div className="h-72 rounded-2xl bg-[#FAF8F3] border border-[#DDD6C8] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div>
        <section className="relative overflow-hidden bg-[#0B1A2F] text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
          <div className="container-x relative pt-36 pb-20 md:pt-48 md:pb-28 text-center">
            <span className="eyebrow eyebrow-light">Catalogue</span>
            <h1 className="font-heading font-extrabold tracking-tight text-3xl md:text-5xl text-white mt-4">
              Véhicule introuvable.
            </h1>
            <p className="mt-4 text-white/75 max-w-lg mx-auto">
              Cette annonce n'existe plus ou n'est pas encore publiée. Retrouvez les véhicules disponibles dans le catalogue.
            </p>
            <Link to="/vehicules" className="btn btn-light mt-8">Retour au catalogue</Link>
          </div>
        </section>
      </div>
    );
  }

  const name = `${vehicle.brand} ${vehicle.model}`;
  const inCompare = has(vehicle.id);
  const photos = vehicle.photos?.length ? vehicle.photos : vehicle.images?.map((i) => i.url) || [];
  const current = active && photos.includes(active) ? active : photos[0];
  const statusText = vehicle.status === "reserved" ? "Réservé" : vehicle.status === "sold" || !vehicle.available ? "Vendu" : "Disponible";
  const statusCls =
    statusText === "Disponible"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : statusText === "Réservé"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-gray-100 text-gray-700 border-gray-200";

  const reference = vehicle.reference || String(vehicle.id);
  const facts: [string, string][] = [];
  const push = (label: string, value: string | number | null | undefined) => {
    if (value != null && String(value).trim() !== "") facts.push([label, String(value)]);
  };
  push("Année", vehicle.year);
  push("Référence", reference);
  push("Version", vehicle.version);
  push("Kilométrage", vehicle.mileage != null ? formatKm(vehicle.mileage) : "Non renseigné");
  push("Transmission", vehicle.transmission || "Non renseignée");
  push("Carburant", vehicle.fuel);
  push("Motorisation", vehicle.engine);
  push("Cylindrée", vehicle.displacement_cc ? `${vehicle.displacement_cc} cm³` : null);
  push("Puissance", vehicle.power_hp ? `${vehicle.power_hp} ch` : null);
  push("Nombre de portes", vehicle.doors);
  push("Nombre de places", vehicle.seats);
  push("Traction", vehicle.drivetrain);
  push("Couleur", vehicle.color);
  push("Origine", vehicle.origin);
  push("État général", vehicle.condition);
  push("État du moteur", vehicle.engine_condition);
  push("État de la carrosserie", vehicle.body_condition);
  push("Historique d'entretien", vehicle.maintenance_history);
  push("Documents disponibles", vehicle.documents);
  push("Disponible à partir du", vehicle.available_from);
  push("Localisation", vehicle.location);
  const features = vehicle.features || [];

  return (
    <div className="bg-[#F4F1EA]">
      {/* Scène d'ouverture */}
      <section className="relative overflow-hidden bg-[#0B1A2F] text-white">
        <div className="absolute inset-0" aria-hidden="true">
          {current ? (
            <>
              <button type="button" onClick={() => setLightbox(current)} aria-label="Agrandir la photo" className="absolute inset-0 block w-full h-full cursor-zoom-in">
                <img src={current} alt="" className="w-full h-full object-cover object-center" />
              </button>
              <button
                type="button"
                onClick={() => setLightbox(current)}
                aria-label="Agrandir la photo"
                className="absolute top-4 right-4 z-20 w-11 h-11 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/65 transition-colors backdrop-blur-sm"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
                </svg>
              </button>
            </>
          ) : (
            <div className="absolute inset-0 stage-dark" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A2F] via-[#0B1A2F]/55 to-[#0B1A2F]/35 pointer-events-none" />
          <div className="absolute inset-0 bg-grid-dark opacity-25 pointer-events-none" />
        </div>

        <div className="container-x relative z-10 pt-32 md:pt-44 pb-12 md:pb-16 min-h-[68vh] md:min-h-[74vh] flex flex-col justify-end">
          <Link to="/vehicules" className="inline-flex items-center gap-2 text-sm text-white/75 hover:text-white transition-colors w-fit">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            Retour au catalogue
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${statusCls}`}>{statusText}</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-white/80 bg-white/10 border border-white/15 rounded-full px-3 py-1">
              {vehicle.category} · {vehicle.year}
            </span>
          </div>
          <h1 className="font-heading font-extrabold tracking-tight text-4xl sm:text-5xl md:text-6xl text-white mt-4 max-w-4xl">
            {name}
          </h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <span className="font-heading font-extrabold text-2xl md:text-3xl text-white">{formatFCFA(vehicle.price)}</span>
            <span className="text-white/75 text-sm md:text-base">
              Réf. {reference} · {vehicle.location}
            </span>
            {vehicle.negotiable && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8FBEF0] border border-white/20 bg-white/10 rounded-full px-3 py-1">
                Prix négociable
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="container-x py-10 md:py-14">
        {/* Galerie */}
        {photos.length > 1 && (
          <div className="mb-10">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#63625B] mb-3">Photos du véhicule</div>
            <div className="flex gap-3 overflow-x-auto pb-3">
              {photos.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => { setActive(p); setLightbox(p); }}
                  aria-label="Afficher cette photo"
                  className={`shrink-0 w-28 h-20 md:w-32 md:h-24 rounded-xl overflow-hidden border-2 transition-all ${current === p ? "border-[#3478C7] ring-2 ring-[#3478C7]/20" : "border-transparent opacity-80 hover:opacity-100"}`}
                >
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-[1.45fr_1fr] gap-8 lg:gap-10 items-start">
          <div className="space-y-6">
            <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6 md:p-8">
              <span className="eyebrow">Fiche technique</span>
              <h2 className="font-heading font-bold text-2xl text-[#252A30] mt-3 mb-6">Les caractéristiques</h2>
              <dl className="grid sm:grid-cols-2 gap-3">
                {facts.map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-[#F4F1EA] border border-[#E4DED2] px-4 py-3.5">
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-[#63625B] font-semibold">{k}</dt>
                    <dd className="font-heading font-bold text-[#252A30] mt-1">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6 md:p-8">
              <span className="eyebrow">Description</span>
              <h2 className="font-heading font-bold text-2xl text-[#252A30] mt-3 mb-4">À propos de ce véhicule</h2>
              <p className="text-[#63625B] leading-relaxed whitespace-pre-line text-[15px] md:text-base">
                {vehicle.description || "Aucune description n'a encore été ajoutée pour ce véhicule. Contactez-nous pour obtenir toutes les informations."}
              </p>
              {features.length > 0 && (
                <div className="mt-6 pt-6 border-t border-[#E4DED2]">
                  <h3 className="font-heading font-bold text-lg text-[#252A30] mb-3">Équipements et options</h3>
                  <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                    {features.map((f, i) => (
                      <li key={`${f.label}-${i}`} className="flex items-start gap-2 text-[#63625B] text-sm md:text-[15px]">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#3478C7] shrink-0" aria-hidden="true" />
                        <span>
                          {f.label}
                          {f.kind === "option" && <span className="text-xs text-[#63625B]/70"> · option</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:sticky lg:top-28">
            <div className="relative overflow-hidden bg-[#142D4E] text-white rounded-2xl p-6 md:p-7 border border-[#1C3A63] shadow-[0_28px_56px_-28px_rgba(11,26,47,0.6)]">
              <div className="absolute inset-0 bg-grid-dark opacity-50" aria-hidden="true" />
              <div
                className="absolute inset-0"
                style={{ background: "radial-gradient(ellipse 70% 60% at 100% 0%, rgba(52,120,199,0.4) 0%, transparent 60%)" }}
                aria-hidden="true"
              />
              <div className="relative">
                <span className="eyebrow eyebrow-light">Contact direct</span>
                <h2 className="font-heading font-bold text-2xl text-white mt-3">Intéressé par ce véhicule ?</h2>
                <p className="mt-3 text-white/75 text-[15px] leading-relaxed">
                  Écrivez-nous sur WhatsApp : le message est déjà prérempli avec la référence du véhicule.
                </p>
                <div className="mt-5 rounded-xl bg-white/10 border border-white/15 px-4 py-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#8FBEF0]">Prix affiché</div>
                  <div className="font-heading font-extrabold text-2xl text-white mt-0.5">{formatFCFA(vehicle.price)}</div>
                  {vehicle.negotiable && <div className="text-xs text-[#8FBEF0] mt-1">Prix négociable</div>}
                </div>
                <div className="mt-5 flex flex-col gap-3">
                  <a
                    href={whatsappLink(vehicleEnquiryMessage(name, reference))}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-wa w-full"
                    onClick={() => trackEvent("vehicle_whatsapp_click", { vehicleId: vehicle.id, source: "vehicle_detail" })}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
                    </svg>
                    Contacter sur WhatsApp
                  </a>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn btn-outline-light w-full px-4" onClick={() => trackEvent("vehicle_call_click", { vehicleId: vehicle.id, source: "vehicle_detail" })}>
                      Appeler
                    </a>
                    <button
                      type="button"
                      onClick={() => toggle(vehicle.id)}
                      disabled={!inCompare && full}
                      title={!inCompare && full ? "Le comparateur contient déjà 3 véhicules" : undefined}
                      className="btn btn-outline-light w-full px-4 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {inCompare ? "Retirer du comparatif" : "Comparer"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent("vehicle_assistant_click", { vehicleId: vehicle.id, source: "vehicle_detail" });
                      openAssistant(`Bonjour, je m'intéresse au ${name} (réf. ${reference}). Pouvez-vous me donner des conseils sur ce véhicule ?`);
                    }}
                    className="btn btn-outline-light w-full"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12Z" />
                      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" strokeLinecap="round" />
                    </svg>
                    Demander à l'assistant IA
                  </button>
                </div>
                <p className="mt-4 text-xs text-white/60">
                  Référence à mentionner : {reference}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo agrandie"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
            aria-label="Fermer"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
          <img
            src={lightbox}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-w-[95vw] max-h-[95vh] w-auto h-auto object-contain select-none"
          />
        </div>
      )}

      <ContactBand
        title="Ce véhicule ne correspond pas ?"
        description="Dites-nous ce que vous recherchez : marque, budget, ville. Nous vous aidons à trouver le bon véhicule."
        message="Bonjour Auto Brazza, je recherche un autre véhicule."
      />
    </div>
  );
}
