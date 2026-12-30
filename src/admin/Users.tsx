import { useEffect, useState } from "react";
import { apiGet, apiPost, setToken } from "../lib/api";

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [msg, setMsg] = useState("");

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const load = () => apiGet<any[]>("/api/users").then(setUsers).catch(() => {});
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    try {
      await apiPost("/api/users", { email, password, role });
      setEmail(""); setPassword("");
      setMsg("Utilisateur créé.");
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    if (newPw !== confirmPw) {
      setPwErr("Les deux nouveaux mots de passe ne correspondent pas.");
      return;
    }
    setPwLoading(true);
    try {
      const res = await apiPost<{ token?: string }>("/api/auth/change-password", { currentPassword: currentPw, newPassword: newPw });
      if (res?.token) setToken(res.token);
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      setPwMsg("Mot de passe modifié.");
    } catch (err: any) {
      setPwErr(err?.message || "Modification impossible.");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mb-6">Utilisateurs</h1>

      <div className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-6 mb-6">
        <h2 className="font-heading font-semibold text-lg mb-1">Changer mon mot de passe</h2>
        <p className="text-xs text-[#252A30]/60 mb-4">12 caractères minimum. Le nouveau mot de passe remplace immédiatement l'ancien.</p>
        <form onSubmit={changePassword} className="grid md:grid-cols-3 gap-3">
          <input
            type="password"
            autoComplete="current-password"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="Mot de passe actuel"
            required
            className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
          <input
            type="password"
            autoComplete="new-password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="Nouveau mot de passe"
            minLength={12}
            required
            className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirmer le nouveau mot de passe"
            minLength={12}
            required
            className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm"
          />
          <button
            type="submit"
            disabled={pwLoading}
            className="md:col-span-3 px-6 py-2.5 rounded-full bg-[#142D4E] text-white text-sm font-medium hover:bg-[#3478C7] transition-colors disabled:opacity-60"
          >
            {pwLoading ? "Modification…" : "Modifier mon mot de passe"}
          </button>
        </form>
        {pwErr && <p className="text-sm text-red-600 mt-2" role="alert">{pwErr}</p>}
        {pwMsg && <p className="text-sm text-green-700 mt-2">{pwMsg}</p>}
      </div>

      <div className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] p-6 mb-6">
        <h2 className="font-heading font-semibold text-lg mb-4">Ajouter un utilisateur</h2>
        <form onSubmit={add} className="grid md:grid-cols-3 gap-3">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 rounded-lg border border-[#E4DED2] text-sm bg-[#FAF8F3]">
            <option value="admin">admin</option>
            <option value="editor">editor</option>
          </select>
          <button type="submit" className="md:col-span-3 px-6 py-2.5 rounded-full bg-[#142D4E] text-white text-sm font-medium hover:bg-[#3478C7] transition-colors">
            Créer
          </button>
        </form>
        {msg && <p className="text-sm text-green-700 mt-2">{msg}</p>}
      </div>

      <div className="bg-[#FAF8F3] rounded-2xl border border-[#E4DED2] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F4F1EA] text-[#252A30]/60">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Email</th>
              <th className="text-left px-4 py-3 font-medium">Rôle</th>
              <th className="text-left px-4 py-3 font-medium">Créé le</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DED2]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3 text-[#252A30]/60">{u.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}