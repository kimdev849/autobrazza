import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { apiGet, apiPost, setToken } from "../lib/api";
import { Icon, Spinner } from "./ui";

const nav = [
  { to: "/admin", label: "Tableau de bord", icon: "dashboard" },
  { to: "/admin/vehicules", label: "Véhicules", icon: "car" },
  { to: "/admin/demandes", label: "Demandes clients", icon: "inbox" },
  { to: "/admin/statistiques", label: "Statistiques", icon: "chart" },
  { to: "/admin/faq", label: "FAQ assistant", icon: "help" },
  { to: "/admin/parametres", label: "Paramètres du site", icon: "settings" },
  { to: "/admin/utilisateurs", label: "Utilisateurs", icon: "users" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    apiGet<{ user?: { email?: string } }>("/api/auth/me")
      .then((r) => setEmail(r?.user?.email || ""))
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiPost("/api/auth/logout");
    } catch {
      // Même si l'appel échoue, la session locale est supprimée.
    }
    setToken(null);
    navigate("/", { replace: true });
  };

  const isActive = (to: string) =>
    location.pathname === to || (to !== "/admin" && location.pathname.startsWith(to));

  const NavList = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Gestion</div>
      {nav.map((item) => {
        const active = isActive(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              active
                ? "bg-white/[0.12] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                : "text-white/65 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#8FBEF0]" />}
            <Icon name={item.icon} size={17} className={active ? "text-[#8FBEF0]" : "text-white/50"} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const SidebarFooter = () => (
    <div className="p-3 border-t border-white/10 space-y-1">
      <Link
        to="/"
        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/65 hover:bg-white/[0.07] hover:text-white transition-colors"
      >
        <Icon name="external" size={16} className="text-white/50" />
        Voir le site public
      </Link>
      <button
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/65 hover:bg-white/[0.07] hover:text-white text-left transition-colors disabled:opacity-60"
      >
        {loggingOut ? <Spinner className="w-4 h-4" /> : <Icon name="logout" size={16} className="text-white/50" />}
        Déconnexion
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F1EA] text-[#252A30]">
      {/* Barre latérale desktop */}
      <aside className="hidden md:flex md:w-[248px] md:shrink-0 flex-col bg-[#10263F] text-white md:sticky md:top-0 md:h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-dark opacity-40 pointer-events-none" aria-hidden="true" />
        <div className="relative px-5 pt-6 pb-5">
          <Link to="/admin" className="flex items-center gap-3 group">
            <span className="bg-white rounded-xl p-2 shadow-sm">
              <img src="/images/auto-brazza-logo.png" alt="Auto Brazza" width={1402} height={763} className="h-8 w-auto object-contain" />
            </span>
            <span className="leading-tight">
              <span className="block font-heading font-extrabold text-[15px] tracking-tight">Auto Brazza</span>
              <span className="block text-[11px] text-white/50 mt-0.5">Espace administration</span>
            </span>
          </Link>
        </div>
        <div className="relative flex-1 flex flex-col min-h-0">
          <NavList />
          <SidebarFooter />
          {email && (
            <div className="relative px-5 pb-4 pt-1 flex items-center gap-2 text-[11px] text-white/45">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="truncate">{email}</span>
            </div>
          )}
        </div>
      </aside>

      {/* En-tête mobile */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-[#10263F]/95 backdrop-blur text-white flex items-center justify-between px-4 h-14 border-b border-white/10">
        <Link to="/admin" className="flex items-center gap-2.5">
          <span className="bg-white rounded-lg p-1.5">
            <img src="/images/auto-brazza-logo.png" alt="Auto Brazza" className="h-5 w-auto object-contain" />
          </span>
          <span className="font-heading font-bold text-sm">Administration</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu administrateur"
          className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center transition-colors"
        >
          <Icon name="menu" size={20} />
        </button>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#0B1A2F]/60 backdrop-blur-sm"
          />
          <aside className="relative h-full w-[270px] max-w-[82vw] bg-[#10263F] text-white flex flex-col shadow-2xl sheet-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <span className="bg-white rounded-xl p-2">
                <img src="/images/auto-brazza-logo.png" alt="Auto Brazza" className="h-7 w-auto object-contain" />
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer le menu"
                className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="flex-1 flex flex-col min-h-0">
              <NavList onNavigate={() => setOpen(false)} />
              <SidebarFooter />
              {email && (
                <div className="px-5 pb-4 flex items-center gap-2 text-[11px] text-white/45">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="truncate">{email}</span>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 overflow-auto pt-14 md:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
