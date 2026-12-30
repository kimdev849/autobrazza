import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import ContactBand from "../components/ContactBand";

const VALUES = [
  {
    n: "01",
    t: "Clarté",
    d: "Des annonces lisibles : photos, caractéristiques, prix affiché. Vous savez ce que vous regardez.",
  },
  {
    n: "02",
    t: "Simplicité",
    d: "Trouvez rapidement le véhicule qui vous convient, avec toutes les informations utiles.",
  },
  {
    n: "03",
    t: "Proximité",
    d: "Un conseiller joignable directement sur WhatsApp et par téléphone, à Brazzaville comme à Pointe-Noire.",
  },
  {
    n: "04",
    t: "Exigence",
    d: "Chaque véhicule est inspecté et présenté avec soin avant sa mise en ligne.",
  },
];

export default function About() {
  return (
    <div className="bg-[#F4F1EA]">
      <PageHero
        eyebrow="À propos"
        title="Auto Brazza"
        description="Une marque congolaise spécialisée dans la présentation et la vente de véhicules d'occasion à Brazzaville et à Pointe-Noire."
      />

      <section className="container-x py-16 md:py-24">
        <div className="grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 items-center">
          <div>
            <span className="eyebrow">Notre histoire</span>
            <h2 className="font-heading font-extrabold tracking-tight text-3xl md:text-4xl text-[#252A30] mt-4">
              Une expérience d'achat claire, du premier regard à la prise en main.
            </h2>
            <p className="mt-5 text-[#63625B] leading-relaxed text-lg">
              Auto Brazza est née d'un constat simple : chercher une voiture d'occasion à Brazzaville
              demande du temps et de la confiance. Nous avons donc choisi de présenter chaque véhicule
              avec de belles images, toutes les caractéristiques et un contact humain direct.
            </p>
            <p className="mt-4 text-[#63625B] leading-relaxed">
              Notre catalogue en ligne évolue en permanence. Chaque annonce est publiée               depuis notre espace d'administration avec les photos et les caractéristiques du véhicule.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/vehicules" className="btn btn-primary">Voir les véhicules</Link>
              <Link to="/contact" className="btn btn-outline">Nous contacter</Link>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-[2rem] overflow-hidden border border-[#DDD6C8] shadow-[0_30px_60px_-30px_rgba(11,26,47,0.45)] aspect-[4/3]">
              <img
                src="/images/hero-rav4.jpg"
                alt="Véhicule présenté dans le studio Auto Brazza"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 sm:right-auto sm:left-6 bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl px-5 py-4 shadow-xl flex items-center gap-4">
              <img
                src="/images/auto-brazza-logo.png"
                alt="Auto Brazza"
                width={1402}
                height={763}
                loading="lazy"
                className="h-11 w-auto object-contain shrink-0"
              />
              <div>
                <div className="font-heading font-bold text-[#142D4E]">Brazzaville | Pointe-Noire</div>
                <div className="text-xs text-[#63625B]">République du Congo</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#0F2440] text-white py-16 md:py-24">
        <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse 55% 75% at 100% 0%, rgba(52,120,199,0.35) 0%, transparent 60%)" }}
          aria-hidden="true"
        />
        <div className="container-x relative">
          <span className="eyebrow eyebrow-light">Nos valeurs</span>
          <h2 className="font-heading font-extrabold tracking-tight text-3xl md:text-4xl text-white mt-4 max-w-2xl">
            Ce qui guide chaque annonce.
          </h2>
          <div className="mt-10 grid sm:grid-cols-2 gap-4 md:gap-6">
            {VALUES.map((v) => (
              <div key={v.n} className="rounded-2xl bg-white/[0.05] border border-white/10 p-6 md:p-7">
                <span className="font-heading font-extrabold text-sm text-[#8FBEF0]">{v.n}</span>
                <h3 className="font-heading font-bold text-xl text-white mt-2">{v.t}</h3>
                <p className="mt-2 text-white/75 leading-relaxed text-[15px]">{v.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#FAF8F3] border-b border-[#E4DED2] py-16 md:py-20">
        <div className="container-x">
          <span className="eyebrow">Notre approche</span>
          <h2 className="font-heading font-extrabold tracking-tight text-3xl md:text-4xl text-[#252A30] mt-4 max-w-2xl">
            Comment nous travaillons.
          </h2>
          <div className="mt-10 grid md:grid-cols-3 gap-8">
            {[
              { n: "01", t: "Sélection", d: "Nous choisissons des véhicules d'occasion en bon état, adaptés aux besoins locaux." },
              { n: "02", t: "Présentation", d: "Photos, caractéristiques et description sont ajoutées dans notre espace d'administration." },
              { n: "03", t: "Mise en relation", d: "Vous nous contactez via WhatsApp ou téléphone, avec la référence du véhicule." },
            ].map((s) => (
              <div key={s.n} className="border-t-2 border-[#3478C7] pt-5">
                <span className="font-heading font-extrabold text-sm text-[#2A6BB8]">{s.n}</span>
                <h3 className="font-heading font-bold text-xl text-[#252A30] mt-2">{s.t}</h3>
                <p className="mt-2 text-[#63625B] leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ContactBand
        title="Envie d'échanger avec nous ?"
        description="Nous répondons à vos questions sur les véhicules disponibles, les arrivages à venir ou votre projet d'achat."
        message="Bonjour Auto Brazza, j'ai une question."
      />
    </div>
  );
}
