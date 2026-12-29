import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../lib/api";

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [msg, setMsg] = useState("");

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

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-heading font-bold text-2xl text-[#252A30] mb-6">Utilisateurs</h1>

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