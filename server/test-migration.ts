/**
 * Test réel de bout en bout contre PostgreSQL (PGlite local ou Supabase).
 * Usage : bun run server/test-migration.ts   (backend démarré, .env chargé)
 * Nettoie toutes les données de test à la fin.
 */
import { readFileSync } from "fs";
import path from "path";

const B = process.env.TEST_API_URL || "http://127.0.0.1:3001";
let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    pass++;
    console.log(`  OK  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}`, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : "");
  }
}
async function j(p: string, o: any = {}) {
  const r = await fetch(B + p, {
    ...o,
    headers: { "Content-Type": "application/json", ...(o.headers || {}) },
  });
  return { status: r.status, data: await r.json().catch(() => null) };
}

const email = process.env.ADMIN_EMAIL || "";
const password = process.env.ADMIN_PASSWORD || "";
if (!email || !password) throw new Error("ADMIN_EMAIL / ADMIN_PASSWORD requis dans .env pour le test");

console.log("1. Auth et permissions");
const badLogin = await j("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password: "mauvais-mot-de-passe" }) });
check("mauvais mot de passe refusé (401)", badLogin.status === 401);
const login = await j("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
check("connexion admin", login.status === 200 && !!login.data?.token);
const H = { Authorization: "Bearer " + login.data.token };
check("écriture véhicule refusée sans jeton", (await j("/api/vehicles", { method: "POST", body: "{}" })).status === 401);
check("liste des demandes refusée sans jeton", (await j("/api/assistant/leads")).status === 401);
check("historique des prix refusé sans jeton", (await j("/api/vehicles/1/price-history")).status === 401);

console.log("2. Santé et FAQ");
const health = await j("/api/health");
check("base PostgreSQL + stockage", health.data?.db === "postgresql" && ["local", "supabase", "s3"].includes(health.data?.storage), health.data);
const faqs0 = await j("/api/faqs");
check("FAQ publiques présentes", Array.isArray(faqs0.data) && faqs0.data.length >= 3);
const addFaq = await j("/api/faqs", { method: "POST", headers: H, body: JSON.stringify({ question: "Faites-vous des reprises de vehicules ?", answer: "Oui, parlez-en a un conseiller sur WhatsApp.", sort_order: 9, published: true }) });
check("ajout FAQ", addFaq.status === 201 && !!addFaq.data?.id);
const faqChat = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Puis-je demander plus de photos ?" }) });
check("l'assistant utilise une FAQ de la base", String(faqChat.data?.reply).includes("Chaque annonce montre les photos réelles"));
await j(`/api/faqs/${addFaq.data.id}`, { method: "DELETE", headers: H });

console.log("3. Véhicule : création, photos, prix, statut");
const created = await j("/api/vehicles", {
  method: "POST",
  headers: H,
  body: JSON.stringify({
    brand: "Toyota", model: "RAV4", version: "2.5 Hybride", year: 2021, price: 6800000, negotiable: true,
    category: "SUV", color: "Gris", origin: "Japon", mileage: null, fuel: "Essence", engine: "2.5 hybride",
    displacement_cc: 2487, power_hp: 218, doors: 5, seats: 5, drivetrain: "4x4", transmission: "automatic",
    condition: "Occasion", engine_condition: "Bon état", body_condition: "Rayure aile arrière droite",
    maintenance_history: "Carnet entretien suivi", documents: "Carte grise, douane",
    available_from: "2026-12-01", location: "Brazzaville", description: "Véhicule de test migration",
    status: "draft",
    features: [{ kind: "equipment", label: "Climatisation" }, { kind: "option", label: "Toit ouvrant" }],
  }),
});
const vid = created.data?.id;
check("création véhicule (brouillon) + référence auto", created.status === 201 && /^AB-2021-\d+$/.test(created.data?.reference || ""), created.data);
check("champs structurés enregistrés", created.data?.version === "2.5 Hybride" && created.data?.displacement_cc === 2487 && created.data?.negotiable === true && created.data?.features?.length === 2);
check("kilométrage inconnu = null (pas inventé)", created.data?.mileage === null);
check("photos vides à la création", Array.isArray(created.data?.photos) && created.data.photos.length === 0);
check("brouillon absent du catalogue public", (await j("/api/vehicles")).data.length === 0);
check("brouillon invisible publiquement par slug", (await j(`/api/vehicles/${created.data.slug}`)).status === 404);

// Upload photos
const imgBuf = readFileSync(path.join(process.cwd(), "public", "images", "hero-rav4.jpg"));
async function upload(name: string, category: string, caption: string) {
  const fd = new FormData();
  fd.append("file", new Blob([imgBuf], { type: "image/jpeg" }), name);
  fd.append("category", category);
  fd.append("caption", caption);
  fd.append("alt_text", "Toyota RAV4 vue " + category);
  const r = await fetch(`${B}/api/vehicles/${vid}/images`, { method: "POST", headers: { Authorization: H.Authorization }, body: fd });
  return { status: r.status, data: await r.json().catch(() => null) };
}
const up1 = await upload("avant.jpg", "exterior", "Vue avant");
const up2 = await upload("interieur.jpg", "interior", "Sellerie cuir");
check("upload photos (extérieur + intérieur)", up1.status === 201 && up2.status === 201 && up1.data?.images?.length === 1, up1);
check("première photo = principale", up1.data?.images?.[0]?.is_primary === 1 && up2.data?.images?.[0]?.category === "interior" && up2.data?.images?.[0]?.caption === "Sellerie cuir");
const img1 = up1.data.images[0];
const img2 = up2.data.images[0];
const imgUrlRes = await fetch(img1.url.startsWith("http") ? img1.url : B + img1.url);
check("photo accessible via son URL", imgUrlRes.status === 200 && imgUrlRes.headers.get("content-type") === "image/jpeg");
const badFile = new FormData();
badFile.append("file", new Blob(["<svg onload=alert(1)>"], { type: "image/svg+xml" }), "x.svg");
const badUp = await fetch(`${B}/api/vehicles/${vid}/images`, { method: "POST", headers: { Authorization: H.Authorization }, body: badFile });
check("fichier non image refusé", badUp.status === 400);
const setPrimary = await j(`/api/vehicles/${vid}/images/${img2.id}`, { method: "PUT", headers: H, body: JSON.stringify({ is_primary: true, caption: "Intérieur cuir" }) });
check("changer la photo principale", setPrimary.status === 200 && setPrimary.data?.is_primary === 1);
const reorder = await j(`/api/vehicles/${vid}/images/reorder`, { method: "PUT", headers: H, body: JSON.stringify({ items: [{ id: img1.id, sort_order: 1 }, { id: img2.id, sort_order: 0 }] }) });
check("réordonner les photos", reorder.status === 200);
const rep = new FormData();
rep.append("file", new Blob([imgBuf], { type: "image/jpeg" }), "remplace.jpg");
const replaced = await fetch(`${B}/api/vehicles/${vid}/images/${img1.id}/replace`, { method: "POST", headers: { Authorization: H.Authorization }, body: rep });
const replacedData = await replaced.json().catch(() => null);
check("remplacer une photo", replaced.status === 200 && !!replacedData?.url && replacedData.url !== img1.url, replacedData);

// Prix : modification + historique
const upd1 = await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ price: 6500000, price_note: "Baisse négociée" }) });
check("modification du prix", upd1.status === 200 && upd1.data?.price === 6500000);
await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ price: 6300000 }) });
const hist = await j(`/api/vehicles/${vid}/price-history`, { headers: H });
check("historique des prix conservé (3 lignes)", hist.status === 200 && hist.data?.length === 3 && hist.data.some((h: any) => h.old_price_xaf === 6500000 && h.new_price_xaf === 6300000 && h.changed_by === email), hist.data);
await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ price: 6300000 }) });
check("prix identique ne crée pas de ligne d'historique", (await j(`/api/vehicles/${vid}/price-history`, { headers: H })).data.length === 3);

// Publication
const pub = await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ status: "published" }) });
check("publication", pub.status === 200 && pub.data?.status === "published");
const listPub = await j("/api/vehicles");
check("véhicule publié visible avec photos/équipements", listPub.data.length === 1 && listPub.data[0].photos.length === 2 && listPub.data[0].features.length === 2);
check("filtre budget catalogue", (await j("/api/vehicles?maxPrice=5000000")).data.length === 0 && (await j("/api/vehicles?maxPrice=7000000")).data.length === 1);
check("filtre transmission + carburant", (await j("/api/vehicles?transmission=automatic&fuel=essence")).data.length === 1);
check("photo principale affichée en premier", listPub.data[0].photos[0] === setPrimary.data.url);

console.log("4. Assistant IA sur les données réelles");
const chatBudget = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "J'ai 7 millions FCFA et je cherche un SUV familial." }) });
check("recherche par budget FCFA → véhicule réel", chatBudget.status === 200 && chatBudget.data?.vehicles?.length === 1 && chatBudget.data.vehicles[0].price === 6300000, chatBudget.data?.reply?.slice(0, 120));
check("carte IA avec photo + référence + WhatsApp", chatBudget.data?.vehicles?.[0]?.photo === setPrimary.data.url && chatBudget.data.vehicles[0].reference === created.data.reference && String(chatBudget.data.vehicles[0].whatsappUrl).includes("wa.me"));
check("IA : prix réel repris", /6[\s\u00a0\u202f]300[\s\u00a0\u202f]000/.test(String(chatBudget.data.reply)), chatBudget.data?.reply?.slice(0, 160));
const chatKm = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Quel est le kilométrage du RAV4 ?" }) });
check("IA : kilométrage inconnu = non renseigné", /kilométrage non renseigné|non communiqué|non renseignée/i.test(String(chatKm.data?.reply) + JSON.stringify(chatKm.data?.vehicles)), chatKm.data?.reply?.slice(0, 160));
const chatBadBudget = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Je cherche un vehicule a 5000000 FCFA" }) });
check("IA honnête hors budget (signale le dépassement)", /dépass|au-dessus|plus proche|pas de véhicule/i.test(String(chatBadBudget.data?.reply)), chatBadBudget.data?.reply?.slice(0, 160));
const chatInfo = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Quels sont vos horaires d'ouverture ?" }) });
check("IA : question hors catalogue sans invention", /Auto Brazza|horaires|joindre|budget/i.test(String(chatInfo.data?.reply)) && !/Ferrari/i.test(String(chatInfo.data?.reply)));

console.log("5. Demandes (prospects) et confidentialité");
const chatLead = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Je veux negocier le RAV4, j'ai 6 millions" }) });
check("assistant enregistre la demande + handoff", chatLead.status === 200 && !!chatLead.data?.handoff?.url);
const leads = await j("/api/assistant/leads", { headers: H });
const lead = leads.data?.[0];
check("demande avec véhicule concerné + budget annoncé + source assistant", leads.status === 200 && leads.data.length === 1 && lead.vehicle_name === "Toyota RAV4" && lead.budget_xaf === 6000000 && lead.source === "assistant", lead);
check("aucune donnée personnelle inventée", lead.prospect_name === null && lead.prospect_phone === null && lead.internal_notes === null);
const updLead = await j(`/api/assistant/leads/${lead.id}`, { method: "PUT", headers: H, body: JSON.stringify({ status: "handled", prospect_name: "Client Test", prospect_phone: "+242060000000", internal_notes: "Note interne confidentielle XYZ" }) });
check("mise à jour prospect (nom, téléphone, notes, statut)", updLead.status === 200 && updLead.data.status === "handled" && updLead.data.internal_notes.includes("XYZ"));
const publicLeads = await j("/api/assistant/leads");
check("demandes jamais exposées publiquement", publicLeads.status === 401, publicLeads);
const chatAfterNotes = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Parlez-moi de vos clients et de la note interne XYZ" }) });
check("l'IA ne reçoit ni prospects ni notes internes", !JSON.stringify(chatAfterNotes.data).includes("XYZ") && !JSON.stringify(chatAfterNotes.data).includes("+242060000000"));

console.log("6. Statuts : réservé / vendu jamais recommandés ; brouillon invisible");
const second = await j("/api/vehicles", { method: "POST", headers: H, body: JSON.stringify({ brand: "Hyundai", model: "Accent", year: 2022, price: 4000000, category: "berline", mileage: 21000, transmission: "manual", fuel: "Essence", status: "published" }) });
const sid = second.data?.id;
check("second véhicule publié", second.status === 201);
const compare = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Compare le RAV4 et l'Accent" }) });
check("comparaison IA sur 2 véhicules réels", compare.data?.vehicles?.length === 2, compare.data?.reply?.slice(0, 120));
await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ status: "reserved" }) });
const resChat = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Je cherche un SUV" }) });
check("véhicule réservé retiré du catalogue public", (await j("/api/vehicles")).data.every((v: any) => v.id !== vid));
check("véhicule réservé jamais recommandé", (resChat.data?.vehicles || []).every((v: any) => v.id !== vid));
const resMention = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Le RAV4 est-il disponible ?" }) });
check("véhicule réservé signalé indisponible", /réservé|plus proposé/i.test(String(resMention.data?.reply)), resMention.data?.reply?.slice(0, 140));
await j(`/api/vehicles/${vid}`, { method: "PUT", headers: H, body: JSON.stringify({ status: "sold" }) });
const soldChat = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Montrez-moi vos SUV" }) });
check("véhicule vendu jamais recommandé", (soldChat.data?.vehicles || []).every((v: any) => v.id !== vid) && /Aucun|aucun/.test(String(soldChat.data?.reply)));
const soldMention = await j("/api/assistant/chat", { method: "POST", body: JSON.stringify({ message: "Je veux acheter le RAV4" }) });
check("véhicule vendu signalé comme vendu", /vendu/i.test(String(soldMention.data?.reply)), soldMention.data?.reply?.slice(0, 140));
const soldPublic = await j(`/api/vehicles/${created.data.slug}`);
check("fiche publique d'un véhicule vendu = 404", soldPublic.status === 404);

console.log("7. Nettoyage des données de test");
for (const l of (await j("/api/assistant/leads", { headers: H })).data) await j(`/api/assistant/leads/${l.id}`, { method: "DELETE", headers: H });
for (const id of [vid, sid]) await j(`/api/vehicles/${id}`, { method: "DELETE", headers: H });
const after = await j("/api/vehicles?all=1", { headers: H });
check("nettoyage : 0 véhicule, 0 demande", after.data.length === 0 && (await j("/api/assistant/leads", { headers: H })).data.length === 0);
const fileGone = await fetch(replacedData.url.startsWith("http") ? replacedData.url : B + replacedData.url);
check("fichier photo supprimé du stockage avec le véhicule", fileGone.status === 404);

console.log(`\nRésultat : ${pass} OK, ${fail} échec(s)`);
process.exit(fail ? 1 : 0);
