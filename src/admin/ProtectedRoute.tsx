import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { apiGet, getToken, setToken } from "../lib/api";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "ok" | "denied">(getToken() ? "checking" : "denied");

  useEffect(() => {
    if (state !== "checking") return;
    let alive = true;
    apiGet("/api/auth/me")
      .then(() => {
        if (alive) setState("ok");
      })
      .catch(() => {
        // Jeton absent, expiré ou invalide côté serveur : on le supprime.
        setToken(null);
        if (alive) setState("denied");
      });
    return () => {
      alive = false;
    };
  }, [state]);

  if (state === "checking") {
    return <div className="min-h-screen flex items-center justify-center bg-[#F4F1EA] text-[#252A30]/50 text-sm">Vérification de la session…</div>;
  }
  // Non connecté : retour au site public, avec ouverture de la fenêtre de connexion.
  if (state === "denied") return <Navigate to="/" replace state={{ adminLogin: Date.now() }} />;
  return <>{children}</>;
}
