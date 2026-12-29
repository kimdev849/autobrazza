import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiGet, apiPost, apiPut, apiDelete, BASE } from "../lib/api";

const CATEGORIES = ["SUV", "berline", "4x4", "utilitaire"];
const STATUSES: { value: string; label: string }[] = [
  { value: "draft", label: "Brouillon" },
  { value: "published", label: "Publié (disponible)" },
  { value: "reserved", label: "Réservé" },
  { value: "sold", label: "Vendu" },
];
const IMAGE_CATEGORIES: { value: string; label: string }[] = [
  { value: "exterior", label: "Extérieur" },
  { value: "interior", label: "Intérieur" },
  { value: "engine", label: "Moteur" },
  { value: "other", label: "Autre" },
];

const EMPTY_FORM: any = {
  brand: "", model: "", version: "", reference: "", year: new Date().getFullYear(),
  price: "", negotiable: false, category: "SUV", status: "draft", color: "", origin: "",
  mileage: "", transmission_code: "", fuel: "", engine: "", displacement_cc: "", power_hp: "",
  doors: "", seats: "", drivetrain: "", condition: "", engine_condition: "", body_condition: "",
  maintenance_history: "", documents: "", available_from: "", location: "Brazzaville",
  description: "", sort_order: 0, price_note: "",
};

const numOrNull = (v: any) => (v === "" || v == null ? null : Number(v));

export default function VehicleForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [form, setForm] = useState<any>({ ...EMPTY_FORM });
  const [features, setFeatures] = useState<{ kind: string; label: string }[]>([]);
  const [images, setImages] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [uploadMeta, setUploadMeta] = useState({ category: "exterior", caption: "", alt_text: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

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
    setFeatures((v.features || []).map((f: any) => ({ kind: f.kind || "equipment", label: f.label })));
    setImages(v.images || []);
    apiGet<any[]>(`/api/vehicles/${vid}/price-history`).then(setHistory).catch(() => setHistory([]));
  };

  useEffect(() => {
    if (!isEdit) return;
    loadVehicle(id!).catch((e) => setError(e.message));
  }, [id, isEdit]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        setMsg("Enregistré.");
        await loadVehicle(String(updated.id));
      } else {
        const created = await apiPost<any>("/api/vehicles", payload);
        navigate(`/admin/vehicules/${created.id}`);
      }
    } catch (err: any) {
      setError(err.message || "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const uploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEdit || !e.target.files?.length) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      Array.from(e.target.files).forEach((f) => fd.append("file", f));
      fd.append("category", uploadMeta.category);
      if (uploadMeta.caption) fd.append("caption", uploadMeta.caption);
      if (uploadMeta.alt_text) fd.append("alt_text", uploadMeta.alt_text);
      const token = localStorage.getItem("ab_token");
      const res = await fetch(`${BASE}/api/vehicles/${id}/images`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur envoi photo");
      await loadVehicle(id!);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const updateImage = async (imageId: number, patch: any) => {
    setImages((imgs) => imgs.map((i) => (i.id === imageId ? { ...i, ...patch } : patch.is_primary ? { ...i, is_primary: 0 } : i)));
    try {
      await apiPut(`/api/vehicles/${id}/images/${imageId}`, patch);
      await loadVehicle(id!);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const moveImage = async (index: number, dir: -1 | 1) => {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const items = next.map((img, i) => ({ id: img.id, sort_order: i, is_primary: img.is_primary ? true : undefined }));
    try {
      await apiPut(`/api/vehicles/${id}/images/reorder`, { items });
      await loadVehicle(id!);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const replaceImage = async (imageId: number, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const token = localStorage.getItem("ab_token");
    const res = await fetch(`${BASE}/api/vehicles/${id}/images/${imageId}/replace`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Erreur remplacement photo");
    await loadVehicle(id!);
  };

  const deleteImage = async (imageId: number) => {
    if (!confirm("Supprimer cette photo ?")) return;
    try {
      await apiDelete(`/api/vehicles/${id}/images/${imageId}`);
      await loadVehicle(id!);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="p-8 max-w-4xl">
      <Link to="/admin/vehicules" className="text-sm text-[#2A6BB8] hover:underline">
        ← Retour
      </Link>
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mt-4 mb-1">
        {isEdit ? "Modifier le véhicule" : "Ajouter un véhicule"}
      </h1>
      <p className="text-sm text-[#63625B] mb-6">
        Tous les champs sauf marque, modèle, année, prix et catégorie sont facultatifs. Laissez vide ce que vous ne connaissez pas : rien n'est inventé.
      </p>

      <form onSubmit={submit} className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6 space-y-7">
        <Section title="Identification">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Marque *" value={form.brand} onChange={(v) => set("brand", v)} required />
            <Field label="Modèle *" value={form.model} onChange={(v) => set("model", v)} required />
            <Field label="Version" value={form.version} onChange={(v) => set("version", v)} placeholder="Ex. 2.0 Exclusive" />
            <Field label="Référence" value={form.reference} onChange={(v) => set("reference", v)} placeholder="Générée automatiquement si vide" />
            <Field label="Année *" type="number" value={form.year} onChange={(v) => set("year", v)} required />
            <Select label="Catégorie *" value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
          </div>
        </Section>

        <Section title="Prix et commercialisation">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Prix (FCFA) *" type="number" value={form.price} onChange={(v) => set("price", v)} required />
            <label className="flex items-center gap-2 text-sm text-[#252A30] md:mt-6">
              <input type="checkbox" checked={!!form.negotiable} onChange={(e) => set("negotiable", e.target.checked)} className="h-4 w-4 accent-[#142D4E]" />
              Prix négociable
            </label>
            <Select label="Statut" value={form.status} onChange={(v) => set("status", v)} options={STATUSES} />
            <Field label="Localisation" value={form.location} onChange={(v) => set("location", v)} />
            <Field label="Disponible à partir du" type="date" value={form.available_from} onChange={(v) => set("available_from", v)} />
            {isEdit && (
              <Field label="Note sur ce changement de prix (facultatif)" value={form.price_note} onChange={(v) => set("price_note", v)} placeholder="Ex. baisse après négociation" />
            )}
          </div>
          {isEdit && history.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#252A30] mb-2">Historique des prix</div>
              <div className="rounded-xl border border-[#DDD6C8] overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#F4F1EA] text-[#63625B]">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Date</th>
                      <th className="text-left px-3 py-2 font-medium">Ancien prix</th>
                      <th className="text-left px-3 py-2 font-medium">Nouveau prix</th>
                      <th className="text-left px-3 py-2 font-medium">Par</th>
                      <th className="text-left px-3 py-2 font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DED2]">
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td className="px-3 py-2">{new Date(h.changed_at).toLocaleString("fr-FR")}</td>
                        <td className="px-3 py-2">{new Intl.NumberFormat("fr-FR").format(h.old_price_xaf)} FCFA</td>
                        <td className="px-3 py-2 font-semibold">{new Intl.NumberFormat("fr-FR").format(h.new_price_xaf)} FCFA</td>
                        <td className="px-3 py-2">{h.changed_by || "—"}</td>
                        <td className="px-3 py-2">{h.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Section>

        <Section title="Caractéristiques">
          <div className="grid md:grid-cols-3 gap-4">
            <Select
              label="Transmission"
              value={form.transmission_code}
              onChange={(v) => set("transmission_code", v)}
              options={[
                { value: "", label: "Non renseignée" },
                { value: "automatic", label: "Automatique" },
                { value: "manual", label: "Manuelle" },
              ]}
            />
            <Field label="Carburant" value={form.fuel} onChange={(v) => set("fuel", v)} placeholder="Essence, Diesel, Hybride…" />
            <Field label="Motorisation" value={form.engine} onChange={(v) => set("engine", v)} placeholder="Ex. 2.5 hybride" />
            <Field label="Kilométrage (km)" type="number" value={form.mileage} onChange={(v) => set("mileage", v)} />
            <Field label="Cylindrée (cm³)" type="number" value={form.displacement_cc} onChange={(v) => set("displacement_cc", v)} />
            <Field label="Puissance (ch)" type="number" value={form.power_hp} onChange={(v) => set("power_hp", v)} />
            <Field label="Portes" type="number" value={form.doors} onChange={(v) => set("doors", v)} />
            <Field label="Places" type="number" value={form.seats} onChange={(v) => set("seats", v)} />
            <Field label="Traction" value={form.drivetrain} onChange={(v) => set("drivetrain", v)} placeholder="4x2, 4x4, traction…" />
          </div>
        </Section>

        <Section title="État, origine et historique">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Couleur" value={form.color} onChange={(v) => set("color", v)} />
            <Field label="Origine / pays d'importation" value={form.origin} onChange={(v) => set("origin", v)} />
            <Field label="État général" value={form.condition} onChange={(v) => set("condition", v)} placeholder="Ex. Très bon état" />
            <Field label="État du moteur" value={form.engine_condition} onChange={(v) => set("engine_condition", v)} />
            <Field label="État de la carrosserie" value={form.body_condition} onChange={(v) => set("body_condition", v)} />
            <Field label="Documents disponibles" value={form.documents} onChange={(v) => set("documents", v)} placeholder="Ex. Carte grise, douane…" />
          </div>
          <div className="mt-4">
            <Textarea label="Historique d'entretien" value={form.maintenance_history} onChange={(v) => set("maintenance_history", v)} rows={2} />
          </div>
        </Section>

        <Section title="Description">
          <Textarea label="Description complète" value={form.description} onChange={(v) => set("description", v)} rows={4} />
        </Section>

        <Section title="Équipements et options">
          <div className="space-y-2">
            {features.map((f, i) => (
              <div key={i} className="flex flex-wrap gap-2 items-center">
                <select
                  value={f.kind}
                  onChange={(e) => setFeatures((list) => list.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}
                  className="field w-36"
                >
                  <option value="equipment">Équipement</option>
                  <option value="option">Option</option>
                </select>
                <input
                  value={f.label}
                  onChange={(e) => setFeatures((list) => list.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  placeholder="Ex. Climatisation, Caméra de recul…"
                  className="field flex-1 min-w-[200px]"
                />
                <button type="button" onClick={() => setFeatures((list) => list.filter((_, j) => j !== i))} className="text-sm font-semibold text-red-700 hover:underline px-2">
                  Retirer
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setFeatures((list) => [...list, { kind: "equipment", label: "" }])} className="btn btn-outline btn-sm">
              + Ajouter un équipement
            </button>
          </div>
        </Section>

        <Field label="Ordre d'affichage" type="number" value={form.sort_order} onChange={(v) => set("sort_order", v)} />

        {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        {msg && <p className="text-sm text-[#146737] bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{msg}</p>}

        <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-60">
          {saving ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer le véhicule"}
        </button>
      </form>

      {isEdit && (
        <div className="mt-8 bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-heading font-semibold text-lg text-[#252A30]">Photographies ({images.length})</h2>
              <p className="text-xs text-[#63625B] mt-1">JPEG, PNG ou WebP, 5 Mo maximum par photo. La photo principale s'affiche dans le catalogue et les réponses de l'assistant.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-[160px_1fr_1fr] gap-3 mb-4">
            <Select label="Type de photo" value={uploadMeta.category} onChange={(v) => setUploadMeta((m) => ({ ...m, category: v }))} options={IMAGE_CATEGORIES} />
            <Field label="Légende (facultatif)" value={uploadMeta.caption} onChange={(v) => setUploadMeta((m) => ({ ...m, caption: v }))} placeholder="Ex. Vue avant" />
            <Field label="Texte alternatif (facultatif)" value={uploadMeta.alt_text} onChange={(v) => setUploadMeta((m) => ({ ...m, alt_text: v }))} placeholder="Description pour l'accessibilité" />
          </div>
          <label className="inline-flex items-center gap-2 btn btn-primary btn-sm cursor-pointer">
            {uploading ? "Envoi en cours…" : "+ Ajouter des photos"}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={uploadImages} className="hidden" disabled={uploading} />
          </label>

          {images.length === 0 ? (
            <p className="text-sm text-[#63625B] mt-5">Aucune photo pour ce véhicule.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 mt-5">
              {images.map((img, index) => (
                <div key={img.id} className="rounded-xl border border-[#DDD6C8] bg-white overflow-hidden">
                  <div className="relative aspect-[4/3] bg-[#E4DED2]">
                    <img src={img.url} alt={img.alt_text || ""} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 flex gap-1.5">
                      {!!img.is_primary && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#142D4E] text-white">Photo principale</span>
                      )}
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/90 text-[#252A30]">
                        {IMAGE_CATEGORIES.find((c) => c.value === img.category)?.label || "Autre"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteImage(img.id)}
                      title="Supprimer la photo"
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white text-sm flex items-center justify-center hover:bg-black/80"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <select value={img.category} onChange={(e) => updateImage(img.id, { category: e.target.value })} className="field text-xs py-1.5">
                        {IMAGE_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0} title="Monter" className="flex-1 rounded-lg border border-[#DDD6C8] text-sm py-1.5 disabled:opacity-30 hover:bg-[#F4F1EA]">↑</button>
                        <button type="button" onClick={() => moveImage(index, 1)} disabled={index === images.length - 1} title="Descendre" className="flex-1 rounded-lg border border-[#DDD6C8] text-sm py-1.5 disabled:opacity-30 hover:bg-[#F4F1EA]">↓</button>
                      </div>
                    </div>
                    <input
                      key={`cap-${img.id}`}
                      defaultValue={img.caption || ""}
                      placeholder="Légende"
                      onBlur={(e) => { if (e.target.value !== (img.caption || "")) updateImage(img.id, { caption: e.target.value }); }}
                      className="field text-xs py-1.5"
                    />
                    <input
                      key={`alt-${img.id}`}
                      defaultValue={img.alt_text || ""}
                      placeholder="Texte alternatif"
                      onBlur={(e) => { if (e.target.value !== (img.alt_text || "")) updateImage(img.id, { alt_text: e.target.value }); }}
                      className="field text-xs py-1.5"
                    />
                    <div className="flex items-center justify-between gap-2 text-xs pt-1">
                      {img.is_primary ? (
                        <span className="text-[#63625B]">Principale</span>
                      ) : (
                        <button type="button" onClick={() => updateImage(img.id, { is_primary: true })} className="font-semibold text-[#2A6BB8] hover:underline">
                          Définir comme principale
                        </button>
                      )}
                      <label className="font-semibold text-[#25233A] text-[#63625B] hover:text-[#142D4E] cursor-pointer hover:underline">
                        Remplacer
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) replaceImage(img.id, f); e.target.value = ""; }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="font-heading font-semibold text-lg text-[#252A30] mb-1">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, value, onChange, type = "text", required = false, placeholder }: { label: string; value: any; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#252A30] mb-1.5">{label}</label>
      <input type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder} className="field" />
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 3 }: { label: string; value: any; onChange: (v: string) => void; rows?: number }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#252A30] mb-1.5">{label}</label>
      <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={rows} className="field resize-y" />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: any; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#252A30] mb-1.5">{label}</label>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="field">
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
