export const ADMIN_LOGIN_EVENT = "ab:open-admin-login";

/** Ouvre uniquement la fenêtre de connexion administrateur (aucune connexion automatique). */
export function openAdminLogin() {
  window.dispatchEvent(new Event(ADMIN_LOGIN_EVENT));
}
