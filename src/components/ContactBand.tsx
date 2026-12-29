import { useSettings } from "../lib/hooks";
import { whatsappLink } from "../lib/whatsapp";

export default function ContactBand({
  eyebrow = "Contact",
  title = "Nous sommes là pour vous accompagner.",
  description = "Une question sur un véhicule, un projet d'achat ou une recherche précise : nous vous répondons directement.",
  message = "Bonjour Auto Brazza, je souhaite des informations.",
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  message?: string;
}) {
  const { data: settings } = useSettings();
  const phone = settings.phone || "+242 06 781 14 62";
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}` : whatsappLink(message);

  return (
    <section className="bg-[#F4F1EA] py-16 md:py-24">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#142D4E] text-white px-7 py-12 md:px-14 md:py-16 grid lg:grid-cols-[1.25fr_1fr] gap-10 items-center shadow-[0_30px_60px_-30px_rgba(11,26,47,0.7)]">
          <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 55% 90% at 100% 0%, rgba(52,120,199,0.45) 0%, transparent 60%)",
            }}
            aria-hidden="true"
          />
          <div className="relative">
            <span className="eyebrow eyebrow-light">{eyebrow}</span>
            <h2 className="font-heading font-bold tracking-tight text-3xl md:text-4xl mt-4 text-balance">{title}</h2>
            <p className="mt-4 text-white/75 leading-relaxed max-w-xl text-lg">{description}</p>
            <p className="mt-5 text-sm text-white/60">{location} — République du Congo</p>
          </div>
          <div className="relative flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-stretch">
            <a href={wa} target="_blank" rel="noreferrer" className="btn btn-wa">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
              </svg>
              Discuter sur WhatsApp
            </a>
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn btn-outline-light">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />
              </svg>
              Nous appeler
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
