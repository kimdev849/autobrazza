import { Link } from "react-router-dom";
import { useVehicles, useSettings, type ApiVehicle } from "../lib/hooks";
import VehicleCard from "../components/VehicleCard";
import ContactBand from "../components/ContactBand";
import { Reveal, ParallaxImage } from "../components/Motion";
import { formatFCFA } from "../lib/format";
import { whatsappLink } from "../lib/whatsapp";
import { openAssistant } from "../lib/assistant";

function photoOf(v: ApiVehicle) {
  return v.photos?.[0] || v.images?.[0]?.url || null;
}

function FeaturedMain({ vehicle }: { vehicle: ApiVehicle }) {
  const name = `${vehicle.brand} ${vehicle.model}`;
  const photo = photoOf(vehicle);
  return (
    <Link
      to={`/vehicules/${vehicle.slug}`}
      className="group relative block overflow-hidden rounded-[1.75rem] bg-[#0B1A2F] min-h-[420px] sm:min-h-[480px] lg:min-h-[560px]"
    >
      {photo ? (
        <ParallaxImage
          src={photo}
          alt={name}
          className="absolute inset-0 h-full w-full"
          imgClassName="transition-transform duration-[1200ms] group-hover:scale-[1.05]"
          strength={5}
        />
      ) : (
        <div className="absolute inset-0 stage-dark" aria-hidden="true" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A2F] via-[#0B1A2F]/35 to-transparent" aria-hidden="true" />
      <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-end p-6 md:p-9 text-white">
        <span className="text-[10px] uppercase tracking-[0.2em] text-[#A8C8EC]">
          En vedette · {vehicle.category} · {vehicle.year}
        </span>
        <h3 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl mt-3 leading-[1.02] text-balance">
          {name}
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
          <span>{vehicle.location}</span>
          {vehicle.transmission && <span>· {vehicle.transmission}</span>}
        </div>
        <div className="mt-5 flex items-center justify-between gap-4">
          <span className="font-heading font-extrabold text-2xl md:text-3xl">{formatFCFA(vehicle.price)}</span>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 group-hover:text-[#A8C8EC] transition-colors">
            Voir la fiche
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}

function FeaturedSide({ vehicle }: { vehicle: ApiVehicle }) {
  const name = `${vehicle.brand} ${vehicle.model}`;
  const photo = photoOf(vehicle);
  return (
    <Link
      to={`/vehicules/${vehicle.slug}`}
      className="group grid grid-cols-[112px_1fr] sm:grid-cols-[150px_1fr] overflow-hidden rounded-2xl border border-[#DDD6C8] bg-[#FAF8F3] hover:shadow-[0_22px_44px_-26px_rgba(11,26,47,0.4)] transition-all"
    >
      <div className="relative bg-[#E4DED2] overflow-hidden min-h-[132px]">
        {photo ? (
          <img
            src={photo}
            alt={name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 stage-dark" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex flex-col justify-center p-4 md:p-5">
        <span className="text-[10px] uppercase tracking-[0.16em] text-[#2A6BB8] font-semibold">
          {vehicle.category} · {vehicle.year}
        </span>
        <h3 className="font-heading font-bold text-lg text-[#252A30] mt-1.5 leading-tight group-hover:text-[#2A6BB8] transition-colors">
          {name}
        </h3>
        <div className="mt-1 text-sm text-[#63625B] truncate">{vehicle.location}</div>
        <div className="mt-3 font-heading font-extrabold text-[#142D4E]">{formatFCFA(vehicle.price)}</div>
      </div>
    </Link>
  );
}

export default function Home() {
  const { data: vehicles } = useVehicles({});
  const { data: settings } = useSettings();
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const heroTitle = settings.hero_title || "La voiture qu'il vous faut est peut-être chez nous.";
  const featured = vehicles.slice(0, 3);

  return (
    <div className="bg-[#F4F1EA]">
      {/* ============ OUVERTURE PHOTOGRAPHIQUE ============ */}
      <section className="relative min-h-[100svh] overflow-hidden bg-[#0B1A2F] text-white" aria-label="Auto Brazza">
        <div className="absolute inset-0">
          <img
            src="/images/hero-porsche.jpg"
            alt=""
            fetchPriority="high"
            className="hero-ken h-full w-full object-cover object-[64%_52%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A2F] via-[#0B1A2F]/50 to-[#0B1A2F]/20" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1A2F]/90 via-[#0B1A2F]/35 to-transparent" aria-hidden="true" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0B1A2F]/75 via-[#0B1A2F]/25 to-transparent" aria-hidden="true" />
        </div>

        <div className="relative z-10 container-x flex min-h-[100svh] flex-col justify-end md:justify-center pt-24 pb-20 md:pb-24">
          <div className="max-w-3xl">
            <span className="eyebrow eyebrow-light">Auto Brazza · {location}</span>
            <h1 className="font-heading font-extrabold tracking-[-0.035em] text-[2.55rem] leading-[1.02] sm:text-6xl lg:text-7xl xl:text-[5.2rem] text-white mt-5 text-balance">
              {heroTitle}
            </h1>
            <p className="mt-5 md:mt-6 text-[15px] md:text-xl text-white/80 max-w-xl leading-relaxed">
              Berline, SUV ou 4x4 : parcourez notre sélection de véhicules d'occasion et trouvez le
              modèle adapté à vos besoins et à votre budget.
            </p>
            <div className="mt-7 md:mt-9 flex flex-wrap gap-3">
              <Link to="/vehicules" className="btn btn-light">
                Voir nos véhicules
              </Link>
              <button type="button" onClick={() => openAssistant("Aidez-moi à trouver une voiture.")} className="btn btn-outline-light">
                Trouver ma voiture
              </button>
            </div>
          </div>

          <div className="absolute left-1/2 -translate-x-1/2 bottom-6 hidden md:flex flex-col items-center gap-2 text-white/60" aria-hidden="true">
            <span className="text-[10px] uppercase tracking-[0.24em]">Faites défiler</span>
            <span className="scroll-line block w-px h-9 bg-gradient-to-b from-white/70 to-transparent" />
          </div>
        </div>
      </section>

      {/* ============ MANIFESTE ============ */}
      <section className="bg-[#F4F1EA] py-16 md:py-28">
        <div className="container-x grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-20 items-start">
          <Reveal>
            <span className="eyebrow">Bienvenue chez Auto Brazza</span>
            <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl sm:text-4xl md:text-5xl text-[#252A30] mt-4 leading-[1.04] text-balance">
              Bien choisir commence par avoir le bon choix.
            </h2>
          </Reveal>
          <Reveal delay={140}>
            <p className="text-[#63625B] text-lg leading-relaxed max-w-lg">
              Chaque conducteur a ses habitudes, ses besoins et son budget. C'est pourquoi nous vous
              proposons différents modèles pour vous aider à trouver celui qui vous convient.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ EN VEDETTE / PREMIER ARRIVAGE ============ */}
      <section className="relative bg-[#EDE8DD] border-y border-[#DDD6C8] py-16 md:py-24 overflow-hidden">
        <div className="container-x">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
            <Reveal>
              <span className="eyebrow">Nos véhicules</span>
              <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-[#252A30] mt-4 text-balance">
                {featured.length > 0 ? "Découvrez les modèles disponibles." : "Notre prochaine sélection arrive bientôt."}
              </h2>
            </Reveal>
            <Reveal delay={100} className="shrink-0">
              <Link to="/vehicules" className="btn btn-primary">
                Parcourir tous les véhicules
              </Link>
            </Reveal>
          </div>

          {featured.length > 0 ? (
            <div className="mt-10 md:mt-12 grid lg:grid-cols-[1.55fr_1fr] gap-5 md:gap-6">
              <Reveal variant="zoom">
                <FeaturedMain vehicle={featured[0]} />
              </Reveal>
              <div className="grid gap-4 md:gap-5 content-start">
                {featured.slice(1).map((v, i) => (
                  <Reveal key={v.id} delay={120 + i * 90} variant="right">
                    <FeaturedSide vehicle={v} />
                  </Reveal>
                ))}
                {featured.length === 1 && (
                  <Reveal delay={200} variant="right">
                    <div className="rounded-2xl border border-[#DDD6C8] bg-[#FAF8F3] p-5">
                      <p className="text-sm text-[#63625B] leading-relaxed">
                        De nouveaux véhicules pourront être ajoutés au catalogue. Vous recherchez un
                        modèle particulier ? Faites-nous part de votre besoin.
                      </p>
                      <a
                        href={whatsappLink("Bonjour Auto Brazza, je recherche un véhicule précis.")}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex text-sm font-semibold text-[#2A6BB8] hover:underline"
                      >
                        Demander un véhicule →
                      </a>
                    </div>
                  </Reveal>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-10 md:mt-12 grid lg:grid-cols-[0.95fr_1.05fr] gap-5 md:gap-8 items-stretch">
              <Reveal variant="left">
                <div className="relative h-full overflow-hidden rounded-[1.75rem] bg-[#142D4E] text-white p-7 md:p-10 flex flex-col justify-between">
                  <div
                    className="absolute inset-0"
                    aria-hidden="true"
                    style={{ background: "radial-gradient(ellipse 65% 60% at 100% 0%, rgba(52,120,199,0.4) 0%, transparent 62%)" }}
                  />
                  <div className="relative">
                    <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#A8C8EC] border border-white/20 rounded-full px-3 py-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8FBEF0]" aria-hidden="true" />
                      Recherche personnalisée
                    </span>
                    <p className="mt-6 text-white/80 leading-relaxed text-lg max-w-md">
                      De nouveaux véhicules pourront être ajoutés au catalogue. Vous recherchez un
                      modèle particulier ? Faites-nous part de votre besoin.
                    </p>
                  </div>
                  <div className="relative mt-8 flex flex-wrap gap-2.5">
                    <a
                      href={whatsappLink("Bonjour Auto Brazza, je recherche un véhicule précis.")}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-wa"
                    >
                      Demander un véhicule
                    </a>
                    <Link to="/contact" className="btn btn-outline-light">
                      Nous contacter
                    </Link>
                  </div>
                </div>
              </Reveal>
              <Reveal variant="zoom" delay={100}>
                <figure className="relative h-full min-h-[300px] md:min-h-[420px] overflow-hidden rounded-[1.75rem] bg-[#0B1A2F]">
                  <ParallaxImage
                    src="/images/ambiance-mustang.jpg"
                    alt=""
                    className="absolute inset-0 h-full w-full"
                    strength={6}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A2F]/90 via-[#0B1A2F]/20 to-transparent" aria-hidden="true" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 md:p-7 text-white">
                    <div className="font-heading font-bold text-xl md:text-2xl mt-1">Votre recherche commence ici.</div>
                  </figcaption>
                </figure>
              </Reveal>
            </div>
          )}
        </div>
      </section>

      {/* ============ CHAPITRES ÉDITORIAUX ============ */}
      <section className="bg-[#F4F1EA] py-16 md:py-28">
        <div className="container-x space-y-16 md:space-y-28">
          {/* Chapitre 1 */}
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <Reveal variant="left">
              <div>
                <span className="font-heading font-extrabold text-xs tracking-[0.22em] text-[#2A6BB8]">Prenez le temps de regarder</span>
                <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-[#252A30] mt-3 leading-[1.05] text-balance">
                  Un véhicule, sous tous ses angles.
                </h2>
                <p className="mt-5 text-[#63625B] leading-relaxed text-lg max-w-lg">
                  Découvrez l'extérieur, l'intérieur et les différents détails de chaque modèle grâce
                  aux galeries photos disponibles sur les fiches véhicules.
                </p>
                <Link
                  to="/vehicules"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#142D4E] hover:text-[#2A6BB8] transition-colors"
                >
                  Découvrir les véhicules
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </Reveal>
            <Reveal variant="zoom" delay={100}>
              <figure className="relative">
                <ParallaxImage
                  src="/images/ambiance-camaro.jpg"
                  alt=""
                  className="aspect-[4/3] rounded-[1.75rem]"
                  strength={7}
                />

              </figure>
            </Reveal>
          </div>

          {/* Chapitre 2 */}
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <Reveal variant="zoom" className="order-2 lg:order-1">
              <figure className="relative">
                <ParallaxImage
                  src="/images/ambiance-interieur.jpg"
                  alt=""
                  className="aspect-[4/3] rounded-[1.75rem]"
                  strength={7}
                />

              </figure>
            </Reveal>
            <Reveal variant="right" delay={100} className="order-1 lg:order-2">
              <div>
                <span className="font-heading font-extrabold text-xs tracking-[0.22em] text-[#2A6BB8]">Faites votre comparaison</span>
                <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl text-[#252A30] mt-3 leading-[1.05] text-balance">
                  Deux modèles vous intéressent ? Comparez-les.
                </h2>
                <p className="mt-5 text-[#63625B] leading-relaxed text-lg max-w-lg">
                  Mettez plusieurs véhicules côte à côte et examinez leurs différences : prix, année,
                  kilométrage, motorisation et équipements.
                </p>
                <Link
                  to="/comparateur"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#142D4E] hover:text-[#2A6BB8] transition-colors"
                >
                  Comparer les véhicules
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============ ASSISTANT IA ============ */}
      <section className="relative overflow-hidden bg-[#0B1A2F] text-white py-16 md:py-24">
        <div className="absolute inset-0 bg-grid-dark opacity-25" aria-hidden="true" />
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{ background: "radial-gradient(ellipse 60% 70% at 100% 0%, rgba(52,120,199,0.35) 0%, transparent 62%)" }}
        />
        <div className="container-x relative grid lg:grid-cols-[1fr_0.9fr] gap-10 lg:gap-16 items-center">
          <Reveal variant="left">
            <div>
              <span className="eyebrow eyebrow-light">Assistant Auto Brazza AI</span>
              <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-5xl mt-4 text-balance leading-[1.04]">
                Vous cherchez une voiture ? Parlons-en.
              </h2>
              <p className="mt-5 text-white/75 leading-relaxed text-base md:text-lg max-w-xl">
                Indiquez votre budget, vos préférences et votre ville. L'assistant vous propose des
                véhicules disponibles et vous aide à comparer.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => openAssistant()} className="btn btn-light">
                  Démarrer avec l'assistant
                </button>
                <button
                  type="button"
                  onClick={() => openAssistant("J'ai un budget de 5 millions FCFA")}
                  className="btn btn-outline-light"
                >
                  Tester avec un budget
                </button>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  "Je cherche un SUV à moins de 6 millions FCFA.",
                  "Je veux une voiture automatique et économique.",
                  "Quels véhicules sont disponibles à Brazzaville ?",
                  "Compare-moi ces deux véhicules.",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => openAssistant(q)}
                    className="text-left text-sm rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-4 py-2 text-white/85 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal variant="right" delay={120}>
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/12 bg-white/[0.04] p-5 md:p-7">
              <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-black/5">
                  <img src="/images/auto-brazza-logo.png" alt="Auto Brazza" width={1402} height={763} loading="lazy" className="h-full w-full object-contain" />
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-heading font-bold text-sm">
                    Auto Brazza AI
                    <span className="text-[9px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[#3478C7]">IA</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-white/60 mt-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" aria-hidden="true" /> En ligne
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm text-white/90 leading-relaxed">
                  Quel budget avez-vous prévu pour votre voiture ?
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-[#F4F1EA] text-[#252A30] px-4 py-2.5 text-sm leading-relaxed">
                  J'ai un budget de 5 millions FCFA.
                </div>
                <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm text-white/90 leading-relaxed">
                  Voici les véhicules disponibles dans cette gamme. Souhaitez-vous en voir les photos ?
                </div>
              </div>

            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ CONTACT ============ */}
      <ContactBand
        eyebrow="Besoin d'un conseil ?"
        title="Parlons de votre prochain véhicule."
        description="Vous avez repéré un modèle ou vous ne savez pas encore lequel choisir ? Présentez-nous votre recherche. Notre équipe est disponible pour échanger avec vous."
        message="Bonjour Auto Brazza, je souhaite des informations."
      />

      {/* ============ LIEUX ============ */}
      <section className="bg-[#FAF8F3] border-t border-[#E4DED2] py-12 md:py-14">
        <div className="container-x flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#2A6BB8] font-semibold">Auto Brazza à votre service</div>
            <div className="font-heading font-bold text-xl md:text-2xl text-[#252A30] mt-1.5">{location}</div>
            <p className="text-[#63625B] mt-1 text-sm">Pour toute information ou pour organiser une rencontre, contactez notre équipe.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn btn-outline">Prendre contact</Link>
            <Link to="/vehicules" className="btn btn-primary">Voir les véhicules</Link>
          </div>
        </div>
      </section>

      {vehicles.length > 0 && (
        <section className="bg-[#F4F1EA] pb-16 md:pb-24">
          <div className="container-x">
            <Reveal>
              <span className="eyebrow">À découvrir aussi</span>
              <h2 className="font-heading font-extrabold tracking-[-0.03em] text-2xl md:text-3xl text-[#252A30] mt-3 mb-8">
                D'autres véhicules disponibles.
              </h2>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.slice(3, 6).map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
