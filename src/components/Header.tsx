import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const navItems = [
  { to: "/", label: "Accueil" },
  { to: "/vehicules", label: "Nos véhicules" },
  { to: "/comparateur", label: "Comparateur" },
  { to: "/showroom", label: "Showroom 3D" },
  { to: "/a-propos", label: "À propos" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Every public page opens on a dark showroom scene (the home journey starts there too).
  const overDark = true;
  const solid = scrolled || open || !overDark;
  const light = overDark && !solid;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        solid
          ? "bg-[#F4F1EA]/95 backdrop-blur-md border-b border-[#DDD6C8] shadow-[0_8px_24px_-18px_rgba(11,26,47,0.5)]"
          : "bg-transparent"
      }`}
    >
      <div className="container-x flex items-center justify-between h-16 md:h-20">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Auto Brazza — Accueil">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#142D4E] text-white font-heading font-bold text-sm tracking-tight">
            AB
          </span>
          <span className="leading-none">
            <span className={`block font-heading font-extrabold text-lg tracking-tight ${light ? "text-white" : "text-[#142D4E]"}`}>
              Auto Brazza
            </span>
            <span className={`block text-[10px] uppercase tracking-[0.22em] mt-1 ${light ? "text-white/60" : "text-[#63625B]"}`}>
              Véhicules d'occasion
            </span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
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

        <div className="hidden xl:block">
          <Link
            to="/vehicules"
            className={light ? "btn btn-light btn-sm" : "btn btn-primary btn-sm"}
          >
            Découvrir nos véhicules
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          className={`lg:hidden p-2 rounded-md ${light ? "text-white" : "text-[#142D4E]"}`}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M6 18L18 6" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-[#FAF8F3] border-t border-[#DDD6C8]">
          <div className="container-x py-4 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-base font-medium ${
                    isActive ? "bg-[#E9E2D4] text-[#2A6BB8]" : "text-[#252A30]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/vehicules"
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-3"
            >
              Découvrir nos véhicules
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
