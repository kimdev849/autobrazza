import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useVehicles, useSettings } from "../lib/hooks";
import VehicleCard from "../components/VehicleCard";
import ContactBand from "../components/ContactBand";
import { whatsappLink } from "../lib/whatsapp";
import { openAssistant } from "../lib/assistant";

const ImmersiveStage = lazy(() => import("../three/ImmersiveStage"));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Fade in at a, fade out at b. */
const win = (p: number, a: number, b: number, fade = 0.07) =>
  clamp01((p - a) / fade) * clamp01((b - p) / fade);

const CHAPTERS = ["Entrée", "Le véhicule", "Le showroom"];

export default function Home() {
  const { data: vehicles } = useVehicles({});
  const { data: settings } = useSettings();
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const heroTitle = settings.hero_title || "La route vers votre prochaine voiture.";
  const recent = vehicles.slice(0, 3);

  const journeyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const [p, setP] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = journeyRef.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const v = clamp01(total > 0 ? -el.getBoundingClientRect().top / total : 0);
      progressRef.current = v;
      setP(v);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const o1 = win(p, -0.1, 0.2, 0.06);
  const o2 = win(p, 0.26, 0.62);
  const o3 = win(p, 0.68, 1.1);
  const stageOpacity = clamp01(1 - win(p, 0.9, 1.05, 0.12) * 0.0);

  return (
    <div className="bg-[#F4F1EA]">
      {/* ============ PARCOURS IMMERSIF : caméra pilotée par le défilement ============ */}
      <section
        ref={journeyRef}
        aria-label="Parcours showroom Auto Brazza"
        className="relative h-[400vh] md:h-[440vh] bg-[#0B1A2F] text-white"
      >
        <div className="sticky top-0 h-[100svh] overflow-hidden" style={{ background: "#0B1A2F" }}>
          {/* Environnement */}
          <div className="absolute inset-0 stage-dark" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid-dark opacity-35" aria-hidden="true" />
          <div
            className="absolute inset-0"
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(ellipse 55% 55% at 50% 58%, rgba(52,120,199,0.28) 0%, transparent 65%), radial-gradient(ellipse 40% 50% at 85% 10%, rgba(244,241,234,0.08) 0%, transparent 70%)",
            }}
          />

          {/* Scène 3D persistante */}
          <div className="absolute inset-0" style={{ opacity: stageOpacity }}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-white/60 text-sm">
                  Préparation du showroom…
                </div>
              }
            >
              <ImmersiveStage progress={progressRef} />
            </Suspense>
          </div>

          {/* Lisibilité */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#0B1A2F] via-[#0B1A2F]/55 to-transparent" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#0B1A2F] via-[#0B1A2F]/65 to-transparent" aria-hidden="true" />
          <div
            className="pointer-events-none absolute inset-y-0 left-0 hidden lg:block lg:w-[64%] bg-gradient-to-r from-[#0B1A2F] via-[#0B1A2F]/75 to-transparent"
            style={{ opacity: o1 }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-[#0B1A2F]/50"
            style={{ opacity: Math.min(1, o3 * 1.25) }}
            aria-hidden="true"
          />

          {/* Chapitre 1 — Entrée */}
          <div
            className="absolute inset-0 flex items-start lg:items-center"
            style={{
              opacity: o1,
              transform: `translateY(${(1 - o1) * -18}px)`,
              pointerEvents: o1 > 0.55 ? "auto" : "none",
            }}
          >
            <div className="container-x w-full pt-28 lg:pt-0">
              <div className="max-w-3xl">
                <span className="eyebrow eyebrow-light">Auto Brazza — {location}</span>
                <h1 className="font-heading font-extrabold tracking-[-0.035em] text-[2.55rem] leading-[1.02] sm:text-6xl lg:text-7xl xl:text-[5.3rem] text-white mt-5 text-balance">
                  {heroTitle}
                </h1>
                <p className="mt-4 md:mt-6 text-[15px] md:text-xl text-white/80 max-w-xl leading-relaxed">
                  Un showroom digital immersif. Faites défiler : la caméra fait le tour du véhicule,
                  puis le catalogue s'ouvre sur des annonces réelles.
                </p>
                <div className="mt-6 md:mt-8 flex flex-wrap gap-3">
                  <Link to="/vehicules" className="btn btn-light">Explorer le catalogue</Link>
                  <Link to="/showroom" className="btn btn-outline-light">Showroom 3D</Link>
                </div>
              </div>
            </div>
          </div>

          {/* Chapitre 2 — Le véhicule */}
          <div
            className="absolute inset-x-0 bottom-0 pb-14 md:pb-20"
            style={{
              opacity: o2,
              transform: `translateY(${(1 - o2) * 24}px)`,
              pointerEvents: o2 > 0.55 ? "auto" : "none",
            }}
          >
            <div className="container-x">
              <div className="max-w-4xl rounded-[1.75rem] border border-white/12 bg-[#0B1A2F]/55 backdrop-blur-md p-5 md:p-9 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
                <span className="eyebrow eyebrow-light">01 — Le véhicule</span>
                <div className="mt-3 md:mt-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 lg:gap-8">
                  <h2 className="font-heading font-extrabold tracking-[-0.03em] text-2xl sm:text-4xl md:text-5xl text-white leading-[1.05] max-w-xl">
                    Chaque angle révèle un caractère.
                  </h2>
                  <p className="text-white/75 text-sm md:text-base leading-relaxed max-w-sm">
                    La caméra tourne autour du véhicule pendant que vous parcourez la page.
                    Une façon de découvrir les volumes avant de passer aux photos réelles.
                  </p>
                </div>
                <ul className="mt-5 md:mt-7 grid grid-cols-3 gap-2 md:gap-4">
                  {[
                    ["Photos réelles", "Chaque véhicule publié"],
                    ["Données vérifiées", "Sans information inventée"],
                    ["Contact direct", "WhatsApp et téléphone"],
                  ].map(([t, d]) => (
                    <li key={t} className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3 md:px-4 md:py-4">
                      <div className="font-heading font-bold text-white text-sm md:text-base">{t}</div>
                      <div className="text-white/65 text-xs md:text-sm mt-1 leading-snug">{d}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Chapitre 3 — Le showroom */}
          <div
            className="absolute inset-0 flex items-center justify-center px-5"
            style={{
              opacity: o3,
              transform: `translateY(${(1 - o3) * 24}px)`,
              pointerEvents: o3 > 0.55 ? "auto" : "none",
            }}
          >
            <div className="text-center max-w-3xl pt-8">
              <span className="eyebrow eyebrow-light">02 — Le showroom</span>
              <h2 className="font-heading font-extrabold tracking-[-0.035em] text-4xl sm:text-6xl xl:text-7xl text-white mt-5 leading-[1.02] text-balance">
                Entrez dans le showroom.
              </h2>
              <p className="mt-5 text-white/80 text-base md:text-xl leading-relaxed max-w-xl mx-auto">
                Le catalogue réunit les véhicules réellement disponibles, avec leurs photos et leurs
                caractéristiques. Un conseiller vous répond directement.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/vehicules" className="btn btn-light">Ouvrir le catalogue</Link>
                <a
                  href={whatsappLink("Bonjour Auto Brazza, je souhaite des informations.")}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline-light"
                >
                  Nous écrire
                </a>
              </div>
              <p className="mt-7 text-xs md:text-sm text-white/55 max-w-lg mx-auto">
                Scène 3D : SUV compact de démonstration (modèle générique). Les véhicules mis en vente
                sont présentés avec leurs photos réelles.
              </p>
            </div>
          </div>

          {/* Repères de progression */}
          <div className="absolute right-6 xl:right-10 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-4 items-end" aria-hidden="true">
            {CHAPTERS.map((label, i) => {
              const active = (i === 0 && p < 0.26) || (i === 1 && p >= 0.26 && p < 0.68) || (i === 2 && p >= 0.68);
              return (
                <div key={label} className="flex items-center gap-3">
                  <span className={`text-[10px] uppercase tracking-[0.2em] font-semibold transition-colors duration-300 ${active ? "text-white" : "text-white/35"}`}>
                    {label}
                  </span>
                  <span className={`h-1.5 rounded-full transition-all duration-300 ${active ? "w-8 bg-[#8FBEF0]" : "w-3 bg-white/25"}`} />
                </div>
              );
            })}
          </div>

          {/* Indicateur de défilement */}
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-2 text-white/65"
            style={{ opacity: o1 }}
            aria-hidden="true"
          >
            <span className="text-[10px] uppercase tracking-[0.24em]">Faites défiler</span>
            <span className="scroll-line block w-px h-10 bg-gradient-to-b from-white/70 to-transparent" />
          </div>

          {/* Barre de progression */}
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10" aria-hidden="true">
            <div className="h-full bg-gradient-to-r from-[#3478C7] to-[#8FBEF0]" style={{ width: `${p * 100}%` }} />
          </div>
        </div>
      </section>

      {/* ============ CATALOGUE ============ */}
      <section className="bg-[#F4F1EA] py-20 md:py-28">
        <div className="container-x">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <span className="eyebrow">Le catalogue</span>
              <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-[#252A30] mt-4 max-w-2xl text-balance">
                Le showroom, en toute clarté.
              </h2>
              <p className="mt-4 text-[#63625B] max-w-xl text-lg leading-relaxed">
                Des véhicules d'occasion à Brazzaville et à Pointe-Noire, présentés avec des photos réelles
                et des informations vérifiées.
              </p>
            </div>
            <Link to="/vehicules" className="btn btn-primary shrink-0">
              Entrer dans le catalogue
            </Link>
          </div>

          {recent.length > 0 ? (
            <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 stagger">
              {recent.map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          ) : (
            <div className="mt-12 grid lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-10 items-stretch">
              <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1A2F] text-white p-7 md:p-12 flex flex-col justify-between min-h-[420px] shadow-[0_36px_70px_-34px_rgba(11,26,47,0.75)]">
                <div className="absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
                <div
                  className="absolute inset-0"
                  aria-hidden="true"
                  style={{ background: "radial-gradient(ellipse 60% 70% at 100% 0%, rgba(52,120,199,0.4) 0%, transparent 62%)" }}
                />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#A8C8EC] bg-white/[0.06] border border-white/15 rounded-full px-3 py-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3478C7]" /> Catalogue en préparation
                  </span>
                  <h3 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-white mt-6 leading-[1.05] text-balance">
                    Les premiers véhicules arrivent bientôt.
                  </h3>
                  <p className="mt-5 text-white/75 leading-relaxed max-w-md text-base md:text-lg">
                    Aucune annonce fictive : chaque véhicule sera publié ici avec ses photos réelles,
                    ses caractéristiques et son prix. En attendant, écrivez-nous pour être prévenu
                    des prochains arrivages.
                  </p>
                </div>
                <div className="relative mt-9 flex flex-wrap gap-3">
                  <a
                    href={whatsappLink("Bonjour Auto Brazza, prévenez-moi des prochains véhicules disponibles.")}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-wa"
                  >
                    Être prévenu d'un arrivage
                  </a>
                  <Link to="/contact" className="btn btn-outline-light">Nous écrire</Link>
                </div>
              </div>

              <figure className="relative rounded-[2rem] overflow-hidden border border-[#DDD6C8] bg-[#FAF8F3] min-h-[320px] lg:min-h-0">
                <img
                  src="/images/hero-rav4.jpg"
                  alt="Toyota RAV4 présenté dans le showroom Auto Brazza"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-[55%_center] transition-transform duration-[1200ms] hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#1B2026] via-[#1B2026]/75 to-transparent" aria-hidden="true" />
                <figcaption className="absolute inset-x-0 bottom-0 p-6 md:p-8 text-white">
                  <div className="text-[11px] uppercase tracking-[0.2em] text-white/70">Visuel d'ambiance — Toyota RAV4</div>
                  <div className="font-heading font-bold text-xl md:text-2xl mt-1.5">L'esprit du showroom.</div>
                  <p className="text-sm text-white/75 mt-1.5 max-w-sm">
                    Les annonces publiées montreront uniquement les véhicules réellement disponibles.
                  </p>
                </figcaption>
              </figure>
            </div>
          )}

          <div className="mt-12 grid sm:grid-cols-3 gap-6 md:gap-8 border-t border-[#DDD6C8] pt-8">
            {[
              ["01", "Chaque véhicule photographié", "Plusieurs photos réelles par annonce, sous différents angles."],
              ["02", "Des données vérifiées", "Année, kilométrage, motorisation : les vraies caractéristiques."],
              ["03", "Un contact direct", "WhatsApp prérempli avec la référence du véhicule."],
            ].map(([n, t, d]) => (
              <div key={n}>
                <span className="font-heading font-extrabold text-xs text-[#2A6BB8] tracking-[0.18em]">{n}</span>
                <h3 className="font-heading font-bold text-lg text-[#252A30] mt-2">{t}</h3>
                <p className="text-[#63625B] text-[15px] leading-relaxed mt-1.5">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ ASSISTANT IA ============ */}
      <section className="relative overflow-hidden bg-[#FAF8F3] border-y border-[#DDD6C8] py-20 md:py-28">
        <div className="absolute inset-0 bg-grid-light opacity-60" aria-hidden="true" />
        <div className="container-x relative grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div>
            <span className="eyebrow">Fonctionnalité phare — Assistant IA</span>
            <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-[#252A30] mt-4 text-balance">
              Trouvez votre voiture avec l'IA.
            </h2>
            <p className="mt-3 font-heading font-semibold text-lg md:text-xl text-[#2A6BB8]">
              Votre budget. Vos besoins. La bonne voiture.
            </p>
            <p className="mt-5 text-[#63625B] leading-relaxed text-lg max-w-xl">
              Auto Brazza AI interroge le catalogue réel : prix, disponibilité et caractéristiques
              viennent de la base de données. Aucun véhicule n'est inventé.
            </p>
            <ul className="mt-7 grid sm:grid-cols-2 gap-2.5">
              {[
                "Recherche par budget",
                "Recherche par besoin",
                "Comparaison de véhicules",
                "Conseils d'achat",
                "Contact WhatsApp prérempli",
                "Réponses en français",
              ].map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-[#252A30]">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#142D4E] text-white">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => openAssistant()} className="btn btn-primary">
                Démarrer avec l'assistant
              </button>
              <button
                type="button"
                onClick={() => openAssistant("J'ai un budget de 5 millions FCFA")}
                className="btn btn-outline"
              >
                Tester avec un budget
              </button>
            </div>
            <p className="mt-4 text-xs text-[#63625B]">
              Gratuit · Réponses fondées uniquement sur les véhicules publiés dans le catalogue.
            </p>
          </div>

          {/* Aperçu de la conversation */}
          <div className="relative">
            <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1A2F] text-white border border-[#1C3A63] p-5 md:p-7 shadow-[0_36px_70px_-34px_rgba(11,26,47,0.75)]">
              <div className="absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
              <div
                className="absolute inset-0"
                aria-hidden="true"
                style={{ background: "radial-gradient(ellipse 65% 75% at 100% 0%, rgba(52,120,199,0.42) 0%, transparent 62%)" }}
              />
              <div className="relative">
                <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 border border-white/15 font-heading font-extrabold text-xs">AB</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-heading font-bold text-sm">
                      Auto Brazza AI
                      <span className="text-[9px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[#3478C7]">IA</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-white/65 mt-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" /> En ligne
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm text-white/90 leading-relaxed">
                    Bonjour 👋 Quel budget avez-vous prévu pour votre voiture ?
                  </div>
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-[#F4F1EA] text-[#252A30] px-4 py-2.5 text-sm leading-relaxed">
                    J'ai un budget de 5 millions FCFA.
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm text-white/90 leading-relaxed">
                    Très bien ! Vous cherchez plutôt un SUV, une berline ou une voiture économique ?
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-[#8FBEF0]/25 bg-[#142D4E]/70 px-5 py-4">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#A8C8EC]">Exemple de budget de recherche</div>
                  <div className="font-heading font-extrabold tracking-[-0.02em] text-3xl md:text-4xl text-white mt-1.5">
                    5 000 000 <span className="text-lg md:text-xl text-white/70">FCFA</span>
                  </div>
                </div>

                <p className="mt-4 text-[11px] text-white/55 leading-relaxed">
                  Aperçu de l'assistant. Dans le site, les réponses et les véhicules proviennent du
                  catalogue publié dans l'administration.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ CONTACT ============ */}
      <ContactBand />

      <section className="bg-[#FAF8F3] border-t border-[#E4DED2] py-12">
        <div className="container-x flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#2A6BB8] font-semibold">Nous trouver</div>
            <div className="font-heading font-bold text-xl md:text-2xl text-[#252A30] mt-1.5">{location}</div>
            <p className="text-[#63625B] mt-1 text-sm">République du Congo — rendez-vous sur demande via WhatsApp.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn btn-outline">Nous contacter</Link>
            <Link to="/showroom" className="btn btn-primary">Showroom 3D</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
