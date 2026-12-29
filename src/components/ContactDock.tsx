import { useSettings } from "../lib/hooks";
import { openAssistant } from "../lib/assistant";

function WaIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}

function PhoneIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

function AiIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12Z" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Permanent commercial contacts: visible on every public page.
 * Mobile: slim bottom bar (WhatsApp, Appeler, IA).
 * Tablet / desktop: compact dock at the bottom-left + the AI launcher at the bottom-right.
 */
export default function ContactDock() {
  const { data: settings } = useSettings();
  const phone = settings.phone || "+242 06 781 14 62";
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const waNumber = (settings.whatsapp || "242067811462").replace(/\D/g, "");
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent("Bonjour Auto Brazza, je vous contacte depuis le site.")}`;

  return (
    <>
      {/* Mobile : barre inférieure fixe */}
      <nav
        aria-label="Contact commercial Auto Brazza"
        className="sm:hidden fixed bottom-0 inset-x-0 z-[55] bg-[#0B1A2F]/97 backdrop-blur-md border-t border-white/10 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-3 gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A7F45] text-white font-heading font-semibold text-[13px] py-2.5 active:scale-[0.98] transition-transform"
          >
            <WaIcon size={15} /> WhatsApp
          </a>
          <a
            href={telHref}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] border border-white/15 text-white font-heading font-semibold text-[13px] py-2.5 active:scale-[0.98] transition-transform"
          >
            <PhoneIcon size={14} /> Appeler
          </a>
          <button
            type="button"
            onClick={() => openAssistant()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3478C7] text-white font-heading font-semibold text-[13px] py-2.5 active:scale-[0.98] transition-transform"
          >
            <AiIcon size={15} /> Parler à l'IA
          </button>
        </div>
      </nav>

      {/* Tablette / ordinateur : dock compact en bas à gauche */}
      <div className="hidden sm:flex fixed bottom-6 left-6 z-[55] items-center gap-1.5 rounded-full bg-[#0B1A2F]/95 text-white border border-white/12 backdrop-blur-md pl-4 pr-2 py-2 shadow-[0_18px_44px_-18px_rgba(11,26,47,0.9)]">
        <div className="pr-2 mr-1 border-r border-white/15 leading-tight">
          <div className="text-[9px] uppercase tracking-[0.18em] text-white/55 font-semibold">Contact commercial</div>
          <a href={telHref} className="block text-[13px] font-heading font-bold text-white hover:text-[#A8C8EC] transition-colors whitespace-nowrap">
            {phone}
          </a>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7F45] hover:bg-[#146737] px-3.5 py-2 text-xs font-heading font-semibold transition-colors"
        >
          <WaIcon size={14} /> WhatsApp
        </a>
        <a
          href={telHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 px-3.5 py-2 text-xs font-heading font-semibold transition-colors"
        >
          <PhoneIcon size={13} /> Appeler
        </a>
        <button
          type="button"
          onClick={() => openAssistant()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#3478C7] hover:bg-[#2A6BB8] px-3.5 py-2 text-xs font-heading font-semibold transition-colors"
        >
          <AiIcon size={14} /> Parler à l'IA
        </button>
      </div>
    </>
  );
}
