import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { getToken } from "../lib/api";
import { openAdminLogin } from "../lib/adminGate";
import { openAssistant } from "../lib/assistant";

// Délai maximal entre deux clics pour ouvrir la connexion administrateur.
const DOUBLE_CLICK_DELAY = 300;

const navItems = [
  { to: "/", label: "Accueil" },
  { to: "/vehicules", label: "Nos véhicules" },
  { to: "/comparateur", label: "Comparateur" },
  { to: "/a-propos", label: "À propos" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logoClickTimer = useRef<number | null>(null);
  const logoFeedbackTimer = useRef<number | null>(null);
  const [logoPressed, setLogoPressed] = useState(false);

  const showLogoFeedback = () => {
    setLogoPressed(true);
    if (logoFeedbackTimer.current != null) window.clearTimeout(logoFeedbackTimer.current);
    logoFeedbackTimer.current = window.setTimeout(() => {
      logoFeedbackTimer.current = null;
      setLogoPressed(false);
    }, 240);
  };

  const onLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Laisse le comportement natif pour les clics modifiés (nouvel onglet, etc.).
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    showLogoFeedback();
    // Activation clavier : simple retour à l'accueil.
    if (e.detail === 0) {
      if (logoClickTimer.current != null) {
        window.clearTimeout(logoClickTimer.current);
        logoClickTimer.current = null;
      }
      navigate("/");
      return;
    }
    // Deuxième clic dans le délai : ouvre uniquement la connexion admin.
    if (logoClickTimer.current != null) {
      window.clearTimeout(logoClickTimer.current);
      logoClickTimer.current = null;
      // Si un jeton existe, /admin vérifiera sa validité auprès du backend.
      // Sinon, on affiche uniquement la fenêtre de connexion, sans connexion automatique.
      if (getToken()) navigate("/admin");
      else openAdminLogin();
      return;
    }
    // Premier clic : redirection vers l'accueil après le délai de double-clic.
    logoClickTimer.current = window.setTimeout(() => {
      logoClickTimer.current = null;
      navigate("/");
    }, DOUBLE_CLICK_DELAY);
  };

  useEffect(() => {
    return () => {
      if (logoClickTimer.current != null) window.clearTimeout(logoClickTimer.current);
      if (logoFeedbackTimer.current != null) window.clearTimeout(logoFeedbackTimer.current);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 16);
      // Sur mobile, le header s'efface en descendant et revient en remontant.
      if (window.innerWidth < 1024) {
        if (y > 120 && y > lastY + 6) setHidden(true);
        else if (y < lastY - 6 || y < 80) setHidden(false);
      } else {
        setHidden(false);
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("menu-open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.body.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const solid = scrolled || open;
  const light = open || !solid;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[transform,background-color,border-color,box-shadow] duration-300 ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${
          open
            ? "bg-[#0B1A2F] border-b border-white/10"
            : solid
              ? "bg-[#F4F1EA]/95 backdrop-blur-md border-b border-[#DDD6C8] shadow-[0_8px_24px_-18px_rgba(11,26,47,0.5)]"
              : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="container-x flex items-center justify-between h-14 md:h-16 lg:h-20">
          <Link
            to="/"
            className="flex items-center min-w-0 shrink-0 select-none touch-manipulation"
            aria-label="Auto Brazza — Accueil (double-clic pour l'administration)"
            onClick={onLogoClick}
          >
            <span
              className={`inline-flex items-center justify-center rounded-xl bg-white px-2 py-1.5 ring-1 ring-black/5 shadow-[0_6px_18px_-10px_rgba(11,26,47,0.55)] transition-transform duration-150 ${
                logoPressed ? "scale-95 ring-2 ring-[#3478C7]" : "scale-100"
              }`}
            >
              <img
                src="/images/auto-brazza-logo.png"
                alt="Auto Brazza"
                width={1402}
                height={763}
                className="h-9 md:h-10 lg:h-11 w-auto object-contain"
              />
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Navigation principale">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `relative text-sm font-medium transition-colors py-1 ${
                    light
                      ? isActive
                        ? "text-white"
                        : "text-white/75 hover:text-white"
                      : isActive
                        ? "text-[#2A6BB8]"
                        : "text-[#252A30] hover:text-[#2A6BB8]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    <span
                      className={`absolute left-0 -bottom-0.5 h-0.5 rounded-full bg-[#3478C7] transition-all ${
                        isActive ? "w-full opacity-100" : "w-0 opacity-0"
                      }`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:block">
            <Link to="/vehicules" className={light ? "btn btn-light btn-sm" : "btn btn-primary btn-sm"}>
              Découvrir nos véhicules
            </Link>
          </div>

          <button
            type="button"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className={`lg:hidden -mr-1 inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
              open ? "text-white bg-white/10" : light ? "text-white" : "text-[#142D4E]"
            }`}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3.5 w-5" aria-hidden="true">
              <span
                className={`absolute left-0 h-0.5 w-5 rounded bg-current transition-transform duration-300 ${
                  open ? "top-1.5 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 top-1.5 h-0.5 w-5 rounded bg-current transition-opacity duration-200 ${
                  open ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`absolute left-0 h-0.5 w-5 rounded bg-current transition-transform duration-300 ${
                  open ? "top-1.5 -rotate-45" : "top-3"
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      {/* Menu mobile plein écran */}
      <div
        id="mobile-menu"
        className={`lg:hidden fixed inset-0 z-40 bg-[#0B1A2F] text-white transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        <div className="absolute inset-0 bg-grid-dark opacity-25" aria-hidden="true" />
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{ background: "radial-gradient(ellipse 75% 55% at 100% 0%, rgba(52,120,199,0.32) 0%, transparent 62%)" }}
        />
        <nav
          className="relative h-full flex flex-col justify-between px-6 pt-[4.75rem] pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto"
          aria-label="Navigation mobile"
        >
          <ul className="space-y-1">
            {navItems.map((item, i) => (
              <li key={item.to} className={open ? "menu-item" : ""} style={{ animationDelay: `${70 + i * 45}ms` }}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-4 py-3.5 border-b border-white/10 ${
                      isActive ? "text-white" : "text-white/80"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="font-heading font-extrabold text-[1.65rem] tracking-tight">{item.label}</span>
                      <span
                        className={`shrink-0 h-1.5 w-1.5 rounded-full ${isActive ? "bg-[#8FBEF0]" : "bg-white/20"}`}
                        aria-hidden="true"
                      />
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className={`mt-8 ${open ? "menu-item" : ""}`} style={{ animationDelay: "330ms" }}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/45 font-semibold mb-3">Contact direct</p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/vehicules"
                onClick={() => setOpen(false)}
                className="col-span-2 inline-flex items-center justify-center rounded-full bg-[#FAF8F3] px-5 py-3 text-sm font-heading font-semibold text-[#142D4E] active:scale-[0.99] transition-transform"
              >
                Explorer nos véhicules
              </Link>
              <Link
                to="/contact"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center rounded-full border border-white/25 px-4 py-2.5 text-sm font-heading font-semibold text-white active:scale-[0.99] transition-transform"
              >
                Nous écrire
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.setTimeout(() => openAssistant(), 160);
                }}
                className="inline-flex items-center justify-center rounded-full bg-[#3478C7] px-4 py-2.5 text-sm font-heading font-semibold text-white active:scale-[0.99] transition-transform"
              >
                Assistant IA
              </button>
            </div>
            <p className="mt-5 text-xs text-white/45">Brazzaville — Pointe-Noire · République du Congo</p>
          </div>
        </nav>
      </div>
    </>
  );
}
