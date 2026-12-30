import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { apiPost, setToken } from "../lib/api";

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

  const logout = async () => {
    try {
      await apiPost("/api/auth/logout");
    } catch {
      // Même si l'appel échoue, la session locale est supprimée.
    }
    setToken(null);
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F4F1EA]">
      <aside className="md:w-60 md:min-h-screen bg-[#142D4E] text-white flex flex-col md:sticky md:top-0 md:h-screen shrink-0">
        <div className="p-6 border-b border-white/10 flex items-center justify-between md:block">
          <div>
            <Link to="/" className="font-heading font-bold text-lg hover:text-white/90" title="Retour au site public">
              Auto Brazza
            </Link>
            <div className="text-xs text-white/60 mt-1">Administration</div>
          </div>
          <Link
            to="/"
            className="md:hidden text-xs px-3 py-1.5 rounded-full border border-white/25 text-white/80 hover:bg-white/10"
          >
            Voir le site
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1 flex md:block overflow-x-auto md:overflow-visible">
          {nav.map((item) => {
            const active = location.pathname === item.to || (item.to !== "/admin" && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-1">
          <Link
            to="/"
            className="hidden md:block px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            ← Voir le site public
          </Link>
          <button
            onClick={logout}
            className="w-full px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white text-left transition-colors"
          >
            Déconnexion
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
