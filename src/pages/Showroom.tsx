import { Link } from "react-router-dom";
import { lazy, Suspense } from "react";
const ShowroomScene = lazy(() => import("../three/ShowroomScene"));

const POINTS = [
  { n: "01", t: "Faire tourner", d: "Glissez avec la souris ou le doigt pour observer le véhicule sous tous les angles." },
  { n: "02", t: "Zoomer", d: "Utilisez la molette ou pincez avec deux doigts pour approcher les détails." },
  { n: "03", t: "Découvrir", d: "Retrouvez ensuite les véhicules réels et leurs photos dans le catalogue." },
];

export default function Showroom() {
  return (
    <div className="bg-[#0B1A2F] text-white">
      {/* Scène plein écran */}
      <section className="relative h-[100svh] min-h-[600px] max-h-[1100px] overflow-hidden bg-[#0B1A2F]">
        <div className="absolute inset-0 stage-dark" aria-hidden="true" />
        <div className="absolute inset-0 bg-grid-dark opacity-30" aria-hidden="true" />
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{ background: "radial-gradient(ellipse 55% 60% at 50% 55%, rgba(52,120,199,0.28) 0%, transparent 65%)" }}
        />

        <div className="absolute inset-0">
          <Suspense fallback={<div className="w-full h-full flex items-center justify-center text-white/60 text-sm">Chargement de la scène…</div>}>
            <ShowroomScene />
          </Suspense>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#0B1A2F] via-[#0B1A2F]/60 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0B1A2F]/90 to-transparent" aria-hidden="true" />

        <div className="container-x relative z-10 h-full flex flex-col justify-between pt-28 md:pt-36 pb-7 pointer-events-none">
          <div className="max-w-2xl pointer-events-auto">
            <span className="eyebrow eyebrow-light">Showroom 3D</span>
            <h1 className="font-heading font-extrabold tracking-[-0.035em] text-4xl sm:text-6xl lg:text-7xl text-white mt-5 leading-[1.02] text-balance">
              Le véhicule, sous tous les angles.
            </h1>
            <p className="mt-4 md:mt-5 text-base md:text-lg text-white/80 leading-relaxed max-w-xl">
              Une scène 3D interactive pour découvrir les volumes. Faites tourner le modèle, zoomez,
              puis retrouvez les véhicules réels dans le catalogue.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/vehicules" className="btn btn-light">Voir le catalogue</Link>
              <Link to="/" className="btn btn-outline-light">Retour à l'accueil</Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
            <span className="text-xs md:text-sm text-white/75">
              Glissez pour tourner · Molette ou pincement pour zoomer
            </span>
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/80 bg-white/[0.07] border border-white/15 rounded-full px-3 py-1.5 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8FBEF0]" /> SUV compact — modèle de démonstration
            </span>
          </div>
        </div>
      </section>

      {/* Détails */}
      <section className="relative overflow-hidden bg-[#142D4E] py-16 md:py-24">
        <div className="absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
        <div className="container-x relative">
          <span className="eyebrow eyebrow-light">Comment explorer</span>
          <h2 className="font-heading font-extrabold tracking-[-0.03em] text-3xl md:text-4xl text-white mt-4 max-w-2xl">
            Trois gestes suffisent.
          </h2>
          <div className="mt-10 grid sm:grid-cols-3 gap-4 md:gap-6">
            {POINTS.map((pt) => (
              <div key={pt.n} className="rounded-2xl bg-[#0B1A2F]/60 border border-white/10 p-6 md:p-7">
                <span className="font-heading font-extrabold text-xs tracking-[0.18em] text-[#A8C8EC]">{pt.n}</span>
                <h3 className="font-heading font-bold text-xl text-white mt-2">{pt.t}</h3>
                <p className="mt-2 text-white/75 leading-relaxed text-[15px]">{pt.d}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm text-white/60 max-w-3xl">
            Le modèle 3D présenté est un modèle de démonstration générique (SUV compact, licence CC0).
            Il ne représente pas un véhicule en vente. Les véhicules disponibles sont présentés avec
            leurs photos réelles dans le catalogue.
          </p>
        </div>
      </section>
    </div>
  );
}
