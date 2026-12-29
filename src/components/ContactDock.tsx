import { useSettings } from "../lib/hooks";

function WaIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}

function PhoneIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

/**
 * Compact contact shortcuts. One small capsule only, so it never hides content.
 * Mobile: bottom-right. Desktop: bottom-left.
 */
export default function ContactDock() {
  const { data: settings } = useSettings();
  const phone = settings.phone || "+242 06 781 14 62";
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const waNumber = (settings.whatsapp || "242067811462").replace(/\D/g, "");
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent("Bonjour Auto Brazza, je vous contacte depuis le site.")}`;

  return (
    <nav
      aria-label="Contact rapide Auto Brazza"
      className="contact-dock fixed z-[55] right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:left-6 sm:right-auto sm:bottom-6 inline-flex items-center gap-1 rounded-full bg-[#0B1A2F]/92 backdrop-blur-md border border-white/15 p-1.5 shadow-[0_14px_34px_-16px_rgba(11,26,47,0.85)] transition-opacity duration-200"
    >
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        title="Écrire sur WhatsApp"
        aria-label="Écrire sur WhatsApp"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#1A7F45] text-white hover:bg-[#146737] active:scale-95 transition-all"
      >
        <WaIcon />
      </a>
      <a
        href={telHref}
        title={`Appeler ${phone}`}
        aria-label={`Appeler Auto Brazza au ${phone}`}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
      >
        <PhoneIcon />
      </a>
    </nav>
  );
}
