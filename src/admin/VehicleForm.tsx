import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { apiGet, apiPost, apiPut, apiDelete, BASE, getToken } from "../lib/api";
import { Icon, PageHeader, Card, StatusBadge, Spinner } from "./ui";
import {
  BRANDS,
  BODY_TYPES,
  FUELS,
  COLORS,
  CONDITIONS,
  DRIVETRAINS,
  ORIGINS,
  DOORS,
  SEATS,
  EQUIPMENT_SUGGESTIONS,
  yearsList,
  modelsForBrand,
} from "./vehicleOptions";

const STATUSES: { value: string; label: string; hint: string; icon: string }[] = [
  { value: "draft", label: "Brouillon", hint: "Visible uniquement dans l'administration.", icon: "shield" },
  { value: "published", label: "Publié", hint: "Visible dans le catalogue public.", icon: "globe" },
  { value: "reserved", label: "Réservé", hint: "Visible avec la mention « Réservé ».", icon: "clock" },
  { value: "sold", label: "Vendu", hint: "Archivé, retiré des véhicules disponibles.", icon: "check" },
];

const IMAGE_CATEGORIES: { value: string; label: string }[] = [
  { value: "exterior", label: "Extérieur" },
  { value: "interior", label: "Intérieur" },
  { value: "engine", label: "Moteur" },
  { value: "other", label: "Autre" },
];

const SECTIONS = [
  { id: "infos", label: "Informations générales", icon: "car" },
  { id: "specs", label: "Caractéristiques", icon: "settings" },
  { id: "price", label: "Prix et disponibilité", icon: "tag" },
  { id: "photos", label: "Photos du véhicule", icon: "image" },
  { id: "equipment", label: "Équipements et options", icon: "sparkle" },
  { id: "publish", label: "Publication de l'annonce", icon: "globe" },
];

const EMPTY_FORM: any = {
  brand: "", model: "", version: "", reference: "", year: new Date().getFullYear(),
  price: "", negotiable: false, category: "SUV", status: "draft", color: "", origin: "",
  mileage: "", transmission_code: "", fuel: "", engine: "", displacement_cc: "", power_hp: "",
  doors: "", seats: "", drivetrain: "", condition: "", engine_condition: "", body_condition: "",
  maintenance_history: "", documents: "", available_from: "", location: "Brazzaville",
  description: "", sort_order: 0, price_note: "",
};

type PhotoItem = {
  key: string;
  id?: number;
  url: string;
  file?: File;
  category: string;
  caption: string;
  alt_text: string;
  is_primary: boolean;
};

const numOrNull = (v: any) => (v === "" || v == null ? null : Number(v));

function validateImageFile(f: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return "Format non accepté (JPEG, PNG ou WebP).";
  if (f.size > 5 * 1024 * 1024) return "Image trop lourde (5 Mo maximum).";
  if (f.size === 0) return "Fichier vide.";
  return null;
}

async function compressImage(file: File, maxDim = 1280, quality = 0.8): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  // Petites images : pas de traitement.
  if (file.size <= 800 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(file); return; }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) { resolve(file); return; }
          const out = new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg", lastModified: Date.now() });
          resolve(out);
        },
        "image/jpeg",
        quality,
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

async function uploadOne(
  vehicleId: number,
  file: File,
  meta: { category: string; caption: string; alt_text: string },
  onProgress?: (pct: number) => void,
): Promise<{ id: number }> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("category", meta.category || "exterior");
  if (meta.caption) fd.append("caption", meta.caption);
  if (meta.alt_text) fd.append("alt_text", meta.alt_text);
  const token = getToken();
  const url = `${BASE}/api/vehicles/${vehicleId}/images`;

  // Réveil du backend Render (service gratuit qui peut s'endormir) avant l'envoi.
  try { await fetch(`${BASE}/api/health`, { method: "GET", cache: "no-store" }); } catch { /* ignore */ }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.timeout = 120000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data: any = {};
      try { data = JSON.parse(xhr.responseText || "{}"); } catch { data = {}; }
      if (xhr.status >= 200 && xhr.status < 300) {
        const img = data?.images?.[0];
        if (img?.id) resolve(img);
        else reject(new Error("Réponse serveur invalide (aucune image confirmée)."));
      } else {
        const msg = data?.error || xhr.statusText || `Erreur HTTP ${xhr.status}`;
        reject(new Error(`${msg} (HTTP ${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Échec réseau (Failed to fetch). Vérifiez la connexion, désactivez un éventuel bloqueur de publicités/extension, puis réessayez. Si le problème persiste, essayez depuis un autre navigateur ou réseau."));
    xhr.ontimeout = () => reject(new Error("Délai d'attente dépassé pendant l'envoi. Réessayez avec une image plus légère."));
    xhr.onabort = () => reject(new Error("Envoi interrompu."));
    xhr.send(fd);
  });
}

async function uploadWithRetry(
  vehicleId: number,
  file: File,
  meta: { category: string; caption: string; alt_text: string },
  retries = 1,
): Promise<{ id: number }> {
  let lastErr: any;
  for (let i = 0; i <= retries; i++) {
    try { return await uploadOne(vehicleId, file, meta); }
    catch (e) { lastErr = e; if (i < retries) await new Promise((r) => setTimeout(r, 800)); }
  }
  throw lastErr;
}

export default function VehicleForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const st = (location.state as any)?.uploadError;
    if (st) setError(st);
  }, [location.state]);
  const [form, setForm] = useState<any>({ ...EMPTY_FORM });
  const [slug, setSlug] = useState("");
  const [features, setFeatures] = useState<{ kind: string; label: string }[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [uploadMeta, setUploadMeta] = useState({ category: "exterior", caption: "", alt_text: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [customFeature, setCustomFeature] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const years = useMemo(() => yearsList(), []);
  const models = useMemo(() => modelsForBrand(form.brand), [form.brand]);

  const loadVehicle = async (vid: string) => {
    const v = await apiGet<any>(`/api/vehicles/${vid}`);
    setForm({
      ...EMPTY_FORM,
      brand: v.brand, model: v.model, version: v.version ?? "", reference: v.reference ?? "",
      year: v.year, price: v.price, negotiable: !!v.negotiable, category: v.category,
      status: v.status, color: v.color ?? "", origin: v.origin ?? "", mileage: v.mileage ?? "",
      transmission_code: v.transmission_code ?? (v.transmission === "Automatique" ? "automatic" : v.transmission === "Manuelle" ? "manual" : ""),
      fuel: v.fuel ?? "", engine: v.engine ?? "", displacement_cc: v.displacement_cc ?? "",
      power_hp: v.power_hp ?? "", doors: v.doors ?? "", seats: v.seats ?? "",
      drivetrain: v.drivetrain ?? "", condition: v.condition ?? "",
      engine_condition: v.engine_condition ?? "", body_condition: v.body_condition ?? "",
      maintenance_history: v.maintenance_history ?? "", documents: v.documents ?? "",
      available_from: v.available_from ?? "", location: v.location ?? "", description: v.description ?? "",
      sort_order: v.sort_order ?? 0, price_note: "",
    });
    setSlug(v.slug || "");
    setFeatures((v.features || []).map((f: any) => ({ kind: f.kind || "equipment", label: f.label })));
    const ordered = [...(v.images || [])].sort(
      (a: any, b: any) => Number(!!b.is_primary) - Number(!!a.is_primary) || (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id,
    );
    setPhotos(
      ordered.map((img: any) => ({
        key: `img-${img.id}`,
        id: img.id,
        url: img.url,
        category: img.category || "other",
        caption: img.caption || "",
        alt_text: img.alt_text || "",
        is_primary: !!img.is_primary,
      })),
    );
    apiGet<any[]>(`/api/vehicles/${vid}/price-history`).then(setHistory).catch(() => setHistory([]));
  };

  useEffect(() => {
    setError("");
    setMsg("");
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setFeatures([]);
      setPhotos([]);
      setHistory([]);
      setSlug("");
      return;
    }
    loadVehicle(id!).catch((e) => setError(e.message));
  }, [id, isEdit]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const scrollTo = (sid: string) => {
    document.getElementById(sid)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* ---------------- Enregistrement du véhicule ---------------- */

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMsg("");
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        price: numOrNull(form.price),
        mileage: numOrNull(form.mileage),
        displacement_cc: numOrNull(form.displacement_cc),
        power_hp: numOrNull(form.power_hp),
        doors: numOrNull(form.doors),
        seats: numOrNull(form.seats),
        sort_order: Number(form.sort_order) || 0,
        available_from: form.available_from || null,
        features: features.filter((f) => f.label.trim() !== ""),
      };
      delete payload.transmission;
      if (isEdit) {
        const updated = await apiPut<any>(`/api/vehicles/${id}`, payload);
        setMsg("Modifications enregistrées.");
        await loadVehicle(String(updated.id));
      } else {
        const created = await apiPost<any>("/api/vehicles", payload);
        const createdId = Number(created.id);
        let uploadError = "";
        if (photos.length > 0) {
          setUploading(true);
          try {
            const uploaded: { id: number; is_primary: boolean }[] = [];
            for (let i = 0; i < photos.length; i++) {
              const p = photos[i];
              if (!p.file) continue;
              setUploadMsg(`Envoi de la photo ${i + 1} sur ${photos.length}…`);
              const compressed = await compressImage(p.file);
              const res = await uploadWithRetry(createdId, compressed, p);
              if (res?.id) uploaded.push({ id: res.id, is_primary: p.is_primary });
            }
            if (uploaded.length > 0) {
              await apiPut(`/api/vehicles/${createdId}/images/reorder`, {
                items: uploaded.map((u, i) => ({ id: u.id, sort_order: i, is_primary: u.is_primary ? true : undefined })),
              });
            }
          } catch (err: any) {
            uploadError = `Véhicule créé, mais l'envoi des photos a échoué : ${err.message}. Les photos déjà envoyées sont conservées ; réessayez depuis la fiche du véhicule.`;
            setError(uploadError);
          } finally {
            setUploading(false);
            setUploadMsg("");
          }
        }
        navigate(`/admin/vehicules/${createdId}`, { replace: true, state: uploadError ? { uploadError } : undefined });
      }
    } catch (err: any) {
      setError(err.message || "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- Photos ---------------- */

  const reloadPhotos = async () => {
    if (!isEdit) return;
    await loadVehicle(String(id));
  };

  const persistOrder = async (items: PhotoItem[]) => {
    if (!isEdit) return;
    await apiPut(`/api/vehicles/${id}/images/reorder`, {
      items: items.map((p, i) => ({ id: p.id, sort_order: i, is_primary: p.is_primary ? true : undefined })),
    });
  };

  const acceptFiles = async (files: File[]) => {
    if (!files.length || uploading) return;
    setError("");
    setMsg("");
    const errs: string[] = [];
    const valid: File[] = [];
    for (const f of files) {
      const err = validateImageFile(f);
      if (err) errs.push(`${f.name} : ${err}`);
      else valid.push(f);
    }
    if (errs.length) setError(errs.join(" "));
    if (!valid.length) return;

    if (isEdit) {
      setUploading(true);
      try {
        for (let i = 0; i < valid.length; i++) {
          setUploadMsg(`Envoi de la photo ${i + 1} sur ${valid.length}…`);
          const compressed = await compressImage(valid[i]);
          await uploadWithRetry(Number(id), compressed, uploadMeta);
        }
        await reloadPhotos();
        setMsg("Photos ajoutées.");
      } catch (err: any) {
        setError(err.message || "Erreur envoi photo");
      } finally {
        setUploading(false);
        setUploadMsg("");
      }
      return;
    }

    const now = Date.now();
    // Compression différée à l'envoi ; on garde le fichier original pour la prévisualisation.
    setPhotos((prev) => [
      ...prev,
      ...valid.map((f, i) => ({
        key: `local-${now}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        url: URL.createObjectURL(f),
        file: f,
        category: uploadMeta.category,
        caption: uploadMeta.caption,
        alt_text: uploadMeta.alt_text,
        is_primary: prev.length === 0 && i === 0,
      })),
    ]);
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    acceptFiles(files);
  };

  const onDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    acceptFiles(files);
  };

  const removePhoto = async (p: PhotoItem) => {
    if (!confirm("Supprimer cette photo ?")) return;
    setError("");
    if (isEdit && p.id) {
      try {
        await apiDelete(`/api/vehicles/${id}/images/${p.id}`);
        await reloadPhotos();
        setMsg("Photo supprimée.");
      } catch (err: any) {
        setError(err.message);
      }
      return;
    }
    if (p.url.startsWith("blob:")) URL.revokeObjectURL(p.url);
    setPhotos((prev) => {
      const next = prev.filter((x) => x.key !== p.key).map((x) => ({ ...x }));
      if (next.length && !next.some((x) => x.is_primary)) next[0].is_primary = true;
      return next;
    });
  };

  const setPrimary = async (p: PhotoItem) => {
    if (p.is_primary) return;
    setError("");
    if (isEdit && p.id) {
      try {
        await apiPut(`/api/vehicles/${id}/images/${p.id}`, { is_primary: true });
        await reloadPhotos();
        setMsg("Photo principale mise à jour.");
      } catch (err: any) {
        setError(err.message);
      }
      return;
    }
    setPhotos((prev) => {
      const target = prev.find((x) => x.key === p.key);
      if (!target) return prev;
      const rest = prev.filter((x) => x.key !== p.key).map((x) => ({ ...x, is_primary: false }));
      return [{ ...target, is_primary: true }, ...rest];
    });
  };

  const movePhoto = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (index <= 0 || target < 1 || target >= photos.length) return;
    const next = photos.map((p, i) => (i === index ? photos[target] : i === target ? photos[index] : p));
    setPhotos(next);
    if (isEdit) {
      try {
        await persistOrder(next);
        setMsg("Ordre des photos enregistré.");
      } catch (err: any) {
        setError(err.message);
        await reloadPhotos();
      }
    }
  };

  const reorderDrag = async (from: number, to: number) => {
    if (from === to || from <= 0 || to <= 0) return;
    const next = [...photos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setPhotos(next);
    if (isEdit) {
      try {
        await persistOrder(next);
        setMsg("Ordre des photos enregistré.");
      } catch (err: any) {
        setError(err.message);
        await reloadPhotos();
      }
    }
  };

  const updatePhotoMeta = async (p: PhotoItem, patch: Partial<PhotoItem>) => {
    setPhotos((prev) => prev.map((x) => (x.key === p.key ? { ...x, ...patch } : x)));
    if (isEdit && p.id && !p.file) {
      try {
        await apiPut(`/api/vehicles/${id}/images/${p.id}`, patch);
      } catch (err: any) {
        setError(err.message);
      }
    }
  };

  const replacePhoto = async (p: PhotoItem, file: File) => {
    const err = validateImageFile(file);
    if (err) return setError(err);
    if (!isEdit || !p.id) return;
    setError("");
    setUploading(true);
    setUploadMsg("Remplacement de la photo…");
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      const token = getToken();
      const res = await fetch(`${BASE}/api/vehicles/${id}/images/${p.id}/replace`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Erreur remplacement photo (HTTP ${res.status})`);
      await reloadPhotos();
      setMsg("Photo remplacée.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
      setUploadMsg("");
    }
  };

  /* ---------------- Équipements ---------------- */

  const hasFeature = (label: string) =>
    features.some((f) => f.label.trim().toLowerCase() === label.trim().toLowerCase());

  const toggleSuggestion = (label: string) => {
    if (hasFeature(label)) {
      setFeatures((list) => list.filter((f) => f.label.trim().toLowerCase() !== label.trim().toLowerCase()));
    } else {
      setFeatures((list) => [...list, { kind: "equipment", label }]);
    }
  };

  const addCustomFeature = () => {
    const label = customFeature.trim();
    if (!label) return;
    setFeatures((list) => [...list, { kind: "equipment", label }]);
    setCustomFeature("");
  };

  const busy = saving || uploading;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Link to="/admin/vehicules" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#63625B] hover:text-[#142D4E] transition-colors">
          <Icon name="arrowLeft" size={15} /> Véhicules
        </Link>
        {isEdit && form.status === "published" && slug && (
          <a
            href={`/vehicules/${slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2A6BB8] hover:underline"
          >
            <Icon name="external" size={14} /> Voir l'annonce publique
          </a>
        )}
      </div>

      <PageHeader
        eyebrow={isEdit ? "Modification" : "Nouveau véhicule"}
        title={isEdit ? `${form.brand || "Véhicule"} ${form.model || ""}`.trim() : "Ajouter un véhicule"}
        description={
          isEdit
            ? "Modifiez la fiche, la galerie photos et la publication. Les champs facultatifs laissés vides ne sont pas inventés."
            : "Renseignez l'essentiel, ajoutez les photos, puis publiez l'annonce. Seuls marque, modèle, année, catégorie et prix sont obligatoires."
        }
        actions={isEdit ? <StatusBadge status={form.status} /> : undefined}
      />

      {/* Navigation de sections */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#F4F1EA]/90 backdrop-blur border-b border-[#E4DED2] mb-6">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollTo(s.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#142D4E]/75 bg-white/70 border border-[#E4DED2] hover:border-[#3478C7] hover:text-[#142D4E] transition-colors whitespace-nowrap"
            >
              <Icon name={s.icon} size={13} /> {s.label}
            </button>
          ))}
        </div>
      </div>

      <form id="vehicle-form" onSubmit={submit} className="space-y-6">
        {/* 1. Informations générales */}
        <SectionCard id="infos" icon="car" title="Informations générales" subtitle="Identité du véhicule telle qu'elle apparaît dans le catalogue.">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <DatalistField label="Marque *" value={form.brand} onChange={(v) => set("brand", v)} options={BRANDS} placeholder="Ex. Toyota" required />
            <DatalistField label="Modèle *" value={form.model} onChange={(v) => set("model", v)} options={models} placeholder={form.brand ? "Ex. RAV4" : "Choisissez d'abord la marque"} required hint="Liste adaptée à la marque. Saisie libre possible." />
            <Field label="Version" hint="Finition ou motorisation commerciale.">
              <input value={form.version} onChange={(e) => set("version", e.target.value)} placeholder="Ex. 2.0 Exclusive" className="field" />
            </Field>
            <Field label="Année *">
              <select value={String(form.year)} onChange={(e) => set("year", e.target.value)} className="field" required>
                {!years.includes(Number(form.year)) && <option value={String(form.year)}>{form.year}</option>}
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </Field>
            <DatalistField label="Type de carrosserie *" value={form.category} onChange={(v) => set("category", v)} options={BODY_TYPES} placeholder="Ex. SUV" required hint="Liste ouverte : toute valeur personnalisée est acceptée." />
            <DatalistField label="Couleur" value={form.color} onChange={(v) => set("color", v)} options={COLORS} placeholder="Ex. Blanc" />
            <DatalistField label="État général" value={form.condition} onChange={(v) => set("condition", v)} options={CONDITIONS} placeholder="Ex. Très bon état" />
            <DatalistField label="Origine / pays d'importation" value={form.origin} onChange={(v) => set("origin", v)} options={ORIGINS} placeholder="Ex. Dubaï" />
            <Field label="Référence" hint="Générée automatiquement si vide.">
              <input value={form.reference} onChange={(e) => set("reference", e.target.value)} placeholder="Ex. AB-2024-0001" className="field" />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Description complète" hint="Présentez le véhicule au visiteur : points forts, utilisation, conseils.">
              <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={4} className="field resize-y" placeholder="Décrivez le véhicule avec des informations vérifiées." />
            </Field>
          </div>
        </SectionCard>

        {/* 2. Caractéristiques */}
        <SectionCard id="specs" icon="settings" title="Caractéristiques" subtitle="Données techniques et état mécanique. Laissez vide ce que vous ne connaissez pas.">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <DatalistField label="Carburant" value={form.fuel} onChange={(v) => set("fuel", v)} options={FUELS} placeholder="Ex. Essence" />
            <Field label="Transmission">
              <select value={form.transmission_code} onChange={(e) => set("transmission_code", e.target.value)} className="field">
                <option value="">Non renseignée</option>
                <option value="automatic">Automatique</option>
                <option value="manual">Manuelle</option>
              </select>
            </Field>
            <Field label="Motorisation">
              <input value={form.engine} onChange={(e) => set("engine", e.target.value)} placeholder="Ex. 2.5 hybride" className="field" />
            </Field>
            <DatalistField label="Nombre de portes" value={form.doors} onChange={(v) => set("doors", v)} options={DOORS} placeholder="Ex. 5" />
            <DatalistField label="Nombre de places" value={form.seats} onChange={(v) => set("seats", v)} options={SEATS} placeholder="Ex. 5" />
            <DatalistField label="Traction" value={form.drivetrain} onChange={(v) => set("drivetrain", v)} options={DRIVETRAINS} placeholder="Ex. 4x4" />
            <Field label="Kilométrage (km)">
              <input type="number" min={0} value={form.mileage} onChange={(e) => set("mileage", e.target.value)} className="field" />
            </Field>
            <Field label="Cylindrée (cm³)">
              <input type="number" min={0} value={form.displacement_cc} onChange={(e) => set("displacement_cc", e.target.value)} className="field" />
            </Field>
            <Field label="Puissance (ch)">
              <input type="number" min={0} value={form.power_hp} onChange={(e) => set("power_hp", e.target.value)} className="field" />
            </Field>
            <Field label="État du moteur">
              <input value={form.engine_condition} onChange={(e) => set("engine_condition", e.target.value)} placeholder="Ex. Bon état" className="field" />
            </Field>
            <Field label="État de la carrosserie">
              <input value={form.body_condition} onChange={(e) => set("body_condition", e.target.value)} placeholder="Ex. Deux éraflures légères" className="field" />
            </Field>
            <Field label="Documents disponibles">
              <input value={form.documents} onChange={(e) => set("documents", e.target.value)} placeholder="Ex. Carte grise, douane" className="field" />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Historique d'entretien">
              <textarea value={form.maintenance_history} onChange={(e) => set("maintenance_history", e.target.value)} rows={2} className="field resize-y" />
            </Field>
          </div>
        </SectionCard>

        {/* 3. Prix et disponibilité */}
        <SectionCard id="price" icon="tag" title="Prix et disponibilité" subtitle="Tarif et informations commerciales visibles sur l'annonce.">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Prix (FCFA) *">
              <div className="relative">
                <input type="number" min={0} step={1} value={form.price} onChange={(e) => set("price", e.target.value)} required className="field pr-16" placeholder="0" />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#63625B]">FCFA</span>
              </div>
            </Field>
            <Field label="Localisation">
              <input value={form.location} onChange={(e) => set("location", e.target.value)} className="field" />
            </Field>
            <Field label="Disponible à partir du">
              <input type="date" value={form.available_from} onChange={(e) => set("available_from", e.target.value)} className="field" />
            </Field>
          </div>
          <label className="mt-4 inline-flex items-start gap-2.5 text-sm text-[#252A30] cursor-pointer select-none">
            <input type="checkbox" checked={!!form.negotiable} onChange={(e) => set("negotiable", e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#142D4E]" />
            <span>
              Prix négociable
              <span className="block text-xs text-[#63625B] mt-0.5">Affiche la mention « négociable » dans le catalogue.</span>
            </span>
          </label>

          {isEdit && (
            <div className="mt-4">
              <Field label="Note sur ce changement de prix (facultatif)" hint="S'enregistre uniquement si le prix change.">
                <input value={form.price_note} onChange={(e) => set("price_note", e.target.value)} placeholder="Ex. baisse après négociation" className="field" />
              </Field>
            </div>
          )}

          {isEdit && history.length > 0 && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142D4E] hover:text-[#3478C7]"
              >
                <Icon name={showHistory ? "down" : "arrowRight"} size={15} />
                Historique des prix ({history.length})
              </button>
              {showHistory && (
                <div className="mt-3 rounded-xl border border-[#E4DED2] overflow-x-auto bg-white">
                  <table className="w-full text-xs min-w-[560px]">
                    <thead className="bg-[#F4F1EA] text-[#63625B]">
                      <tr>
                        <th className="text-left px-3 py-2.5 font-semibold">Date</th>
                        <th className="text-left px-3 py-2.5 font-semibold">Ancien prix</th>
                        <th className="text-left px-3 py-2.5 font-semibold">Nouveau prix</th>
                        <th className="text-left px-3 py-2.5 font-semibold">Par</th>
                        <th className="text-left px-3 py-2.5 font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEE9DF]">
                      {history.map((h) => (
                        <tr key={h.id}>
                          <td className="px-3 py-2.5 whitespace-nowrap">{new Date(h.changed_at).toLocaleString("fr-FR")}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{new Intl.NumberFormat("fr-FR").format(h.old_price_xaf)} FCFA</td>
                          <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{new Intl.NumberFormat("fr-FR").format(h.new_price_xaf)} FCFA</td>
                          <td className="px-3 py-2.5">{h.changed_by || "—"}</td>
                          <td className="px-3 py-2.5">{h.note || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </SectionCard>

        {/* 4. Photos du véhicule */}
        <SectionCard
          id="photos"
          icon="image"
          title="Photos du véhicule"
          subtitle="Ajoutez plusieurs photos, glissez-les pour changer l'ordre et choisissez celle qui s'affiche en premier sur le site."
          badge={
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#142D4E]/5 text-[#142D4E]">
              <Icon name="image" size={13} /> {photos.length} photo{photos.length > 1 ? "s" : ""}
            </span>
          }
        >
          {photos.length > 0 && (
            <div className="mb-5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#63625B] mb-2">
                Affichée en premier sur le site
              </div>
              <div className="relative rounded-2xl overflow-hidden border border-[#E4DED2] bg-[#142D4E]/5 aspect-[16/9] max-h-[340px] w-full">
                <img src={photos[0].url} alt={photos[0].alt_text || "Photo principale"} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A2F]/55 via-transparent to-transparent" />
                <div className="absolute left-3 bottom-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-[#142D4E] shadow-sm">
                    <Icon name="star" size={12} className="text-[#3478C7]" /> Photo principale
                  </span>
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/20 text-white backdrop-blur">
                    {IMAGE_CATEGORIES.find((c) => c.value === photos[0].category)?.label || "Autre"}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-3 mb-4">
            <Field label="Type de photo (nouveaux envois)">
              <select value={uploadMeta.category} onChange={(e) => setUploadMeta((m) => ({ ...m, category: e.target.value }))} className="field">
                {IMAGE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Légende (nouveaux envois)">
              <input value={uploadMeta.caption} onChange={(e) => setUploadMeta((m) => ({ ...m, caption: e.target.value }))} placeholder="Ex. Vue avant" className="field" />
            </Field>
            <Field label="Texte alternatif (nouveaux envois)">
              <input value={uploadMeta.alt_text} onChange={(e) => setUploadMeta((m) => ({ ...m, alt_text: e.target.value }))} placeholder="Description pour l'accessibilité" className="field" />
            </Field>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDropFiles}
            className={`rounded-2xl border-2 border-dashed transition-colors px-4 py-7 text-center ${
              dragOver ? "border-[#3478C7] bg-[#3478C7]/5" : "border-[#D6CFC2] bg-white/60 hover:border-[#3478C7]/60"
            }`}
          >
            <input
              ref={fileInputRef}
              id="vehicle-photo-input"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileInput}
              className="hidden"
              disabled={uploading}
            />
            <div className="mx-auto w-11 h-11 rounded-2xl bg-[#142D4E] text-white flex items-center justify-center mb-3">
              {uploading ? <Spinner /> : <Icon name="upload" size={20} />}
            </div>
            <div className="font-heading font-bold text-[#142D4E]">
              {uploading ? uploadMsg || "Envoi en cours…" : dragOver ? "Déposez les photos ici" : "Glissez-déposez vos photos ici"}
            </div>
            <p className="text-xs text-[#63625B] mt-1.5">
              ou{" "}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="font-semibold text-[#2A6BB8] hover:underline disabled:opacity-50"
              >
                choisissez des fichiers sur votre appareil
              </button>
              . JPEG, PNG ou WebP, 5 Mo maximum par photo.
            </p>
            {(isEdit || photos.every((p) => !p.file)) && (
              <p className="text-[11px] text-[#63625B]/80 mt-1">
                Sur smartphone, vous pouvez aussi directement choisir plusieurs photos depuis la galerie.
              </p>
            )}
          </div>

          {photos.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#D6CFC2] px-4 py-5 text-center text-sm text-[#63625B]">
              Aucune photo pour ce véhicule. La première photo ajoutée devient automatiquement la photo principale.
            </div>
          ) : (
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="text-xs font-semibold text-[#142D4E]">
                  Toutes les photos <span className="font-normal text-[#63625B]">· la photo principale reste en première position</span>
                </div>
                <div className="text-[11px] text-[#63625B]">Glissez une carte pour changer l'ordre, ou utilisez les flèches.</div>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {photos.map((p, index) => (
                  <PhotoCard
                    key={p.key}
                    photo={p}
                    index={index}
                    total={photos.length}
                    editable={isEdit}
                    uploading={uploading}
                    onSetPrimary={() => setPrimary(p)}
                    onRemove={() => removePhoto(p)}
                    onMove={(dir) => movePhoto(index, dir)}
                    onReplace={(f) => replacePhoto(p, f)}
                    onMeta={(patch) => updatePhotoMeta(p, patch)}
                    onDragStart={() => setDragIdx(index)}
                    onDragOverCard={(e) => e.preventDefault()}
                    onDropCard={() => {
                      if (dragIdx != null) reorderDrag(dragIdx, index);
                      setDragIdx(null);
                    }}
                    onDragEnd={() => setDragIdx(null)}
                  />
                ))}
              </div>
            </div>
          )}
        </SectionCard>

        {/* 5. Équipements et options */}
        <SectionCard id="equipment" icon="sparkle" title="Équipements et options" subtitle="Cliquez sur une suggestion pour l'ajouter, ou saisissez un équipement personnalisé.">
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_SUGGESTIONS.map((label) => {
              const active = hasFeature(label);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleSuggestion(label)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-[#142D4E] text-white border-[#142D4E]"
                      : "bg-white text-[#142D4E] border-[#DDD6C8] hover:border-[#3478C7]"
                  }`}
                >
                  {active && <Icon name="check" size={12} />}
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2">
            <input
              value={customFeature}
              onChange={(e) => setCustomFeature(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomFeature();
                }
              }}
              placeholder="Ajouter un équipement personnalisé (ex. Troisième rang de sièges)"
              className="field flex-1"
            />
            <button type="button" onClick={addCustomFeature} disabled={!customFeature.trim()} className="btn btn-outline btn-sm justify-center disabled:opacity-40">
              <Icon name="plus" size={15} /> Ajouter
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {features.length === 0 ? (
              <p className="text-sm text-[#63625B]">Aucun équipement sélectionné pour le moment.</p>
            ) : (
              features.map((f, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl border border-[#E4DED2] bg-white px-2.5 py-2">
                  <select
                    value={f.kind}
                    onChange={(e) => setFeatures((list) => list.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}
                    className="field field-sm w-32 shrink-0"
                  >
                    <option value="equipment">Équipement</option>
                    <option value="option">Option</option>
                  </select>
                  <input
                    value={f.label}
                    onChange={(e) => setFeatures((list) => list.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    placeholder="Libellé"
                    className="field field-sm flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setFeatures((list) => list.filter((_, j) => j !== i))}
                    title="Retirer"
                    className="w-8 h-8 shrink-0 rounded-lg text-[#8A3B3B] hover:bg-rose-50 flex items-center justify-center transition-colors"
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </SectionCard>

        {/* 6. Publication */}
        <SectionCard id="publish" icon="globe" title="Publication de l'annonce" subtitle="Choisissez la visibilité du véhicule et son ordre d'affichage.">
          <div className="grid sm:grid-cols-2 gap-3">
            {STATUSES.map((s) => {
              const active = form.status === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => set("status", s.value)}
                  className={`text-left rounded-2xl border p-4 transition-all ${
                    active ? "border-[#142D4E] bg-[#142D4E] text-white shadow-[0_10px_24px_-14px_rgba(20,45,78,0.7)]" : "border-[#E4DED2] bg-white hover:border-[#3478C7]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? "bg-white/15 text-white" : "bg-[#142D4E]/5 text-[#142D4E]"}`}>
                      <Icon name={s.icon} size={16} />
                    </span>
                    <span className="font-heading font-bold text-sm">{s.label}</span>
                    {active && <Icon name="check" size={16} className="ml-auto" />}
                  </div>
                  <p className={`text-xs mt-2 leading-relaxed ${active ? "text-white/75" : "text-[#63625B]"}`}>{s.hint}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            <Field label="Ordre d'affichage" hint="Plus le nombre est petit, plus le véhicule remonte dans le catalogue.">
              <input type="number" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} className="field" />
            </Field>
            <div className="rounded-2xl bg-white border border-[#E4DED2] p-4">
              <div className="text-xs font-semibold text-[#142D4E] mb-1">Rappel</div>
              <p className="text-xs text-[#63625B] leading-relaxed">
                Un véhicule publié sans photo reste visible, mais les annonces avec une belle photo principale attirent davantage de clients.
              </p>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5" role="alert">
              {error}
            </p>
          )}
          {msg && (
            <p className="mt-4 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              {msg}
            </p>
          )}
        </SectionCard>
      </form>

      {/* Barre d'action collante */}
      <div className="fixed md:sticky bottom-0 z-30 mt-6 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3.5 bg-[#FBFAF6]/95 backdrop-blur border-t border-[#E4DED2] md:rounded-2xl md:border md:shadow-[0_-8px_30px_-18px_rgba(11,26,47,0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#142D4E]">
              {isEdit ? "Modifier le véhicule" : "Nouveau véhicule"}
            </div>
            <div className="text-[11px] text-[#63625B] truncate">
              {uploading ? uploadMsg || "Envoi des photos…" : isEdit ? "Les modifications sont visibles immédiatement sur le site." : "Le véhicule sera créé puis les photos envoyées."}
            </div>
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <Link to="/admin/vehicules" className="btn btn-outline btn-sm hidden sm:inline-flex">
              Annuler
            </Link>
            <button type="submit" form="vehicle-form" disabled={busy} className="btn btn-primary btn-sm disabled:opacity-60">
              {busy ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="check" size={15} />}
              {saving ? "Enregistrement…" : uploading ? "Envoi des photos…" : isEdit ? "Enregistrer" : "Créer le véhicule"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sous-composants                                                     */
/* ------------------------------------------------------------------ */

function SectionCard({
  id,
  icon,
  title,
  subtitle,
  badge,
  children,
}: {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <Card className="p-5 sm:p-6 lg:p-7">
        <div className="flex items-start gap-3.5 mb-5">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#142D4E] text-white flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(20,45,78,0.8)]">
            <Icon name={icon} size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading font-bold text-lg text-[#142D4E]">{title}</h2>
              {badge}
            </div>
            {subtitle && <p className="text-xs sm:text-sm text-[#63625B] mt-1 leading-relaxed">{subtitle}</p>}
          </div>
        </div>
        {children}
      </Card>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#142D4E] mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[#63625B] mt-1.5 leading-snug">{hint}</span>}
    </label>
  );
}

function DatalistField({
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
  hint,
}: {
  label: string;
  value: any;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  hint?: string;
}) {
  const listId = useId();
  return (
    <Field label={label} hint={hint}>
      <input
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        list={listId}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="field"
      />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </Field>
  );
}

function PhotoCard({
  photo,
  index,
  total,
  editable,
  uploading,
  onSetPrimary,
  onRemove,
  onMove,
  onReplace,
  onMeta,
  onDragStart,
  onDragOverCard,
 onDropCard,
  onDragEnd,
}: {
  photo: PhotoItem;
  index: number;
  total: number;
  editable: boolean;
  uploading: boolean;
  onSetPrimary: () => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onReplace: (file: File) => void;
  onMeta: (patch: Partial<PhotoItem>) => void;
  onDragStart: () => void;
  onDragOverCard: (e: React.DragEvent) => void;
  onDropCard: () => void;
  onDragEnd: () => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [alt, setAlt] = useState(photo.alt_text);
  useEffect(() => setCaption(photo.caption), [photo.caption]);
  useEffect(() => setAlt(photo.alt_text), [photo.alt_text]);

  return (
    <div
      draggable={index > 0}
      onDragStart={(e) => {
        if (index === 0) return;
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={onDragOverCard}
      onDrop={(e) => {
        e.preventDefault();
        onDropCard();
      }}
      onDragEnd={onDragEnd}
      className={`group rounded-2xl border bg-white overflow-hidden transition-shadow hover:shadow-[0_10px_28px_-20px_rgba(11,26,47,0.6)] ${
        photo.is_primary ? "border-[#3478C7] ring-1 ring-[#3478C7]/25" : "border-[#E4DED2]"
      }`}
    >
      <div className="relative aspect-[4/3] bg-[#142D4E]/5 overflow-hidden">
        <img src={photo.url} alt={photo.alt_text || `Photo ${index + 1}`} className="w-full h-full object-cover" draggable={false} />
        <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/55 text-white backdrop-blur">
            {index + 1}
          </span>
          {photo.is_primary && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#142D4E] shadow-sm">
              <Icon name="star" size={11} className="text-[#3478C7]" /> Principale
            </span>
          )}
          {photo.file && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              À enregistrer
            </span>
          )}
        </div>
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          {index > 0 && (
            <button
              type="button"
              onClick={onSetPrimary}
              title="Définir comme photo principale"
              className="w-8 h-8 rounded-full bg-white/90 text-[#142D4E] flex items-center justify-center shadow-sm hover:bg-white transition-colors"
            >
              <Icon name="star" size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            title="Supprimer la photo"
            className="w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
          >
            <Icon name="trash" size={14} />
          </button>
        </div>
        {index > 0 && (
          <div className="absolute bottom-2 right-2 hidden sm:flex items-center justify-center w-7 h-7 rounded-full bg-black/45 text-white cursor-grab active:cursor-grabbing" title="Glisser pour réorganiser">
            <Icon name="drag" size={14} />
          </div>
        )}
      </div>

      <div className="p-3 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <select
            value={photo.category}
            onChange={(e) => onMeta({ category: e.target.value })}
            className="field field-sm flex-1 min-w-0"
          >
            {IMAGE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index <= 1}
            title="Monter"
            className="w-8 h-8 rounded-lg border border-[#E4DED2] text-[#142D4E] disabled:opacity-30 hover:bg-[#F4F1EA] flex items-center justify-center shrink-0"
          >
            <Icon name="up" size={14} />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === 0 || index >= total - 1}
            title="Descendre"
            className="w-8 h-8 rounded-lg border border-[#E4DED2] text-[#142D4E] disabled:opacity-30 hover:bg-[#F4F1EA] flex items-center justify-center shrink-0"
          >
            <Icon name="down" size={14} />
          </button>
        </div>

        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={() => {
            if (caption !== photo.caption) onMeta({ caption });
          }}
          placeholder="Légende (facultatif)"
          className="field field-sm"
        />
        <input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          onBlur={() => {
            if (alt !== photo.alt_text) onMeta({ alt_text: alt });
          }}
          placeholder="Texte alternatif (facultatif)"
          className="field field-sm"
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          {photo.is_primary ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2A6BB8]">
              <Icon name="check" size={12} /> Affichée en premier
            </span>
          ) : (
            <button type="button" onClick={onSetPrimary} className="text-[11px] font-semibold text-[#2A6BB8] hover:underline">
              Définir comme principale
            </button>
          )}
          {editable && (
            <label className={`text-[11px] font-semibold text-[#142D4E] hover:underline cursor-pointer ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
              Remplacer
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onReplace(f);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
