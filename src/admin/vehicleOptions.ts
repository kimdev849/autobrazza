// Listes d'aide à la saisie pour le formulaire véhicule.
// Tous les champs restent libres : l'administrateur peut saisir une valeur absente.

export const BRAND_MODELS: Record<string, string[]> = {
  Toyota: ["Corolla", "RAV4", "Land Cruiser", "Hilux", "Yaris", "Camry", "Fortuner", "Prado", "Avensis", "Auris", "Highlander", "Coaster", "Hiace"],
  Hyundai: ["Tucson", "Santa Fe", "ix35", "Creta", "Accent", "Elantra", "Sonata", "i10", "i20", "H1", "Staria"],
  Kia: ["Sportage", "Sorento", "Rio", "Picanto", "Cerato", "Seltos", "K5", "Carnival", "Soul"],
  Nissan: ["Qashqai", "X-Trail", "Navara", "Patrol", "Juke", "Almera", "Livina", "Sunny", "Teana", "Frontier"],
  Mitsubishi: ["Pajero", "L200", "Outlander", "Lancer", "ASX", "Eclipse Cross", "Montero"],
  Suzuki: ["Vitara", "Grand Vitara", "Swift", "Jimny", "SX4", "Ertiga", "Baleno"],
  Honda: ["CR-V", "Civic", "Accord", "HR-V", "Pilot", "Jazz"],
  Ford: ["Ranger", "Everest", "Explorer", "Focus", "Fiesta", "Edge", "Escape", "Transit"],
  Chevrolet: ["Captiva", "Trailblazer", "Cruze", "Aveo", "Spark", "Silverado"],
  "Mercedes-Benz": ["Classe C", "Classe E", "Classe S", "GLC", "GLE", "CLA", "Vito", "Sprinter", "Classe A"],
  BMW: ["Série 3", "Série 5", "Série 7", "X1", "X3", "X5", "X6"],
  Audi: ["A3", "A4", "A6", "Q3", "Q5", "Q7"],
  Volkswagen: ["Tiguan", "Touareg", "Golf", "Polo", "Passat", "Caddy", "Amarok", "T-Roc"],
  Peugeot: ["3008", "5008", "2008", "308", "508", "Partner", "Boxer", "Expert"],
  Renault: ["Duster", "Clio", "Megane", "Koleos", "Captur", "Kangoo", "Master", "Logan"],
  Citroën: ["C3", "C4", "C5 Aircross", "Berlingo", "Jumpy"],
  Dacia: ["Duster", "Sandero", "Logan", "Jogger", "Spring"],
  Jeep: ["Wrangler", "Grand Cherokee", "Compass", "Renegade", "Cherokee"],
  "Land Rover": ["Defender", "Discovery", "Range Rover", "Range Rover Sport", "Freelander"],
  Lexus: ["RX", "NX", "LX", "ES", "GX"],
  Mazda: ["CX-5", "CX-9", "Mazda3", "Mazda6", "BT-50"],
  Isuzu: ["D-Max", "MU-X", "Trooper"],
  Chery: ["Tiggo 4", "Tiggo 5", "Tiggo 7", "Tiggo 8", "Arrizo 5"],
  Haval: ["H6", "Jolion", "H9", "Dargo"],
  Geely: ["Coolray", "Azkarra", "Emgrand", "Okavango"],
  BYD: ["Atto 3", "Han", "Tang", "Dolphin", "Song"],
  Changan: ["CS35", "CS55", "CS75", "Eado", "Hunter"],
  GWM: ["P300", "Poer", "Haval H6"],
  Foton: ["Tunland", "View", "Gratour"],
  JAC: ["T6", "T8", "JS3", "JS4"],
  DFM: ["Rich", "AX7", "S50"],
  Sinotruk: ["Howo", "VGV"],
};

export const BRANDS = Object.keys(BRAND_MODELS);

export const BODY_TYPES = ["SUV", "Berline", "Citadine", "Pick-up", "4x4", "Utilitaire", "Monospace", "Break", "Coupé"];

export const FUELS = ["Essence", "Diesel", "Hybride", "Électrique", "GPL"];

export const TRANSMISSIONS = [
  { value: "automatic", label: "Automatique" },
  { value: "manual", label: "Manuelle" },
];

export const COLORS = ["Blanc", "Noir", "Gris", "Argent", "Bleu", "Rouge", "Marron", "Beige", "Vert", "Jaune", "Orange"];

export const CONDITIONS = ["Neuf", "Très bon état", "Bon état", "État moyen", "À rénover"];

export const DRIVETRAINS = ["Traction avant", "Propulsion", "4x4", "4x2"];

export const ORIGINS = ["Dubaï", "Europe", "Japon", "Chine", "Corée du Sud", "États-Unis", "Afrique du Sud"];

export const DOORS = ["2", "3", "4", "5"];

export const SEATS = ["2", "3", "4", "5", "6", "7", "8", "9", "12", "15"];

export const EQUIPMENT_SUGGESTIONS = [
  "Climatisation",
  "Caméra de recul",
  "Capteurs de stationnement",
  "Bluetooth",
  "GPS",
  "Apple CarPlay / Android Auto",
  "Sièges cuir",
  "Sièges chauffants",
  "Direction assistée",
  "Vitres électriques",
  "Rétroviseurs électriques",
  "Airbags",
  "ABS",
  "Régulateur de vitesse",
  "Jantes alliage",
  "Toit ouvrant",
  "Démarrage sans clé",
  "Écran tactile",
];

export function yearsList(): number[] {
  const current = new Date().getFullYear();
  const max = Math.max(2027, current + 2);
  const out: number[] = [];
  for (let y = max; y >= 1990; y--) out.push(y);
  return out;
}

export function modelsForBrand(brand: string): string[] {
  if (!brand) return [];
  const exact = BRAND_MODELS[brand];
  if (exact) return exact;
  const key = Object.keys(BRAND_MODELS).find((b) => b.toLowerCase() === brand.trim().toLowerCase());
  return key ? BRAND_MODELS[key] : [];
}
