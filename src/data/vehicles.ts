// Auto Brazza — données des annonces
//
// IMPORTANT : ce fichier ne contient volontairement aucune annonce fictive.
// Ajoutez ici les véhicules réellement disponibles (ou branchez un backend/CMS).
// Ne jamais inventer de caractéristiques : ne renseigner que ce qui est vérifié.
//
// Pour ajouter un véhicule, dupliquez l'objet commenté ci-dessous et remplissez
// les champs avec les informations réelles. Supprimez les champs non disponibles
// (kilométrage, motorisation, etc.) plutôt que de les laisser vides.
//
// export interface Vehicle { ... }  (voir plus bas)
//
// Exemple (à décommenter et compléter avec de vraies données) :
// {
//   id: "1",
//   slug: "toyota-land-cruiser-2018",
//   brand: "Toyota",
//   model: "Land Cruiser",
//   year: 2018,
//   price: 18500000,
//   category: "4x4",
//   mileage: 95000,
//   engine: "4.5 L V8 Diesel",
//   transmission: "Automatique",
//   condition: "Très bon état",
//   location: "Brazzaville",
//   description: "Véhicule disponible à la vente. Contactez-nous pour plus d'informations.",
//   photos: ["/vehicles/land-cruiser-1.jpg"],
//   available: true,
//   has3DModel: false,
// }

export type VehicleCategory = "SUV" | "berline" | "4x4" | "utilitaire";

export interface Vehicle {
  id: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  price: number; // FCFA
  category: VehicleCategory;
  mileage?: number; // km
  engine?: string;
  transmission?: string;
  condition?: string;
  location: string;
  description: string;
  photos: string[];
  available: boolean;
  has3DModel?: boolean;
  model3DPath?: string; // chemin vers un fichier GLB si disponible
  addedAt?: string; // ISO date
}

// Annonces réellement enregistrées.
export const vehicles: Vehicle[] = [];
