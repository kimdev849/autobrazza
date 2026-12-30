import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost, setToken } from "../lib/api";
import { Icon, Spinner } from "./ui";

export default function AdminLoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const emailRef = useRef<HTMLInputElement>(null);
  const loadingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setError("");
    setPassword("");
    const t = window.setTimeout(() => emailRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loadingRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    loadingRef.current = true;
    setError("");
    try {
      const res = await apiPost<{ token: string }>("/api/auth/login", { email: email.trim(), password });
      setToken(res.token);
      setPassword("");
      onClose();
      navigate("/admin");
    } catch (err: any) {
      setError(err?.message || "Connexion impossible.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0B1A2F]/70 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
        className="relative w-full max-w-sm bg-[#FBFAF6] rounded-3xl border border-white/20 shadow-[0_36px_90px_-24px_rgba(11,26,47,0.75)] overflow-hidden"
      >
        <div className="relative bg-[#10263F] text-white px-7 pt-7 pb-8 text-center overflow-hidden">
          <div className="absolute inset-0 bg-grid-dark opacity-50" aria-hidden="true" />
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fermer la fenêtre de connexion"
            className="absolute top-4 right-4 z-10 p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <Icon name="x" size={17} />
          </button>
          <div className="relative">
            <span className="inline-flex bg-white rounded-2xl px-4 py-2.5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.6)]">
              <img
                src="/images/auto-brazza-logo.png"
                alt="Auto Brazza"
                width={1402}
                height={763}
                className="h-12 w-auto object-contain"
              />
            </span>
            <h1 id="admin-login-title" className="font-heading font-extrabold text-xl mt-5 tracking-tight">
              Espace administrateur
            </h1>
            <p className="text-xs text-white/60 mt-1.5">Accès réservé à Auto Brazza</p>
          </div>
        </div>

        <form onSubmit={submit} className="p-7 space-y-4">
          <label className="block">
            <span className="block text-xs font-semibold text-[#142D4E] mb-1.5">Adresse e-mail</span>
            <input
              ref={emailRef}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              required
              className="field"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-[#142D4E] mb-1.5">Mot de passe</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              required
              className="field"
            />
          </label>

          {error && (
            <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center disabled:opacity-60">
            {loading ? <Spinner className="w-4 h-4" /> : <Icon name="shield" size={16} />}
            {loading ? "Connexion…" : "Se connecter"}
          </button>
          <p className="text-[11px] text-center text-[#63625B] leading-relaxed">
            Session vérifiée côté serveur. Toute tentative sans identifiants valides est refusée.
          </p>
        </form>
      </div>
    </div>
  );
}
