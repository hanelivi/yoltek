/**
 * Configuración de EmailJS.
 *
 * Reemplaza estos 3 valores con los que obtienes en tu cuenta de EmailJS
 * (https://www.emailjs.com/), siguiendo los pasos del README del proyecto:
 *
 *   1. PUBLIC_KEY   -> Account > General > Public Key
 *   2. SERVICE_ID   -> Email Services > (tu servicio de Gmail conectado)
 *   3. TEMPLATE_ID  -> Email Templates > (tu plantilla del formulario de contacto)
 *
 * Estos valores son públicos por diseño (EmailJS los usa así, no son secretos)
 * pero SIEMPRE se debe configurar en el panel de EmailJS una restricción de
 * dominio (Account > Security > Allowed Origins) para que solo tu sitio
 * pueda usarlos.
 */
const EMAILJS_CONFIG = {
  PUBLIC_KEY: "ENdr220_RePhTs1_a",
  SERVICE_ID: "service_056f3q5",
  TEMPLATE_ID: "template_jbliefl",
  AUTOREPLY_TEMPLATE_ID: "",
};

if (window.emailjs) {
  emailjs.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });
}
