// Configuración del sitio. Único lugar donde vive el número de WhatsApp.
// Formato internacional sin "+" (celular argentino: 549 + código de área + número).
export const WA_NUMBER = '5493704053902';

export const waLink = (texto) =>
  `https://wa.me/${WA_NUMBER}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
