import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatFCFA, formatKm } from "../lib/format";
import {
  askAssistant,
  assistantStatus,
  OPEN_ASSISTANT_EVENT,
  type AssistantMessage,
  type AssistantVehicle,
} from "../lib/assistant";

const STORAGE_KEY = "ab_assistant_v1";

const WELCOME: AssistantMessage = {
  role: "assistant",
  content:
    "Bonjour 👋 Je suis Auto Brazza AI, votre conseiller automobile.\nDites-moi votre budget et le type de véhicule recherché : je cherche dans le catalogue réel et je vous présente les véhicules disponibles.",
};

const SUGGESTIONS = [
  "J'ai un budget de 5 millions FCFA",
  "Je cherche un SUV automatique à Brazzaville",
  "Quels véhicules sont disponibles ?",
  "Parler à un conseiller",
];

function loadMessages(): AssistantMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [WELCOME];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [WELCOME];
    return parsed
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-20) as AssistantMessage[];
  } catch {
    return [WELCOME];
  }
}

function VehicleMiniCard({ v }: { v: AssistantVehicle }) {
  const name = `${v.brand} ${v.model}`;
  return (
    <div className="rounded-xl overflow-hidden border border-[#DDD6C8] bg-white">
      <div className="flex gap-3 p-2.5">
        <Link to={`/vehicules/${v.slug}`} className="shrink-0 w-20 h-16 rounded-lg overflow-hidden bg-[#E4DED2]">
          {v.photo ? (
            <img src={v.photo} alt={name} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#63625B]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M3 14l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 9l2 5v4h-2.5M5.5 18H3v-4" />
                <circle cx="7.5" cy="17.5" r="1.6" /><circle cx="16.5" cy="17.5" r="1.6" />
              </svg>
            </div>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#2A6BB8] font-semibold">
            {v.category} · {v.year}
          </div>
          <Link to={`/vehicules/${v.slug}`} className="block font-heading font-bold text-sm text-[#252A30] leading-tight mt-0.5 hover:text-[#2A6BB8] transition-colors truncate">
            {name}
          </Link>
          <div className="text-xs text-[#63625B] mt-0.5 truncate">
            {v.mileage != null ? formatKm(v.mileage) : "Kilométrage n.c."}{v.transmission ? ` · ${v.transmission}` : ""}
          </div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="font-heading font-bold text-sm text-[#142D4E]">{formatFCFA(v.price)}</span>
            <a
              href={v.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A7F45] hover:underline"
              aria-label={`Contacter Auto Brazza sur WhatsApp pour ${name}`}
            >
              WhatsApp
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          </div>
        </div>
      </div>
      <Link
        to={`/vehicules/${v.slug}`}
        className="block text-center text-xs font-semibold text-[#142D4E] bg-[#F4F1EA] border-t border-[#E4DED2] py-2 hover:bg-[#E9E2D4] transition-colors"
      >
        Voir la fiche complète
      </Link>
    </div>
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>(loadMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    assistantStatus().then((s) => setAiConfigured(s.aiConfigured));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      /* stockage indisponible : la conversation reste en mémoire */
    }
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim();
      if (!content || loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      setInput("");
      setMessages([...messages, { role: "user", content }]);
      try {
        const past = messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
        const res = await askAssistant(content, past);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: res.reply,
            vehicles: res.vehicles || [],
            handoff: res.handoff || null,
          },
        ]);
      } catch (err: any) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              (err?.message || "L'assistant est momentanément indisponible.") +
              " Vous pouvez nous joindre directement sur WhatsApp.",
          },
        ]);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [messages],
  );

  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const prompt = (e as CustomEvent<{ prompt?: string }>).detail?.prompt;
      if (prompt) window.setTimeout(() => send(prompt), 250);
    };
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen as EventListener);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen as EventListener);
  }, [send]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";
    if (!isMobile) window.setTimeout(() => inputRef.current?.focus(), 150);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const reset = () => {
    setMessages([WELCOME]);
    setInput("");
  };

  const showSuggestions = !loading && messages.length <= 2;

  return (
    <>
      {/* Bouton flottant */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir Auto Brazza AI, votre conseiller automobile"
          className="hidden sm:inline-flex fixed bottom-6 right-6 z-[60] items-center gap-2.5 rounded-full bg-[#142D4E] text-white shadow-[0_18px_40px_-14px_rgba(11,26,47,0.8)] ring-1 ring-white/15 pl-3 pr-4 sm:pl-4 sm:pr-5 py-3 hover:bg-[#1B3A63] active:scale-95 transition-all"
        >
          <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#3478C7]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12Z" />
              <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#4ADE80] ring-2 ring-[#142D4E]" />
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className="font-heading font-bold text-sm">Auto Brazza AI</span>
            <span className="hidden sm:block text-[10px] text-white/65 mt-1">Votre conseiller automobile</span>
          </span>
        </button>
      )}

      {/* Fenêtre de discussion */}
      {open && (
        <div
          className="fixed inset-0 z-[70] sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[404px] sm:h-[640px] sm:max-h-[calc(100vh-5rem)] flex flex-col overflow-hidden bg-[#F4F1EA] sm:rounded-[1.5rem] sm:border sm:border-[#DDD6C8] sm:shadow-[0_40px_90px_-30px_rgba(11,26,47,0.75)]"
          role="dialog"
          aria-modal="true"
          aria-label="Auto Brazza AI, votre conseiller automobile"
        >
          {/* En-tête */}
          <div className="relative bg-[#0B1A2F] text-white px-4 sm:px-5 pt-4 pb-4 overflow-hidden shrink-0">
            <div className="absolute inset-0 bg-grid-dark opacity-40" aria-hidden="true" />
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 100% at 100% 0%, rgba(52,120,199,0.45) 0%, transparent 60%)" }} aria-hidden="true" />
            <div className="relative flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15 font-heading font-extrabold text-sm">
                AB
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-heading font-bold text-base leading-none text-white">Auto Brazza AI</h2>
                  <span className="text-[9px] uppercase tracking-[0.14em] font-bold px-1.5 py-0.5 rounded bg-[#3478C7] text-white">IA</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/70">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                  En ligne · conseiller automobile
                </div>
              </div>
              <button
                type="button"
                onClick={reset}
                className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Effacer la conversation"
                title="Nouvelle conversation"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Fermer l'assistant"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6 6l12 12M6 18L18 6" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-4 space-y-3.5">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[86%] rounded-2xl rounded-tr-md bg-[#142D4E] text-white px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex gap-2.5 items-start">
                  <span className="hidden sm:inline-flex mt-0.5 h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#142D4E] text-white text-[10px] font-heading font-extrabold">AB</span>
                  <div className="min-w-0 flex-1 max-w-[94%] space-y-2.5">
                    <div className="rounded-2xl rounded-tl-md bg-[#FAF8F3] border border-[#DDD6C8] px-4 py-3 text-sm text-[#252A30] leading-relaxed whitespace-pre-line shadow-sm">
                      {m.content}
                    </div>
                    {m.vehicles && m.vehicles.length > 0 && (
                      <div className="grid gap-2">
                        {m.vehicles.slice(0, 4).map((v) => (
                          <VehicleMiniCard key={v.id} v={v} />
                        ))}
                      </div>
                    )}
                    {m.handoff && (
                      <a href={m.handoff.url} target="_blank" rel="noreferrer" className="btn btn-wa btn-sm w-full">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 1.9 3 4.7 4.2 2.8 1.2 2.8.8 3.3.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
                        </svg>
                        {m.handoff.label}
                      </a>
                    )}
                  </div>
                </div>
              ),
            )}

            {loading && (
              <div className="flex gap-2.5 items-start" aria-live="polite" aria-label="L'assistant rédige une réponse">
                <span className="hidden sm:inline-flex mt-0.5 h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#142D4E] text-white text-[10px] font-heading font-extrabold">AB</span>
                <div className="rounded-2xl rounded-tl-md bg-[#FAF8F3] border border-[#DDD6C8] px-4 py-3.5 flex items-center gap-1.5">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#63625B]" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#63625B]" style={{ animationDelay: "0.15s" }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#63625B]" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          {showSuggestions && (
            <div className="px-3.5 sm:px-4 pb-2 flex gap-2 overflow-x-auto shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="shrink-0 text-xs font-medium text-[#142D4E] bg-[#FAF8F3] border border-[#DDD6C8] rounded-full px-3.5 py-2 hover:border-[#3478C7] hover:text-[#2A6BB8] transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Saisie */}
          <div className="shrink-0 border-t border-[#DDD6C8] bg-[#FAF8F3] px-3.5 sm:px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="assistant-input" className="sr-only">Votre message</label>
              <textarea
                id="assistant-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 700))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Votre budget, un modèle…"
                className="field resize-none min-h-[46px] max-h-28 py-3 leading-snug"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Envoyer le message"
                className="shrink-0 inline-flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#142D4E] text-white hover:bg-[#3478C7] disabled:opacity-40 transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 12l16-8-5.5 16-2.7-6.3L4 12Z" />
                </svg>
              </button>
            </form>
            <p className="mt-2 text-[10px] text-[#63625B] leading-snug text-center">
              {aiConfigured ? "Assistant IA · réponses fondées sur le catalogue Auto Brazza." : "Assistant Auto Brazza · réponses issues du catalogue réel."}{" "}
              Aucun véhicule n'est inventé.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
