import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiGet, apiPost, apiPut, apiDelete } from "../lib/api";

const CATEGORIES = ["SUV", "berline", "4x4", "utilitaire"];
const STATUSES = ["draft", "published", "reserved", "sold"];

export default function VehicleForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [form, setForm] = useState<any>({
    brand: "", model: "", year: new Date().getFullYear(), price: 0, category: "SUV",
    mileage: "", engine: "", transmission: "", condition: "", location: "Brazzaville",
    description: "", status: "draft", sort_order: 0,
  });
  const [images, setImages] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    apiGet<any>(`/api/vehicles/${id}`).then((v) => {
      setForm({
        brand: v.brand, model: v.model, year: v.year, price: v.price, category: v.category,
        mileage: v.mileage ?? "", engine: v.engine ?? "", transmission: v.transmission ?? "",
        condition: v.condition ?? "", location: v.location, description: v.description,
        status: v.status, sort_order: v.sort_order,
      });
      // load images via list
      apiGet<any[]>(`/api/vehicles?all=1`).then((list) => {
        const found = list.find((x) => String(x.id) === id);
        if (found?.images) setImages(found.images);
      });
    });
  }, [id, isEdit]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        price: Number(form.price),
        mileage: form.mileage ? Number(form.mileage) : null,
      };
      if (isEdit) {
        await apiPut(`/api/vehicles/${id}`, payload);
      } else {
        await apiPost("/api/vehicles", payload);
      }
      navigate("/admin/vehicules");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const uploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEdit || !e.target.files?.length) {
      alert("Enregistrez d'abord le véhicule avant d'ajouter des photos.");
      return;
    }
    const fd = new FormData();
    Array.from(e.target.files).forEach((f) => fd.append("file", f));
    const token = localStorage.getItem("ab_token");
    const res = await fetch(`/api/vehicles/${id}/images`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    const data = await res.json();
    if (res.ok) {
      const list = await apiGet<any[]>(`/api/vehicles?all=1`);
      const found = list.find((x) => String(x.id) === id);
      if (found?.images) setImages(found.images);
    } else {
      alert(data.error || "Erreur upload");
    }
    e.target.value = "";
  };

  const deleteImage = async (imageId: number) => {
    if (!confirm("Supprimer cette photo ?")) return;
    await apiDelete(`/api/vehicles/${id}/images/${imageId}`);
    setImages((imgs) => imgs.filter((i) => i.id !== imageId));
  };

  return (
    <div className="p-8 max-w-3xl">
      <Link to="/admin/vehicules" className="text-sm text-[#3478C7] hover:underline">
        ← Retour
      </Link>
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mt-4 mb-6">
        {isEdit ? "Modifier le véhicule" : "Ajouter un véhicule"}
      </h1>

      <form onSubmit={submit} className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Marque" value={form.brand} onChange={(v) => set("brand", v)} required />
          <Field label="Modèle" value={form.model} onChange={(v) => set("model", v)} required />
          <Field label="Année" type="number" value={form.year} onChange={(v) => set("year", v)} required />
          <Field label="Prix (FCFA)" type="number" value={form.price} onChange={(v) => set("price", v)} required />
          <div>
            <label className="block text-xs font-medium text-[#252A30]/70 mb-1">Catégorie</label>
            <select
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm bg-[#FAF8F3]"
            >
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <Field label="Kilométrage" type="number" value={form.mileage} onChange={(v) => set("mileage", v)} />
          <Field label="Motorisation" value={form.engine} onChange={(v) => set("engine", v)} />
          <Field label="Transmission" value={form.transmission} onChange={(v) => set("transmission", v)} />
          <Field label="État" value={form.condition} onChange={(v) => set("condition", v)} />
          <Field label="Localisation" value={form.location} onChange={(v) => set("location", v)} />
          <div>
            <label className="block text-xs font-medium text-[#252A30]/70 mb-1">Statut</label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm bg-[#FAF8F3]"
            >
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <Field label="Ordre d'affichage" type="number" value={form.sort_order} onChange={(v) => set("sort_order", v)} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#252A30]/70 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={4}
            className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-full bg-[#142D4E] text-white font-medium hover:bg-[#3478C7] transition-colors disabled:opacity-60"
        >
          {saving ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer"}
        </button>
      </form>

      {isEdit && (
        <div className="mt-8 bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-6">
          <h2 className="font-heading font-semibold text-lg mb-4">Photographies</h2>
          <input type="file" multiple accept="image/*" onChange={uploadImages} className="mb-4 text-sm" />
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {images.map((img) => (
              <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden bg-[#E4DED2]">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => deleteImage(img.id)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white text-xs flex items-center justify-center"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: any; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#252A30]/70 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
      />
    </div>
  );
}