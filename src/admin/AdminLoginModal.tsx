import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost, setToken } from "../lib/api";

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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0B1A2F]/65 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
        className="relative w-full max-w-sm bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] shadow-[0_30px_80px_-20px_rgba(11,26,47,0.6)] p-7"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Fermer la fenêtre de connexion"
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#252A30]/50 hover:text-[#142D4E] hover:bg-[#EDE7DB] transition-colors disabled:opacity-50"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M6 18L18 6" />
          </svg>
        </button>

        <div className="text-center mb-6">
          <img
            src="/images/auto-brazza-logo.png"
            alt="Auto Brazza"
            width={1402}
            height={763}
            className="h-20 w-auto object-contain mx-auto mb-4"
          />
          <h1 id="admin-login-title" className="font-heading font-bold text-xl text-[#142D4E]">
            Espace administrateur
          </h1>
          <p className="text-sm text-[#252A30]/60 mt-1">Accès réservé à Auto Brazza</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-[#252A30]/70 mb-1.5">Adresse e-mail</span>
            <input
              ref={emailRef}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              required
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DED2] bg-white text-sm text-[#252A30] outline-none focus:border-[#3478C7] focus:ring-2 focus:ring-[#3478C7]/20"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#252A30]/70 mb-1.5">Mot de passe</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              required
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DED2] bg-white text-sm text-[#252A30] outline-none focus:border-[#3478C7] focus:ring-2 focus:ring-[#3478C7]/20"
            />
          </label>
          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full px-6 py-3 rounded-full bg-[#142D4E] text-white font-medium hover:bg-[#3478C7] transition-colors disabled:opacity-60"
          >
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}
