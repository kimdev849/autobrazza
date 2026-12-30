import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const TOKEN = (import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN as string | undefined)?.trim();

export default function CloudflareAnalytics() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (!TOKEN) return;
    const scriptId = "cf-web-analytics";
    const existing = document.getElementById(scriptId);

    if (isAdmin) {
      if (existing) existing.remove();
      return;
    }

    if (existing) return;

    const script = document.createElement("script");
    script.id = scriptId;
    script.defer = true;
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.setAttribute("data-cf-beacon", JSON.stringify({ token: TOKEN }));
    script.setAttribute("data-spa", "auto");
    document.head.appendChild(script);
  }, [isAdmin]);

  return null;
}