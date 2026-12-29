import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { setToken } from "../lib/api";

const nav = [
  { to: "/admin", label: "Tableau de bord" },
  { to: "/admin/vehicules", label: "Véhicules" },
  { to: "/admin/demandes", label: "Demandes IA" },
  { to: "/admin/faq", label: "FAQ assistant" },
  { to: "/admin/parametres", label: "Paramètres" },
  { to: "/admin/utilisateurs", label: "Utilisateurs" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const logout = () => {
    setToken(null);
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen flex bg-[#F4F1EA]">
      <aside className="w-60 bg-[#142D4E] text-white flex flex-col">
        <div className="p-6 border-b border-white/10">
          <div className="font-heading font-bold text-lg">Auto Brazza</div>
          <div className="text-xs text-white/60 mt-1">Administration</div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {nav.map((item) => {
            const active = location.pathname === item.to || (item.to !== "/admin" && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10">
          <button
            onClick={logout}
            className="w-full px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white text-left"
          >
            Déconnexion
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}