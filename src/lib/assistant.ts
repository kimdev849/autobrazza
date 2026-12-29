export type AssistantVehicle = {
  id: number;
  reference?: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  category: string;
  mileage: number | null;
  engine: string | null;
  transmission: string | null;
  condition: string | null;
  location: string;
  status: string;
  photo: string | null;
  whatsappUrl: string;
};

export type AssistantMessage = {
  role: "user" | "assistant";
  content: string;
  vehicles?: AssistantVehicle[];
  handoff?: { label: string; url: string } | null;
};

export type AssistantReply = {
  reply: string;
  vehicles: AssistantVehicle[];
  handoff: { label: string; url: string } | null;
  source: "cloudflare" | "rules";
};

export const OPEN_ASSISTANT_EVENT = "ab:open-assistant";

/** Open the assistant widget from anywhere on the public site, optionally with a first question. */
export function openAssistant(prompt?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT, { detail: { prompt } }));
}

import { BASE } from "./api";

export async function askAssistant(
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
): Promise<AssistantReply> {
  const res = await fetch(`${BASE}/api/assistant/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "L'assistant est momentanément indisponible. Réessayez ou écrivez-nous sur WhatsApp.");
  }
  return data as AssistantReply;
}

export async function assistantStatus(): Promise<{ aiConfigured: boolean }> {
  try {
    const res = await fetch(`${BASE}/api/assistant/status`);
    if (!res.ok) return { aiConfigured: false };
    return (await res.json()) as { aiConfigured: boolean };
  } catch {
    return { aiConfigured: false };
  }
}
