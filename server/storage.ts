import { mkdirSync, writeFileSync, unlinkSync, existsSync, readFileSync } from "fs";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

/**
 * Stockage des photos véhicules.
 * - Production / Neon Object Storage : bucket S3-compatible (variables AWS_*).
 * - Production / Supabase : bucket public `SUPABASE_BUCKET`.
 * - Développement local sans service externe : dossier `server/uploads`.
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "vehicles";

const AWS_ENDPOINT = (process.env.AWS_ENDPOINT_URL_S3 || "").replace(/\/$/, "");
const AWS_REGION = process.env.AWS_REGION || "us-east-2";
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || "";
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY || "";
const NEON_BUCKET = "vehicles";

const LOCAL_DIR = path.join(process.cwd(), "server", "uploads");

export type StorageMode = "supabase" | "s3" | "local";

let mode: StorageMode;
if (SUPABASE_URL && SERVICE_KEY) {
  mode = "supabase";
} else if (AWS_ENDPOINT && AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY) {
  mode = "s3";
} else {
  mode = "local";
}

if (mode === "local" && process.env.NODE_ENV === "production") {
  throw new Error(
    "Stockage non configuré : renseignez SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ou les variables AWS_* (Neon Object Storage) en production.",
  );
}

export function storageMode(): StorageMode {
  return mode;
}

export function storageBucket(): string {
  if (mode === "supabase") return SUPABASE_BUCKET;
  if (mode === "s3") return NEON_BUCKET;
  return "local";
}

const s3Client =
  mode === "s3"
    ? new S3Client({
        region: AWS_REGION,
        endpoint: AWS_ENDPOINT,
        credentials: {
          accessKeyId: AWS_ACCESS_KEY_ID,
          secretAccessKey: AWS_SECRET_ACCESS_KEY,
        },
        forcePathStyle: true,
      })
    : null;

function safeLocalPath(storagePath: string): string {
  const clean = storagePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (clean.includes("..")) throw new Error("Chemin de stockage invalide");
  const full = path.resolve(LOCAL_DIR, clean);
  if (!full.startsWith(path.resolve(LOCAL_DIR))) throw new Error("Chemin de stockage invalide");
  return full;
}

export async function putObject(storagePath: string, bytes: Uint8Array, contentType: string): Promise<void> {
  if (mode === "supabase") {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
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
  if (mode === "s3") {
    await s3Client!.send(
      new PutObjectCommand({
        Bucket: NEON_BUCKET,
        Key: storagePath,
        Body: bytes,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return;
  }
  const full = safeLocalPath(storagePath);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, Buffer.from(bytes));
}

export async function removeObject(storagePath: string): Promise<void> {
  if (!storagePath) return;
  if (mode === "supabase") {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY },
    });
    if (!res.ok && res.status !== 404) {
      console.error(`[storage] suppression échouée (${res.status}) pour ${storagePath}`);
    }
    return;
  }
  if (mode === "s3") {
    try {
      await s3Client!.send(new DeleteObjectCommand({ Bucket: NEON_BUCKET, Key: storagePath }));
    } catch (err) {
      console.error(`[storage] suppression échouée pour ${storagePath}`, err);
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
    return `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(SUPABASE_BUCKET)}/${storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
  }
  if (mode === "s3") {
    return `${AWS_ENDPOINT}/${NEON_BUCKET}/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
  }
  return `/uploads/${storagePath}`;
}

export function readLocalObject(storagePath: string): Buffer | null {
  if (mode !== "local") return null;
  const full = safeLocalPath(storagePath);
  if (!existsSync(full)) return null;
  return readFileSync(full);
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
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