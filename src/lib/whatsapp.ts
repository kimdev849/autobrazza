const PHONE = "242067811462"; // Auto Brazza

export function whatsappLink(message: string): string {
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;
}

export function vehicleEnquiryMessage(vehicleName: string, ref?: string): string {
  const refPart = ref ? ` (réf. ${ref})` : "";
  return `Bonjour Auto Brazza, je suis intéressé(e) par le véhicule ${vehicleName}${refPart}. Pouvez-vous me donner plus d'informations ?`;
}