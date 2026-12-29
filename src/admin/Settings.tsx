import { useEffect, useState } from "react";
import { apiGet, apiPut } from "../lib/api";

const FIELDS: { key: string; label: string; multiline?: boolean; help?: string }[] = [
  { key: "site_name", label: "Nom du site" },
  { key: "hero_title", label: "Titre du hero" },
  { key: "phone", label: "Téléphone" },
  { key: "whatsapp", label: "Numéro WhatsApp (sans +)" },
  { key: "email", label: "Email" },
  { key: "location", label: "Localisation" },
  { key: "tiktok", label: "TikTok URL" },
  { key: "facebook", label: "Facebook URL" },
  { key: "instagram", label: "Instagram URL" },
  {
    key: "assistant_info",
    label: "Informations pour l'assistant IA",
    multiline: true,
    help: "Horaires, services, conditions utiles… Ces informations sont transmises à l'assistant. Laissez vide si rien de particulier.",
  },
];

export default function Settings() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    apiGet<Record<string, string>>("/api/settings").then(setForm).catch(() => {});
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      await apiPut("/api/settings", form);
      setMsg("Enregistré.");
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mb-6">Paramètres du site</h1>
      <form onSubmit={save} className="bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] p-6 space-y-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={`set-${f.key}`} className="block text-xs font-semibold text-[#252A30] mb-1.5">
              {f.label}
            </label>
            {f.multiline ? (
              <textarea
                id={`set-${f.key}`}
                value={form[f.key] || ""}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                rows={4}
                className="field resize-y"
              />
            ) : (
              <input
                id={`set-${f.key}`}
                value={form[f.key] || ""}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                className="field"
              />
            )}
            {f.help && <p className="text-xs text-[#63625B] mt-1.5 leading-relaxed">{f.help}</p>}
          </div>
        ))}
        {msg && <p className="text-sm text-green-700">{msg}</p>}
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary disabled:opacity-60"
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}
