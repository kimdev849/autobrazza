import { useEffect, useState } from "react";
import { apiGet, apiPut } from "../lib/api";
import { Icon, PageHeader, Card, Spinner } from "./ui";

const GROUPS: {
  title: string;
  icon: string;
  description: string;
  fields: { key: string; label: string; multiline?: boolean; help?: string; placeholder?: string }[];
}[] = [
  {
    title: "Identité du site",
    icon: "globe",
    description: "Nom affiché et message principal de la page d'accueil.",
    fields: [
      { key: "site_name", label: "Nom du site", placeholder: "Auto Brazza" },
      { key: "hero_title", label: "Titre du hero", placeholder: "La voiture qu'il vous faut est peut-être chez nous" },
    ],
  },
  {
    title: "Coordonnées",
    icon: "phone",
    description: "Ces informations alimentent les boutons d'appel, WhatsApp et la fiche contact.",
    fields: [
      { key: "phone", label: "Téléphone", placeholder: "+242 06 000 00 00" },
      { key: "whatsapp", label: "Numéro WhatsApp (sans +)", placeholder: "242060000000" },
      { key: "email", label: "Email", placeholder: "contact@autobrazza.com" },
      { key: "location", label: "Localisation", placeholder: "Brazzaville" },
    ],
  },
  {
    title: "Réseaux sociaux",
    icon: "sparkle",
    description: "Liens complets vers vos pages. Laissez vide pour masquer l'icône.",
    fields: [
      { key: "tiktok", label: "TikTok URL", placeholder: "https://www.tiktok.com/@..." },
      { key: "facebook", label: "Facebook URL", placeholder: "https://www.facebook.com/..." },
      { key: "instagram", label: "Instagram URL", placeholder: "https://www.instagram.com/..." },
    ],
  },
  {
    title: "Assistant IA",
    icon: "help",
    description: "Informations transmises à l'assistant pour répondre aux visiteurs.",
    fields: [
      {
        key: "assistant_info",
        label: "Informations pour l'assistant IA",
        multiline: true,
        help: "Horaires, services, conditions utiles… Laissez vide si rien de particulier.",
        placeholder: "Ex. Ouvert du lundi au samedi, 8h–18h…",
      },
    ],
  },
];

export default function Settings() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    apiGet<Record<string, string>>("/api/settings")
      .then((r) => setForm(r || {}))
      .catch((e) => setErr(e.message || "Chargement impossible"))
      .finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      await apiPut("/api/settings", form);
      setMsg("Paramètres enregistrés.");
    } catch (error: any) {
      setErr(error.message || "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-4xl mx-auto pb-24">
      <PageHeader
        eyebrow="Configuration"
        title="Paramètres du site"
        description="Coordonnées, réseaux sociaux et informations de l'assistant. Les changements s'appliquent immédiatement sur le site public."
      />

      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white/70 border border-[#E4DED2] animate-pulse" />
          ))}
        </div>
      ) : (
        <form onSubmit={save} className="space-y-5">
          {GROUPS.map((g) => (
            <Card key={g.title} className="p-5 sm:p-6">
              <div className="flex items-start gap-3.5 mb-4">
                <span className="w-10 h-10 shrink-0 rounded-2xl bg-[#142D4E] text-white flex items-center justify-center">
                  <Icon name={g.icon} size={19} />
                </span>
                <div>
                  <h2 className="font-heading font-bold text-lg text-[#142D4E]">{g.title}</h2>
                  <p className="text-xs sm:text-sm text-[#63625B] mt-0.5 leading-relaxed">{g.description}</p>
                </div>
              </div>
              <div className={`grid gap-4 ${g.fields.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {g.fields.map((f) => (
                  <div key={f.key} className={f.multiline ? "sm:col-span-2" : ""}>
                    <label htmlFor={`set-${f.key}`} className="block text-xs font-semibold text-[#142D4E] mb-1.5">
                      {f.label}
                    </label>
                    {f.multiline ? (
                      <textarea
                        id={`set-${f.key}`}
                        value={form[f.key] || ""}
                        onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                        rows={4}
                        placeholder={f.placeholder}
                        className="field resize-y"
                      />
                    ) : (
                      <input
                        id={`set-${f.key}`}
                        value={form[f.key] || ""}
                        onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                        placeholder={f.placeholder}
                        className="field"
                      />
                    )}
                    {f.help && <p className="text-xs text-[#63625B] mt-1.5 leading-relaxed">{f.help}</p>}
                  </div>
                ))}
              </div>
            </Card>
          ))}

          {err && <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5" role="alert">{err}</p>}
          {msg && <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">{msg}</p>}
        </form>
      )}

      {!loading && (
        <div className="fixed md:sticky bottom-0 z-30 mt-6 -mx-5 sm:-mx-7 lg:-mx-8 px-5 sm:px-7 lg:px-8 py-3.5 bg-[#FBFAF6]/95 backdrop-blur border-t border-[#E4DED2] md:rounded-2xl md:border md:shadow-[0_-8px_30px_-18px_rgba(11,26,47,0.35)]">
          <div className="flex items-center justify-between gap-3 max-w-4xl mx-auto">
            <div className="text-xs text-[#63625B] hidden sm:block">Les modifications sont visibles immédiatement.</div>
            <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm ml-auto disabled:opacity-60">
              {saving ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="check" size={15} />}
              {saving ? "Enregistrement…" : "Enregistrer les paramètres"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
