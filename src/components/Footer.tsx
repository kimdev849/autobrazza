import { Link } from "react-router-dom";
import { useSettings } from "../lib/hooks";

export default function Footer() {
  const { data: settings } = useSettings();
  const phone = settings.phone || "+242 06 781 14 62";
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const whatsapp = settings.whatsapp || "242067811462";
  const tiktok = settings.tiktok || "https://www.tiktok.com/@auto_brazza";
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent("Bonjour Auto Brazza")}`;

  return (
    <footer className="bg-[#0B1A2F] text-white">
      <div className="h-px bg-gradient-to-r from-transparent via-[#3478C7]/60 to-transparent" aria-hidden="true" />
      <div className="container-x py-14 md:py-16 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#FAF8F3] text-[#142D4E] font-heading font-extrabold text-sm">
              AB
            </span>
            <span className="leading-none">
              <span className="block font-heading font-extrabold text-lg tracking-tight">Auto Brazza</span>
              <span className="block text-[10px] uppercase tracking-[0.22em] text-white/55 mt-1">Véhicules d'occasion</span>
            </span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed max-w-xs">
            Présentation et vente de véhicules d'occasion à Brazzaville et à Pointe-Noire.
            Des annonces claires, des photos réelles, un contact direct.
          </p>
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#8FBEF0]">Brazzaville — Pointe-Noire</p>
        </div>

        <div>
          <h4 className="font-heading font-semibold text-xs uppercase tracking-[0.2em] text-white/55 mb-4">Explorer</h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li><Link to="/" className="hover:text-white transition-colors">Accueil</Link></li>
            <li><Link to="/vehicules" className="hover:text-white transition-colors">Nos véhicules</Link></li>
            <li><Link to="/comparateur" className="hover:text-white transition-colors">Comparateur</Link></li>
            <li><Link to="/showroom" className="hover:text-white transition-colors">Showroom 3D</Link></li>
            <li><Link to="/a-propos" className="hover:text-white transition-colors">À propos</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-semibold text-xs uppercase tracking-[0.2em] text-white/55 mb-4">Contact</h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>{location}</li>
            <li><a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-white transition-colors">{phone}</a></li>
            <li><a href={wa} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">WhatsApp</a></li>
            <li>Congo</li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-semibold text-xs uppercase tracking-[0.2em] text-white/55 mb-4">Suivre</h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            {tiktok && (
              <li>
                <a href={tiktok} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  TikTok @auto_brazza
                </a>
              </li>
            )}
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">Poser une question</Link>
            </li>
            <li>
              <a href={wa} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Demander un véhicule</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x py-6 text-xs text-white/55 flex flex-col md:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} Auto Brazza. Tous droits réservés.</span>
          <span>{location} — République du Congo</span>
        </div>
      </div>
    </footer>
  );
}
