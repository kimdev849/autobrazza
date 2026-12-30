import { useState } from "react";
import { trackEvent } from "../lib/analytics";
import PageHero from "../components/PageHero";
import { useSettings } from "../lib/hooks";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const { data: settings } = useSettings();
  const phone = settings.phone || "+242 06 781 14 62";
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const tiktok = settings.tiktok || "https://www.tiktok.com/@auto_brazza";
  const whatsappNumber = settings.whatsapp || "242067811462";
  const wa = (text: string) => `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    trackEvent("form_submit", { source: "contact_form" });
    const form = e.currentTarget;
    const fd = new FormData(form);
    const name = String(fd.get("name") ?? "");
    const msg = String(fd.get("message") ?? "");
    const userPhone = String(fd.get("phone") ?? "");
    const text = `Bonjour Auto Brazza, je suis ${name}${userPhone ? ` (${userPhone})` : ""}. ${msg}`;
    window.open(wa(text), "_blank");
    setSent(true);
  };

  return (
    <div className="bg-[#F4F1EA]">
      <PageHero
        eyebrow="Contact"
        title="Parlons de votre projet."
        description="Une question sur un véhicule, un arrivage à venir ou une recherche précise : écrivez-nous sur WhatsApp, appelez-nous ou envoyez un message."
      />

      <section className="container-x relative z-10 -mt-8 md:-mt-10 pb-16 md:pb-24">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-6 md:gap-8 items-start">
          {/* Coordonnées */}
          <div className="space-y-4">
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              onClick={() => trackEvent("phone_click", { source: "contact_page" })}
              className="group flex items-center gap-4 bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-5 md:p-6 hover:shadow-[0_20px_40px_-24px_rgba(11,26,47,0.4)] hover:-translate-y-0.5 transition-all"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#142D4E] text-white">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />
                </svg>
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#63625B] font-semibold">Téléphone</span>
                <span className="block font-heading font-bold text-lg text-[#252A30] mt-0.5 group-hover:text-[#2A6BB8] transition-colors">{phone}</span>
              </span>
            </a>

            <a
              href={wa("Bonjour Auto Brazza")}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("whatsapp_click", { source: "contact_page" })}
              className="group flex items-center gap-4 bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-5 md:p-6 hover:shadow-[0_20px_40px_-24px_rgba(11,26,47,0.4)] hover:-translate-y-0.5 transition-all"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
                </svg>
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#63625B] font-semibold">WhatsApp</span>
                <span className="block font-heading font-bold text-lg text-[#252A30] mt-0.5 group-hover:text-[#2A6BB8] transition-colors">Écrire maintenant</span>
              </span>
            </a>

            <div className="flex items-center gap-4 bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-5 md:p-6">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E9E2D4] text-[#142D4E]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" />
                </svg>
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#63625B] font-semibold">Localisation</span>
                <span className="block font-heading font-bold text-lg text-[#252A30] mt-0.5">{location}</span>
                <span className="block text-sm text-[#63625B]">République du Congo — rendez-vous sur demande</span>
              </span>
            </div>

            <a
              href={tiktok}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-4 bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-5 md:p-6 hover:shadow-[0_20px_40px_-24px_rgba(11,26,47,0.4)] hover:-translate-y-0.5 transition-all"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B1A2F] text-white">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M16.6 5.8a5.4 5.4 0 0 1-1.2-2.8h-2.9v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V10a5.5 5.5 0 1 0 4.7 5.4V8.9a8.2 8.2 0 0 0 4.2 1.2V7.2a5.4 5.4 0 0 1-3-1.4Z" />
                </svg>
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#63625B] font-semibold">TikTok</span>
                <span className="block font-heading font-bold text-lg text-[#252A30] mt-0.5 group-hover:text-[#2A6BB8] transition-colors">@auto_brazza</span>
              </span>
            </a>

            <div className="hidden lg:block relative overflow-hidden rounded-2xl border border-[#1C3A63] bg-[#0B1A2F] text-white">
              <img src="/images/hero-rav4.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B1A2F] via-[#0B1A2F]/85 to-[#0B1A2F]/30" />
              <div className="relative p-6">
                <span className="eyebrow eyebrow-light">Réponse rapide</span>
                <p className="font-heading font-bold text-xl mt-3 max-w-[16rem]">Le message WhatsApp est notre canal le plus rapide.</p>
                <p className="text-white/70 text-sm mt-2">Envoyez-nous la référence du véhicule (#12 par exemple) pour une réponse précise.</p>
              </div>
            </div>
          </div>

          {/* Formulaire */}
          <form onSubmit={onSubmit} className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6 md:p-8 shadow-[0_24px_48px_-28px_rgba(11,26,47,0.4)]">
            <span className="eyebrow">Message</span>
            <h2 className="font-heading font-bold text-2xl text-[#252A30] mt-3">Envoyez-nous un message</h2>
            <p className="mt-2 text-sm text-[#63625B]">
              Remplissez le formulaire : votre message s'ouvrira directement dans WhatsApp, prêt à envoyer.
            </p>
            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="c-name" className="block text-xs font-semibold text-[#252A30] mb-1.5">Votre nom *</label>
                <input id="c-name" name="name" required placeholder="Ex. Jean Mabiala" className="field" />
              </div>
              <div>
                <label htmlFor="c-phone" className="block text-xs font-semibold text-[#252A30] mb-1.5">Votre téléphone</label>
                <input id="c-phone" name="phone" type="tel" placeholder="+242 ..." className="field" />
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold text-[#252A30] mb-1.5">Votre message *</label>
                <textarea id="c-msg" name="message" required rows={5} placeholder="Quel véhicule vous intéresse ? Quelle est votre question ?" className="field resize-y" />
              </div>
              <button type="submit" className="btn btn-primary w-full sm:w-auto">
                Envoyer via WhatsApp
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              {sent && (
                <p className="text-sm text-[#15803D] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3" role="status">
                  WhatsApp s'est ouvert dans un nouvel onglet avec votre message. Il ne reste plus qu'à l'envoyer.
                </p>
              )}
            </div>
            <div className="mt-6 pt-5 border-t border-[#E4DED2] flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#63625B]">
              <span>Ou contactez-nous directement :</span>
              <a href={wa("Bonjour Auto Brazza")} target="_blank" rel="noreferrer" className="font-semibold text-[#2A6BB8] hover:underline">WhatsApp</a>
              <a href={`tel:${phone.replace(/\s/g, "")}`} className="font-semibold text-[#2A6BB8] hover:underline">{phone}</a>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
