import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost, setToken } from "../lib/api";

export default function Login() {
  const [email, setEmail] = useState("admin@autobrazza.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiPost<{ token: string }>("/api/auth/login", { email, password });
      setToken(res.token);
      navigate("/admin");
    } catch (err: any) {
      setError(err.message || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F1EA]">
      <form onSubmit={submit} className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-8 w-full max-w-sm shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#142D4E] text-white font-bold mb-3">
            AB
          </div>
          <h1 className="font-heading font-bold text-2xl text-[#252A30]">Administration</h1>
          <p className="text-sm text-[#252A30]/60 mt-1">Auto Brazza</p>
        </div>
        <div className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mot de passe"
            required
            className="w-full px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full px-6 py-3 rounded-full bg-[#142D4E] text-white font-medium hover:bg-[#3478C7] transition-colors disabled:opacity-60"
          >
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </div>
        <p className="text-xs text-[#252A30]/40 mt-6 text-center">
          Identifiants par défaut : admin@autobrazza.com / admin123
        </p>
      </form>
    </div>
  );
}