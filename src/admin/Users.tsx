import { useEffect, useState } from "react";
import { apiGet, apiPost, setToken } from "../lib/api";
import { Icon, PageHeader, Card, Spinner } from "./ui";

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [creating, setCreating] = useState(false);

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
    setErr("");
    setCreating(true);
    try {
      await apiPost("/api/users", { email, password, role });
      setEmail(""); setPassword("");
      setMsg("Utilisateur créé.");
      load();
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setCreating(false);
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
    } catch (error: any) {
      setPwErr(error?.message || "Modification impossible.");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-4xl mx-auto">
      <PageHeader
        eyebrow="Sécurité"
        title="Utilisateurs"
        description="Gérez les comptes administrateurs et votre mot de passe. Les sessions sont vérifiées côté serveur."
      />

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="w-9 h-9 rounded-xl bg-[#142D4E] text-white flex items-center justify-center shrink-0">
              <Icon name="shield" size={17} />
            </span>
            <div>
              <h2 className="font-heading font-bold text-base text-[#142D4E]">Changer mon mot de passe</h2>
              <p className="text-xs text-[#63625B] mt-0.5">12 caractères minimum. Le nouveau mot de passe remplace immédiatement l'ancien.</p>
            </div>
          </div>
          <form onSubmit={changePassword} className="space-y-3">
            <input
              type="password"
              autoComplete="current-password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Mot de passe actuel"
              required
              className="field"
            />
            <input
              type="password"
              autoComplete="new-password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Nouveau mot de passe"
              minLength={12}
              required
              className="field"
            />
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Confirmer le nouveau mot de passe"
              minLength={12}
              required
              className="field"
            />
            <button type="submit" disabled={pwLoading} className="btn btn-primary btn-sm w-full justify-center disabled:opacity-60">
              {pwLoading ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="check" size={15} />}
              {pwLoading ? "Modification…" : "Modifier mon mot de passe"}
            </button>
          </form>
          {pwErr && <p className="text-sm text-rose-700 mt-3" role="alert">{pwErr}</p>}
          {pwMsg && <p className="text-sm text-emerald-700 mt-3">{pwMsg}</p>}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="w-9 h-9 rounded-xl bg-[#3478C7] text-white flex items-center justify-center shrink-0">
              <Icon name="users" size={17} />
            </span>
            <div>
              <h2 className="font-heading font-bold text-base text-[#142D4E]">Ajouter un utilisateur</h2>
              <p className="text-xs text-[#63625B] mt-0.5">Créez un accès administrateur supplémentaire.</p>
            </div>
          </div>
          <form onSubmit={add} className="space-y-3">
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required className="field" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe (12 caractères minimum)" minLength={12} required className="field" />
            <select value={role} onChange={(e) => setRole(e.target.value)} className="field">
              <option value="admin">admin</option>
              <option value="editor">editor</option>
            </select>
            <button type="submit" disabled={creating} className="btn btn-outline btn-sm w-full justify-center disabled:opacity-60">
              {creating ? <Spinner className="w-3.5 h-3.5" /> : <Icon name="plus" size={15} />}
              Créer l'utilisateur
            </button>
          </form>
          {err && <p className="text-sm text-rose-700 mt-3" role="alert">{err}</p>}
          {msg && <p className="text-sm text-emerald-700 mt-3">{msg}</p>}
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EEE9DF] flex items-center justify-between">
          <h2 className="font-heading font-bold text-base text-[#142D4E]">Comptes administrateurs</h2>
          <span className="text-xs text-[#63625B]">{users.length} compte{users.length > 1 ? "s" : ""}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[420px]">
            <thead className="bg-[#F4F1EA]/80 text-[#63625B] text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Email</th>
                <th className="text-left px-4 py-3 font-semibold">Rôle</th>
                <th className="text-left px-4 py-3 font-semibold">Créé le</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE9DF]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium text-[#252A30]">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#142D4E]/5 text-[#142D4E]">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-[#63625B] text-xs">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
