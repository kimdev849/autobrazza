import { Link } from "react-router-dom";
import { formatFCFA, formatKm } from "../lib/format";
import { vehicleEnquiryMessage, whatsappLink } from "../lib/whatsapp";
import type { ApiVehicle } from "../lib/hooks";
import { useCompare } from "../lib/compare";

function statusLabel(v: ApiVehicle) {
  if (v.status === "reserved") return { text: "Réservé", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  if (v.status === "sold" || !v.available) return { text: "Vendu", cls: "bg-gray-100 text-gray-700 border-gray-200" };
  return { text: "Disponible", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" };
}

export default function VehicleCard({ vehicle }: { vehicle: ApiVehicle }) {
  const name = `${vehicle.brand} ${vehicle.model}`;
  const photo = vehicle.photos?.[0] || vehicle.images?.[0]?.url;
  const status = statusLabel(vehicle);
  const { has, toggle, full } = useCompare();
  const inCompare = has(vehicle.id);

  return (
    <article className="group flex flex-col bg-[#FAF8F3] rounded-2xl overflow-hidden border border-[#DDD6C8] hover:shadow-[0_24px_48px_-24px_rgba(11,26,47,0.35)] hover:-translate-y-1 transition-all duration-300">
      <Link to={`/vehicules/${vehicle.slug}`} className="relative block aspect-[4/3] bg-[#E4DED2] overflow-hidden">
        {photo ? (
          <img
            src={photo}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#142D4E]/50 bg-gradient-to-br from-[#EEF2F6] to-[#DFE6EE]">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M3 14l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 9l2 5v4h-2.5M5.5 18H3v-4" />
              <circle cx="7.5" cy="17.5" r="1.6" />
              <circle cx="16.5" cy="17.5" r="1.6" />
              <path d="M9.2 17.5h5.6M3 14h18" />
            </svg>
            <span className="text-xs font-medium uppercase tracking-wider">Photos à venir</span>
          </div>
        )}
        <span className={`absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-sm ${status.cls}`}>
          {status.text}
        </span>
      </Link>
      <div className="flex flex-col flex-1 p-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-[#2A6BB8] font-semibold">
          {vehicle.category} · {vehicle.year}
        </div>
        <Link to={`/vehicules/${vehicle.slug}`}>
          <h3 className="font-heading font-bold text-xl text-[#252A30] mt-1.5 group-hover:text-[#2A6BB8] transition-colors">
            {name}
          </h3>
        </Link>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#63625B]">
          <span>{vehicle.mileage != null ? formatKm(vehicle.mileage) : "Kilométrage n.c."}</span>
          {vehicle.transmission && <span>{vehicle.transmission}</span>}
          {vehicle.location && <span>{vehicle.location}</span>}
        </div>
        <div className="mt-5 pt-4 border-t border-[#E4DED2] flex items-center justify-between gap-3">
          <span className="font-heading font-bold text-lg text-[#142D4E]">{formatFCFA(vehicle.price)}</span>
          <a
            href={whatsappLink(vehicleEnquiryMessage(name, vehicle.reference || String(vehicle.id)))}
            target="_blank"
            rel="noreferrer"
            aria-label={`Contacter Auto Brazza sur WhatsApp pour ${name}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#2A6BB8] transition-colors"
          >
            WhatsApp
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
        <button
          type="button"
          onClick={() => toggle(vehicle.id)}
          disabled={!inCompare && full}
          title={!inCompare && full ? "Le comparateur contient déjà 3 véhicules" : undefined}
          className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            inCompare ? "text-[#2A6BB8]" : "text-[#63625B] hover:text-[#142D4E]"
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {inCompare ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M12 5v14M5 12h14" />}
          </svg>
          {inCompare ? "Retirer du comparateur" : "Ajouter au comparateur"}
        </button>
      </div>
    </article>
  );
}
