export const ADMIN_LOGIN_EVENT = "ab:open-admin-login";

/** Ouvre la fenêtre de connexion à l'administration (porte d'entrée discrète, pas une sécurité). */
export function openAdminLogin() {
  window.dispatchEvent(new Event(ADMIN_LOGIN_EVENT));
}
