import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut, apiDelete } from "../lib/api";
import { Icon, PageHeader, Card, EmptyState, Spinner } from "./ui";

type Faq = {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
  published: number;
};

const EMPTY = { question: "", answer: "", sort_order: 0, published: true };

export default function FaqsAdmin() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiGet<Faq[]>("/api/faqs/all")
      .then(setFaqs)
      .catch((e) => setError(e.message));
  };
  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setForm({ ...EMPTY });
    setEditingId(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      if (editingId) {
        await apiPut(`/api/faqs/${editingId}`, form);
        setMsg("Question mise à jour. L'assistant l'utilise immédiatement.");
      } else {
        await apiPost("/api/faqs", form);
        setMsg("Question ajoutée. L'assistant l'utilise immédiatement.");
      }
      reset();
      load();
    } catch (err: any) {
      setError(err.message || "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const edit = (f: Faq) => {
    setEditingId(f.id);
    setForm({ question: f.question, answer: f.answer, sort_order: f.sort_order, published: !!f.published });
    setMsg("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const togglePublished = async (f: Faq) => {
    await apiPut(`/api/faqs/${f.id}`, { question: f.question, answer: f.answer, sort_order: f.sort_order, published: !f.published });
    load();
  };

  const remove = async (f: Faq) => {
    if (!confirm(`Supprimer la question « ${f.question} » ?`)) return;
    await apiDelete(`/api/faqs/${f.id}`);
    if (editingId === f.id) reset();
    load();
  };

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-4xl mx-auto">
      <PageHeader
        eyebrow="Assistant IA"
        title="FAQ de l'assistant"
        description="Ces questions et réponses sont utilisées par Auto Brazza AI pour répondre aux visiteurs. Écrivez des réponses courtes et vérifiées : l'assistant ne doit jamais inventer une information."
      />

      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#142D4E] text-white flex items-center justify-center shrink-0">
              <Icon name={editingId ? "settings" : "plus"} size={17} />
            </span>
            <h2 className="font-heading font-bold text-base text-[#142D4E]">
              {editingId ? "Modifier la question" : "Ajouter une question"}
            </h2>
          </div>
          {editingId && (
            <button type="button" onClick={reset} className="text-xs font-semibold text-[#2A6BB8] hover:underline">
              Annuler la modification
            </button>
          )}
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="faq-q" className="block text-xs font-semibold text-[#142D4E] mb-1.5">Question du visiteur *</label>
            <input
              id="faq-q"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              required
              placeholder="Ex. Faites-vous des reprises de véhicules ?"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="faq-a" className="block text-xs font-semibold text-[#142D4E] mb-1.5">Réponse de l'assistant *</label>
            <textarea
              id="faq-a"
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              required
              rows={3}
              placeholder="Réponse courte, factuelle, sans promesse commerciale non validée."
              className="field resize-y"
            />
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-28">
              <label htmlFor="faq-o" className="block text-xs font-semibold text-[#142D4E] mb-1.5">Ordre</label>
              <input
                id="faq-o"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                className="field"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#252A30] pb-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="h-4 w-4 accent-[#142D4E]"
              />
              Visible par l'assistant
            </label>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm ml-auto disabled:opacity-60">
              {saving ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="check" size={15} />}
              {saving ? "Enregistrement…" : editingId ? "Mettre à jour" : "Ajouter la question"}
            </button>
          </div>
          {error && <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">{error}</p>}
          {msg && <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">{msg}</p>}
        </form>
      </Card>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-heading font-bold text-base text-[#142D4E]">Questions enregistrées ({faqs.length})</h2>
        </div>
        {faqs.length === 0 ? (
          <Card>
            <EmptyState icon="help" title="Aucune question pour le moment" description="Ajoutez la première question ci-dessus pour guider l'assistant." />
          </Card>
        ) : (
          <div className="space-y-3">
            {faqs.map((f) => (
              <Card key={f.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-bold text-sm text-[#142D4E]">{f.question}</h3>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          f.published ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {f.published ? "Visible" : "Masquée"}
                      </span>
                      <span className="text-[11px] text-[#63625B]">ordre {f.sort_order}</span>
                    </div>
                    <p className="text-sm text-[#63625B] mt-2 leading-relaxed whitespace-pre-line">{f.answer}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 shrink-0">
                    <button type="button" onClick={() => edit(f)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2A6BB8] hover:bg-[#3478C7]/5">
                      Modifier
                    </button>
                    <button type="button" onClick={() => togglePublished(f)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#142D4E] hover:bg-[#142D4E]/5">
                      {f.published ? "Masquer" : "Afficher"}
                    </button>
                    <button type="button" onClick={() => remove(f)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50">
                      Supprimer
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
