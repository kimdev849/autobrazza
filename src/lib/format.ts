export function formatFCFA(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value) + " FCFA";
}

export function formatKm(value?: number): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("fr-FR").format(value) + " km";
}