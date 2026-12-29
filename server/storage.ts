import { mkdirSync, writeFileSync, unlinkSync, existsSync, readFileSync } from "fs";
import path from "path";

/**
 * Stockage des photos véhicules.
 * - Production / Supabase : bucket public `SUPABASE_BUCKET` (défaut `vehicles`) via l'API Storage,
 *   avec la clé service_role utilisée UNIQUEMENT côté serveur.
 * - Développement local sans Supabase : dossier `server/uploads` (jamais utilisé en production).
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = process.env.SUPABASE_BUCKET || "vehicles";
const LOCAL_DIR = path.join(process.cwd(), "server", "uploads");

export type StorageMode = "supabase" | "local";

const mode: StorageMode = SUPABASE_URL && SERVICE_KEY ? "supabase" : "local";
if (mode === "local" && process.env.NODE_ENV === "production") {
  throw new Error(
    "Stockage non configuré : renseignez SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY et SUPABASE_BUCKET en production.",
  );
}

export function storageMode(): StorageMode {
  return mode;
}

export function storageBucket(): string {
  return BUCKET;
}

function safeLocalPath(storagePath: string): string {
  const clean = storagePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (clean.includes("..")) throw new Error("Chemin de stockage invalide");
  const full = path.resolve(LOCAL_DIR, clean);
  if (!full.startsWith(path.resolve(LOCAL_DIR))) throw new Error("Chemin de stockage invalide");
  return full;
}

export async function putObject(storagePath: string, bytes: Uint8Array, contentType: string): Promise<void> {
  if (mode === "supabase") {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(BUCKET)}/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SERVICE_KEY}`,
        apikey: SERVICE_KEY,
        "Content-Type": contentType,
        "x-upsert": "true",
        "cache-control": "31536000",
      },
      body: bytes,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Supabase Storage upload échoué (${res.status}) ${detail.slice(0, 200)}`);
    }
    return;
  }
  const full = safeLocalPath(storagePath);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, Buffer.from(bytes));
}

export async function removeObject(storagePath: string): Promise<void> {
  if (!storagePath) return;
  if (mode === "supabase") {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(BUCKET)}/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY },
    });
    if (!res.ok && res.status !== 404) {
      console.error(`[storage] suppression échouée (${res.status}) pour ${storagePath}`);
    }
    return;
  }
  const full = safeLocalPath(storagePath);
  if (existsSync(full)) {
    try {
      unlinkSync(full);
    } catch {
      /* fichier déjà absent */
    }
  }
}

export function publicUrl(storagePath: string): string {
  if (mode === "supabase") {
    return `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(BUCKET)}/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
  }
  return `/uploads/${storagePath}`;
}

/** Lecture locale uniquement (dev sans Supabase). */
export function readLocalObject(storagePath: string): Buffer | null {
  if (mode !== "local") return null;
  const full = safeLocalPath(storagePath);
  if (!existsSync(full)) return null;
  return readFileSync(full);
}

// Validation des images
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function validateImage(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES[file.type]) return "Format non accepté. Utilisez une image JPEG, PNG ou WebP.";
  if (file.size > MAX_IMAGE_BYTES) return "Image trop lourde (5 Mo maximum).";
  if (file.size === 0) return "Fichier vide.";
  return null;
}
