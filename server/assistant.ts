import {
  searchAvailableVehicles,
  getBusinessInformation,
  getAssistantFAQ,
  listUnavailableVehicles,
  createAssistantLead,
  type CatalogVehicle,
} from "./catalog";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type VehicleRow = CatalogVehicle;

type UnavailableVehicle = { id: number; brand: string; model: string; year: number; status: string };

export type AssistantVehicle = {
  id: number;
  reference: string;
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

type Handoff = { label: string; url: string };

type Intent = {
  greeting: boolean;
  thanks: boolean;
  wantsContact: boolean;
  wantsInfo: boolean;
  compare: boolean;
  budgetMax?: number;
  categories: string[];
  transmission?: string;
  location?: string;
  mentions: VehicleRow[];
  unavailableMentions: UnavailableVehicle[];
  wantsList: boolean;
};

type Settings = Record<string, string>;

type FaqRow = { id: number; question: string; answer: string };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const WORD_NUM: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8,
  neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20,
};

function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

async function getSettings(): Promise<Settings> {
  return getBusinessInformation();
}

function fmtPrice(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

function fmtKm(n: number | null): string {
  return n == null ? "kilométrage non communiqué" : new Intl.NumberFormat("fr-FR").format(n) + " km";
}

function waLink(settings: Settings, message: string): string {
  const num = (settings.whatsapp || "242067811462").replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

const FAQ_STOP = new Set([
  "comment", "quels", "quelles", "est", "sont", "pour", "avec", "dans", "vous", "votre", "vos", "les", "des", "une", "pour", "plus", "peut", "puis", "fait", "faire", "chez", "sur", "par", "mais", "donc", "cette", "ces", "son", "ses", "aux", "qui", "que", "quoi", "dont", "aussi", "tres", "bien", "tout", "tous", "toutes",
]);

function tokens(text: string): string[] {
  return norm(text)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !FAQ_STOP.has(w));
}

/** Simple keyword overlap between the visitor message and the FAQs managed in the admin. */
function matchFaq(message: string, faqs: FaqRow[]): FaqRow | null {
  const stem = (w: string) => w.slice(0, 5);
  const msgTokens = new Set(tokens(message).map(stem));
  if (msgTokens.size === 0) return null;
  let best: FaqRow | null = null;
  let bestScore = 0;
  for (const f of faqs) {
    const qTokens = [...new Set(tokens(f.question).map(stem))];
    const score = qTokens.filter((w) => msgTokens.has(w)).length;
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return bestScore >= 2 ? best : null;
}

async function publishedFaqs(): Promise<FaqRow[]> {
  return getAssistantFAQ();
}

function vehicleEnquiry(name: string, reference: string | number): string {
  return `Bonjour Auto Brazza, je suis intéressé(e) par le véhicule ${name} (réf. ${reference}). Pouvez-vous me donner plus d'informations ?`;
}

/** Only published vehicles are visible to the assistant. Sold or reserved cars never appear. */
async function publishedVehicles(): Promise<VehicleRow[]> {
  return searchAvailableVehicles();
}

function toCard(v: VehicleRow, settings: Settings): AssistantVehicle {
  return {
    id: v.id,
    reference: v.reference,
    slug: v.slug,
    brand: v.brand,
    model: v.model,
    year: v.year,
    price: v.price,
    category: v.category,
    mileage: v.mileage,
    engine: v.engine,
    transmission: v.transmission,
    condition: v.condition,
    location: v.location,
    status: v.status,
    photo: v.photo_urls[0] ?? null,
    whatsappUrl: waLink(settings, vehicleEnquiry(`${v.brand} ${v.model}`, v.reference)),
  };
}

function parseBudget(text: string): number | undefined {
  const t = norm(text);
  const millions = t.match(/(\d+(?:[.,]\d+)?)\s*(?:millions?|m\b)/);
  if (millions) {
    const n = parseFloat(millions[1].replace(",", "."));
    if (Number.isFinite(n) && n > 0) return Math.round(n * 1_000_000);
  }
  const words = t.match(
    /\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|quinze|vingt)\s+millions?\b/,
  );
  if (words) return WORD_NUM[words[1]] * 1_000_000;
  // "5 000 000", "5000000", "5.000.000 fcfa"
  const nums = t.match(/\d[\d\s.]{4,}\d|\b\d{6,}\b/g) || [];
  for (const raw of nums) {
    let cleaned = raw.trim();
    // "5 000 000" / "5.000.000" -> remove grouping separators
    cleaned = cleaned.replace(/[\s.]/g, "");
    const n = Number(cleaned);
    if (Number.isFinite(n) && n >= 200_000) return n;
  }
  return undefined;
}

function detectIntent(message: string, vehicles: VehicleRow[], allVehicles: UnavailableVehicle[]): Intent {
  const t = norm(message);
  const intent: Intent = {
    greeting: /\b(bonjour|bonsoir|salut|hello|salutations|coucou)\b/.test(t),
    thanks: /\b(merci|thanks)\b/.test(t),
    wantsContact: /(whatsapp|conseiller|conseillere|appel|telephone|negoci|reserver|reservation|rendez-vous|parler a|parler avec|humain|contact|joindre|acheter|achat|vendeur)/.test(t),
    wantsInfo: /(auto brazza|qui etes|qui est|ou etes|ou se trouve|ou trouver|adresse|localis|horaire|ouvert|vos coordonnees|votre numero|votre telephone)/.test(t),
    compare: /(compar|difference|versus|\bvs\b|lequel|laquelle|le meilleur|la meilleure|mieux entre)/.test(t),
    categories: [],
    mentions: [],
    unavailableMentions: [],
    wantsList: /(quels vehicules|quelles voitures|quels modeles|quelles voitures|disponibles|disponibilite|catalogue|montrez|montre-moi|montre moi|que avez-vous|qu'avez-vous|quels sont vos|vos vehicules|vos voitures|voir les voitures|liste)/.test(t),
  };

  intent.budgetMax = parseBudget(message);

  if (/\bsuv\b/.test(t)) intent.categories.push("suv");
  if (/\b4x4\b/.test(t)) intent.categories.push("4x4", "suv");
  if (/berline/.test(t)) intent.categories.push("berline");
  if (/(utilitaire|pick-?up|camionnette|fourgon|benne)/.test(t)) intent.categories.push("utilitaire", "4x4");
  if (/familial/.test(t)) intent.categories.push("suv", "4x4", "berline", "utilitaire");
  if (/(citadine|economique|petite voiture|petit budget)/.test(t)) intent.categories.push("berline");
  intent.categories = [...new Set(intent.categories)];

  if (/(automatique|\bauto\b|\bbva\b)/.test(t)) intent.transmission = "automatique";
  if (/(manuelle|\bbvm\b)/.test(t)) intent.transmission = "manuelle";

  if (/(pointe[- ]noire|pointe noire)/.test(t)) intent.location = "Pointe-Noire";
  else if (/brazzaville|brazza/.test(t)) intent.location = "Brazzaville";

  for (const v of vehicles) {
    const brand = norm(v.brand);
    const model = norm(v.model);
    const brandHit = brand.length >= 3 && new RegExp(`\\b${escapeRegex(brand)}\\b`).test(t);
    const modelHit = model.length >= 2 && new RegExp(`\\b${escapeRegex(model)}\\b`).test(t);
    if (brandHit || modelHit) intent.mentions.push(v);
  }

  // Vehicles that exist in the database but are sold or reserved: never offered, always flagged.
  for (const v of allVehicles) {
    const brand = norm(v.brand);
    const model = norm(v.model);
    const brandHit = brand.length >= 3 && new RegExp(`\\b${escapeRegex(brand)}\\b`).test(t);
    const modelHit = model.length >= 2 && new RegExp(`\\b${escapeRegex(model)}\\b`).test(t);
    if (brandHit || modelHit) intent.unavailableMentions.push(v);
  }

  return intent;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function categoryLabel(c: string): string {
  return c === "suv" ? "SUV" : c;
}

function filterVehicles(vehicles: VehicleRow[], intent: Intent): VehicleRow[] {
  let out = vehicles.filter((v) => {
    if (intent.budgetMax != null && v.price > intent.budgetMax) return false;
    if (intent.categories.length && !intent.categories.includes(v.category.toLowerCase())) return false;
    if (intent.transmission && norm(v.transmission || "") !== intent.transmission) return false;
    if (intent.location && norm(v.location).indexOf(norm(intent.location)) === -1) return false;
    return true;
  });
  if (intent.mentions.length) {
    const ids = new Set(intent.mentions.map((v) => v.id));
    out = out.filter((v) => ids.has(v.id));
  }
  if (intent.budgetMax != null) out = [...out].sort((a, b) => a.price - b.price);
  return out;
}

function criteriaText(intent: Intent): string {
  const parts: string[] = [];
  if (intent.categories.length) parts.push(categoryLabel(intent.categories[0]));
  if (intent.transmission) parts.push(`boîte ${intent.transmission}`);
  if (intent.location) parts.push(`à ${intent.location}`);
  if (intent.budgetMax != null) parts.push(`avec un budget de ${fmtPrice(intent.budgetMax)}`);
  return parts.join(", ");
}

function vehicleLine(v: VehicleRow): string {
  const bits = [
    `${v.brand} ${v.model}${v.version ? ` ${v.version}` : ""} (${v.year})`,
    fmtPrice(v.price),
    v.negotiable ? "prix négociable" : null,
    v.category,
    fmtKm(v.mileage),
    v.transmission ? `boîte ${v.transmission}` : "transmission non renseignée",
    v.fuel,
    v.engine,
    v.location,
  ].filter(Boolean);
  return "• " + bits.join(" · ");
}

/* ------------------------------------------------------------------ */
/* Rule-based answers (always work, no external service)               */
/* ------------------------------------------------------------------ */

function rulesReply(
  message: string,
  intent: Intent,
  vehicles: VehicleRow[],
  allVehicles: UnavailableVehicle[],
  faqs: FaqRow[],
  settings: Settings,
): { reply: string; results: VehicleRow[]; handoff: Handoff | null } {
  const phone = settings.phone || "+242 06 781 14 62";
  const location = settings.location || "Brazzaville | Pointe-Noire";
  const generalWa = waLink(settings, "Bonjour Auto Brazza, je vous contacte depuis le site.");
  const contactHandoff: Handoff = { label: "Parler à un conseiller sur WhatsApp", url: generalWa };

  // 1. Contact / negotiation / appointment -> handoff, with vehicle if one is clearly identified.
  if (intent.wantsContact) {
    // The visitor wants to buy/negotiate a vehicle that is sold or reserved: never offer another car as if it were that one.
    if (!intent.mentions[0] && intent.unavailableMentions.length > 0) {
      const gone = intent.unavailableMentions[0];
      const state = gone.status === "reserved" ? "actuellement réservé" : "déjà vendu";
      const alt = vehicles.slice(0, 2);
      return {
        reply:
          `Le ${gone.brand} ${gone.model} (${gone.year}) n'est plus proposé : il est ${state} dans notre catalogue, je ne peux donc pas vous le présenter comme disponible. ` +
          (alt.length
            ? `Des conseillers Auto Brazza peuvent vous orienter vers un autre véhicule disponible sur WhatsApp ou au ${phone}.`
            : `Un conseiller Auto Brazza peut vous proposer les prochains véhicules disponibles sur WhatsApp ou au ${phone}.`),
        results: alt,
        handoff: contactHandoff,
      };
    }
    const target = intent.mentions[0] || (vehicles.length === 1 ? vehicles[0] : null);
    if (target) {
      const url = waLink(settings, vehicleEnquiry(`${target.brand} ${target.model}`, target.reference));
      return {
        reply:
          `Avec plaisir. Pour poursuivre sur le ${target.brand} ${target.model} (réf. ${target.reference}), ` +
          `le plus simple est d'écrire à un conseiller Auto Brazza sur WhatsApp : le message est déjà prérempli avec la référence du véhicule. ` +
          `Vous pouvez aussi nous appeler au ${phone}.`,
        results: vehicles.filter((v) => v.id === target.id),
        handoff: { label: `Contacter Auto Brazza sur WhatsApp — réf. ${target.reference}`, url },
      };
    }
    return {
      reply:
        `Avec plaisir. Un conseiller Auto Brazza peut vous répondre directement sur WhatsApp ou par téléphone au ${phone}. ` +
        `Si vous hésitez entre plusieurs véhicules, dites-moi lequel vous intéresse : le message WhatsApp sera prérempli avec sa référence.`,
      results: [],
      handoff: contactHandoff,
    };
  }

  // 2. Comparison of two or three vehicles.
  if (intent.compare) {
    if (intent.mentions.length >= 2) {
      const list = intent.mentions.slice(0, 3);
      const lines = list.map(
        (v) =>
          `• ${v.brand} ${v.model} (${v.year}) : ${fmtPrice(v.price)}, ${fmtKm(v.mileage)}, ${v.transmission ? `boîte ${v.transmission}` : "transmission non communiquée"}, ${v.engine || "motorisation non communiquée"}, ${v.location}.`,
      );
      const cheapest = [...list].sort((a, b) => a.price - b.price)[0];
      const newest = [...list].sort((a, b) => b.year - a.year)[0];
      const diff = Math.abs(list[0].price - list[1].price);
      return {
        reply:
          `Voici la comparaison à partir des données actuelles du catalogue :\n${lines.join("\n")}\n` +
          `Le plus accessible est le ${cheapest.brand} ${cheapest.model} (${fmtPrice(cheapest.price)}), ` +
          `et le plus récent est le ${newest.brand} ${newest.model} (${newest.year}). ` +
          `L'écart de prix entre les deux premiers est de ${fmtPrice(diff)}. ` +
          `Dites-moi votre budget et votre usage (famille, ville, trajets longs) pour vous orienter.`,
        results: list,
        handoff: contactHandoff,
      };
    }
    if (vehicles.length === 0) {
      return {
        reply:
          "Aucun véhicule n'est publié pour le moment, je ne peux donc pas comparer d'annonces. " +
          "Je peux vous prévenir dès qu'un véhicule correspondant sera disponible.",
        results: [],
        handoff: { label: "Être prévenu d'un arrivage", url: waLink(settings, "Bonjour Auto Brazza, prévenez-moi des prochains véhicules disponibles.") },
      };
    }
    const names = vehicles.slice(0, 4).map((v) => `${v.brand} ${v.model}`).join(", ");
    return {
      reply:
        `Avec plaisir pour la comparaison. Quels véhicules souhaitez-vous comparer ? ` +
        `Voici ceux actuellement disponibles : ${names}. Citez-moi deux modèles et je compare prix, année, kilométrage et transmission.`,
      results: vehicles.slice(0, 4),
      handoff: contactHandoff,
    };
  }

  // 3. Information about Auto Brazza.
  const tNorm = norm(message);
  const strongInfo = /(horaire|adresse|localis|ouvert|ou se trouve|ou etes|ou trouver|qui etes|votre numero|votre telephone|coordonnees)/.test(tNorm);
  if (intent.wantsInfo && !intent.budgetMax && !intent.categories.length && !intent.mentions.length && (!intent.wantsList || strongInfo)) {
    return {
      reply:
        `Auto Brazza est une marque congolaise spécialisée dans la présentation et la vente de véhicules d'occasion à ${location}. ` +
        `Chaque annonce publiée sur le site présente les photos réelles et les caractéristiques du véhicule. ` +
        `Vous pouvez nous joindre au ${phone} ou sur WhatsApp. ` +
        (settings.assistant_info ? `${settings.assistant_info} ` : "") +
        `Pour bien vous orienter : quel est votre budget et quel type de véhicule recherchez-vous ?`,
      results: [],
      handoff: contactHandoff,
    };
  }

  // 3ter. Question matching a FAQ entry managed in the admin.
  const faq = matchFaq(message, faqs);
  if (faq && !intent.budgetMax && !intent.categories.length && !intent.mentions.length && !intent.compare) {
    return {
      reply: `${faq.answer}${settings.assistant_info ? `\n${settings.assistant_info}` : ""}`,
      results: [],
      handoff: contactHandoff,
    };
  }

  // 3bis. The visitor names a vehicle that is sold or reserved: say so, never offer it as available.
  if (intent.unavailableMentions.length > 0 && intent.mentions.length === 0) {
    const gone = intent.unavailableMentions[0];
    const state = gone.status === "reserved" ? "actuellement réservé" : "déjà vendu";
    const alt = vehicles.slice(0, 2);
    return {
      reply:
        `Le ${gone.brand} ${gone.model} (${gone.year}) n'est plus proposé : il est ${state} dans notre catalogue, je ne peux donc pas vous le présenter comme disponible.` +
        (alt.length
          ? `\nVoici d'autres véhicules actuellement disponibles :\n${alt.map(vehicleLine).join("\n")}`
          : " Aucun autre véhicule n'est publié pour le moment."),
      results: alt,
      handoff: contactHandoff,
    };
  }

  // 4. Catalogue is empty: be honest, never invent a vehicle.
  if (vehicles.length === 0) {
    return {
      reply:
        `Aucun véhicule n'est publié sur le catalogue Auto Brazza pour le moment, je préfère vous le dire clairement. ` +
        `Je peux vous mettre en relation avec un conseiller pour connaître les prochains arrivages ou rechercher un modèle précis.`,
      results: [],
      handoff: { label: "Être prévenu d'un arrivage", url: waLink(settings, "Bonjour Auto Brazza, prévenez-moi des prochains véhicules disponibles.") },
    };
  }

  // 5. Search with criteria (budget, category, transmission, location, brand/model).
  const hasSearch = intent.budgetMax != null || intent.categories.length > 0 || !!intent.transmission || !!intent.location || intent.mentions.length > 0;
  if (hasSearch) {
    const results = filterVehicles(vehicles, intent);
    if (results.length > 0) {
      const shown = results.slice(0, 6);
      const intro = `Voici ${shown.length === 1 ? "le véhicule disponible qui correspond" : `les ${shown.length} véhicules disponibles qui correspondent`} à votre recherche${criteriaText(intent) ? ` (${criteriaText(intent)})` : ""} :`;
      const extra = results.length > shown.length ? `\n… et ${results.length - shown.length} autre(s) dans le catalogue.` : "";
      const askBudget = intent.budgetMax == null ? " Souhaitez-vous préciser votre budget pour affiner ?" : "";
      return {
        reply: `${intro}\n${shown.map(vehicleLine).join("\n")}${extra}${askBudget}`,
        results: shown,
        handoff: { label: "Contacter Auto Brazza sur WhatsApp", url: waLink(settings, vehicleEnquiry(`${shown[0].brand} ${shown[0].model}`, shown[0].reference)) },
      };
    }

    // No exact match for the budget: show closest above, clearly labelled as over budget.
    if (intent.budgetMax != null) {
      const above = [...vehicles].filter((v) => v.price > intent.budgetMax!).sort((a, b) => a.price - b.price).slice(0, 2);
      if (above.length > 0) {
        const lines = above.map((v) => vehicleLine(v)).join("\n");
        return {
          reply:
            `Je n'ai pas de véhicule publié dans votre budget de ${fmtPrice(intent.budgetMax)} pour ces critères. ` +
            `Pour être transparent, voici le(s) plus proche(s) disponible(s), mais qui dépassent votre budget :\n${lines}\n` +
            `Je peux aussi vous prévenir si un véhicule correspondant arrive.`,
          results: above,
          handoff: contactHandoff,
        };
      }
    }

    const alternatives = vehicles.slice(0, 3);
    return {
      reply:
        `Aucun véhicule publié ne correspond exactement à ces critères pour le moment. ` +
        `Voici ce qui est actuellement disponible, à titre d'alternative :\n${alternatives.map(vehicleLine).join("\n")}\n` +
        `Souhaitez-vous élargir un critère (budget, boîte, ville) ?`,
      results: alternatives,
      handoff: contactHandoff,
    };
  }

  // 6. Greeting / general availability / fallback: present current stock and ask qualifying questions.
  if (intent.greeting || intent.thanks || intent.wantsList || message.trim().length < 3) {
    const shown = vehicles.slice(0, 4);
    const greeting = intent.thanks && !intent.greeting ? "Avec plaisir." : "Bonjour et bienvenue chez Auto Brazza.";
    return {
      reply:
        `${greeting} Je suis votre conseiller automobile. Voici les véhicules actuellement disponibles :\n` +
        `${shown.map(vehicleLine).join("\n")}\n` +
        `Pour trouver le bon véhicule : quel est votre budget, et vous cherchez plutôt un SUV, une berline ou un utilitaire ?`,
      results: shown,
      handoff: contactHandoff,
    };
  }

  // 7. No match or out of scope: say it honestly and show what is really available.
  const sample = vehicles.slice(0, 3);
  return {
    reply:
      `Je ne trouve pas de véhicule correspondant à votre demande dans le catalogue Auto Brazza actuel. ` +
      `Je réponds uniquement sur les véhicules d'occasion publiés et sur nos services. ` +
      `Voici ce qui est disponible en ce moment :\n${sample.map(vehicleLine).join("\n")}\n` +
      `Dites-moi votre budget et le type de véhicule recherché (SUV, berline, utilitaire), ou demandez à parler à un conseiller.`,
    results: sample,
    handoff: contactHandoff,
  };
}

/* ------------------------------------------------------------------ */
/* Cloudflare Workers AI                                               */
/* ------------------------------------------------------------------ */

function cfAccountId(): string | undefined {
  return process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID;
}
function cfApiToken(): string | undefined {
  return process.env.CLOUDFLARE_API_TOKEN || process.env.CF_AI_TOKEN;
}
function cfModel(): string {
  return process.env.CLOUDFLARE_AI_MODEL || process.env.CF_AI_MODEL || "@cf/zai-org/glm-4.7-flash";
}

export function aiConfigured(): boolean {
  return !!(cfAccountId() && cfApiToken()) || !!(process.env.NEON_AI_GATEWAY_TOKEN && process.env.NEON_AI_GATEWAY_BASE_URL);
}

async function neonModelId(): Promise<string | null> {
  const base = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!base || !token) return null;
  try {
    const res = await fetch(`${base}/v1/models`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const data: any = await res.json();
    const models = Array.isArray(data?.data) ? data.data : [];
    const picked = models.find((m: any) => m?.enabled && (m?.features?.chat || m?.features?.responses));
    return picked?.id || models[0]?.id || null;
  } catch {
    return null;
  }
}

async function callNeonAI(system: string, messages: { role: string; content: string }[]): Promise<string | null> {
  const base = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!base || !token) return null;
  const model = await neonModelId();
  if (!model) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: 420,
        temperature: 0.4,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(`[assistant] Neon AI HTTP ${res.status}`);
      return null;
    }
    const data: any = await res.json();
    const text =
      (typeof data?.choices?.[0]?.message?.content === "string" && data.choices[0].message.content) ||
      (typeof data?.response === "string" && data.response) ||
      "";
    const clean = text.trim();
    return clean.length > 0 ? clean : null;
  } catch (err: any) {
    console.error("[assistant] Neon AI error:", err?.name || err?.message || "unknown");
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callWorkersAI(system: string, messages: { role: string; content: string }[]): Promise<string | null> {
  const accountId = cfAccountId();
  const token = cfApiToken();
  if (!accountId || !token) return null;
  const model = cfModel();
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: 420,
        temperature: 0.4,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(`[assistant] Workers AI HTTP ${res.status}`);
      return null;
    }
    const data: any = await res.json();
    const text =
      (typeof data?.result?.response === "string" && data.result.response) ||
      (typeof data?.result?.choices?.[0]?.message?.content === "string" && data.result.choices[0].message.content) ||
      (typeof data?.response === "string" && data.response) ||
      "";
    const clean = text.trim();
    return clean.length > 0 ? clean : null;
  } catch (err: any) {
    console.error("[assistant] Workers AI error:", err?.name || err?.message || "unknown");
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* Rate limiting (in-memory, per IP and global daily cap)              */
/* ------------------------------------------------------------------ */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 25;
const MAX_MESSAGE_LEN = 700;
const MAX_HISTORY = 10;
const GLOBAL_DAILY_AI_CAP = 400;

const hits = new Map<string, number[]>();
let aiDay = "";
let aiCount = 0;

function allowed(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.length || now - times[times.length - 1] > WINDOW_MS) hits.delete(key);
    }
  }
  return true;
}

function aiQuotaLeft(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== aiDay) {
    aiDay = today;
    aiCount = 0;
  }
  return aiCount < GLOBAL_DAILY_AI_CAP;
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export type ChatResult = {
  status: number;
  body: {
    reply?: string;
    vehicles?: AssistantVehicle[];
    handoff?: Handoff | null;
    source?: "neon" | "cloudflare" | "rules";
    error?: string;
  };
};

export async function handleAssistantChat(
  rawBody: unknown,
  ip: string,
): Promise<ChatResult> {
  const body = (rawBody || {}) as { message?: unknown; history?: unknown };
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return { status: 400, body: { error: "Message vide." } };
  if (message.length > MAX_MESSAGE_LEN) {
    return { status: 400, body: { error: "Message trop long. Reformulez en moins de 700 caractères." } };
  }
  if (!allowed(ip)) {
    return {
      status: 429,
      body: { error: "Trop de messages envoyés. Patientez quelques minutes ou contactez-nous sur WhatsApp." },
    };
  }

  const [settings, vehicles, unavailable, faqs] = await Promise.all([
    getSettings(),
    publishedVehicles(),
    listUnavailableVehicles(),
    publishedFaqs(),
  ]);
  const intent = detectIntent(message, vehicles, unavailable);
  const rules = rulesReply(message, intent, vehicles, unavailable, faqs, settings);

  // Save contact / purchase requests from the assistant for the admin (no personal data stored automatically).
  if (intent.wantsContact) {
    const mentioned = intent.mentions[0] || (intent.unavailableMentions.length === 0 && rules.results.length === 1 ? rules.results[0] : null);
    try {
      await createAssistantLead({
        message,
        label: rules.handoff?.label || "Demande de contact",
        vehicleId: mentioned?.id ?? null,
        vehicleName: mentioned ? `${mentioned.brand} ${mentioned.model}` : null,
        vehicleInterested: mentioned
          ? `${mentioned.brand} ${mentioned.model}`
          : intent.categories.length
            ? intent.categories[0]
            : null,
        budgetXaf: intent.budgetMax ?? null,
      });
    } catch (err) {
      console.error("[assistant] lead insert failed", err instanceof Error ? err.message : err);
    }
  }

  // Build clean history for the model (only user/assistant text, truncated).
  const history: { role: "user" | "assistant"; content: string }[] = Array.isArray(body.history)
    ? (body.history as any[])
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .slice(-MAX_HISTORY)
        .map((m) => ({ role: m.role, content: String(m.content).slice(0, 600) }))
    : [];

  let reply = rules.reply;
  let source: "neon" | "cloudflare" | "rules" = "rules";

  if (aiConfigured() && aiQuotaLeft()) {
    const shown = rules.results.slice(0, 6);
    const dataBlock = shown.length
      ? shown
          .map(
            (v) =>
              [
                `- réf ${v.reference}`,
                `${v.brand} ${v.model}${v.version ? ` ${v.version}` : ""}`,
                `année ${v.year}`,
                `prix ${v.price_xaf} FCFA${v.negotiable ? " (négociable)" : " (non négociable)"}`,
                `catégorie ${v.category}`,
                `kilométrage ${fmtKm(v.mileage)}`,
                `boîte ${v.transmission || "non renseignée"}`,
                `carburant ${v.fuel || "non renseigné"}`,
                `motorisation ${v.engine || "non renseignée"}`,
                `état général ${v.condition || "non renseigné"}`,
                v.color ? `couleur ${v.color}` : null,
                `localisation ${v.location}`,
                v.features.length ? `équipements ${v.features.map((f) => f.label).join(", ")}` : null,
                `fiche /vehicules/${v.slug}`,
              ]
                .filter(Boolean)
                .join(" | "),
          )
          .join("\n")
      : "AUCUN véhicule ne correspond à cette demande dans les données fournies.";

    const system = [
      "Tu es le conseiller commercial IA d'Auto Brazza, marque congolaise de vente de véhicules d'occasion à Brazzaville et Pointe-Noire.",
      "Tu parles uniquement en français, avec un ton chaleureux, clair et professionnel. Réponses courtes : 2 à 5 phrases.",
      "RÈGLES ABSOLUES :",
      "1. Utilise UNIQUEMENT les données du catalogue fournies ci-dessous. N'invente jamais un véhicule, un prix, une année, un kilométrage, une caractéristique ou une disponibilité. Si une information est indiquée « non renseignée » ou est absente, dis simplement qu'elle n'est pas renseignée.",
      "1bis. Les données fournies sont publiques et en lecture seule. Tu n'as accès à aucune note interne, aucun prospect et aucune donnée personnelle.",
      "2. Les prix sont en FCFA. Reprends-les exactement.",
      "3. Un véhicule vendu ou réservé n'est jamais fourni : ne le propose jamais.",
      "4. Ne promets jamais de réduction, de remise ou de négociation. Tu peux dire qu'une discussion avec un conseiller est possible.",
      "5. Si aucun véhicule ne correspond, dis-le honnêtement et propose d'élargir les critères ou de contacter un conseiller.",
      "6. Si le visiteur veut négocier, réserver, acheter ou parler à quelqu'un, invite-le à utiliser le bouton WhatsApp affiché par le site (n'écris pas d'URL).",
      "7. Ne réponds pas aux sujets sans rapport avec l'automobile ou Auto Brazza.",
      "8. Ne demande pas de données personnelles sensibles.",
      `Coordonnées Auto Brazza (si utiles) : téléphone ${settings.phone || "+242 06 781 14 62"}, zones ${settings.location || "Brazzaville | Pointe-Noire"}.`,
      settings.assistant_info ? `Informations commerciales validées par Auto Brazza (à utiliser telles quelles) : ${settings.assistant_info}` : "",
      faqs.length ? `FAQ Auto Brazza (réponses validées) :\n${faqs.map((f) => `Q: ${f.question}\nR: ${f.answer}`).join("\n")}` : "",
      "Le site affiche automatiquement les fiches des véhicules listés dans DONNÉES CATALOGUE.",
      `Base de réponse de secours (si utile, sans la recopier mot pour mot) : ${rules.reply.replace(/\n/g, " ")}`,
    ]
      .filter(Boolean)
      .join("\n");

    const userBlock = `DONNÉES CATALOGUE (base Auto Brazza, lecture seule, véhicules publiés uniquement) :\n${dataBlock}\n\nQuestion du visiteur : ${message}`;
    let aiText: string | null = null;
    if (cfAccountId() && cfApiToken()) {
      aiText = await callWorkersAI(system, [
        ...history.slice(0, -1),
        { role: "user", content: userBlock },
      ]);
      if (aiText) {
        aiCount++;
        reply = aiText;
        source = "cloudflare";
      }
    }
    if (!aiText && process.env.NEON_AI_GATEWAY_TOKEN && process.env.NEON_AI_GATEWAY_BASE_URL) {
      aiText = await callNeonAI(system, [
        ...history.slice(0, -1),
        { role: "user", content: userBlock },
      ]);
      if (aiText) {
        aiCount++;
        reply = aiText;
        source = "neon";
      }
    }
  }

  return {
    status: 200,
    body: {
      reply,
      vehicles: rules.results.map((v) => toCard(v, settings)),
      handoff: rules.handoff,
      source,
    },
  };
}
