/**
 * Sends completed Elementor forms to WhatsApp (wa.me) instead of WordPress' admin-ajax.
 * Numbers are the restaurants' own WhatsApp links from the source site's footer.
 */

/** Used by every form that does not pick a restaurant (La Gran Manzana / Torviscas / Mencey line). */
export const DEFAULT_WHATSAPP = "34660292929";

const RESTAURANT_WHATSAPP: Record<string, string> = {
  torviscas: "34660292929",
  "la gran manzana": "34660292929",
  mencey: "34660292929",
  "callao salvaje": "34609790051",
  "playa la arena": "34650423761",
  "la tejita": "34690069768",
  "the duke": "34676506692",
  "the duke shops": "34676506692",
};

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function fieldLabel(form: HTMLFormElement, field: Field): string {
  const label = field.id ? form.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(field.id)}"]`) : null;
  const text = label?.textContent?.replace(/\s+/g, " ").trim();
  if (text && !(field instanceof HTMLInputElement && field.type === "checkbox")) return text;
  return ("placeholder" in field && field.placeholder) || field.name.replace(/^form_fields\[|\]$/g, "");
}

function isVisible(field: Field): boolean {
  return field.type !== "hidden" && field.style.display !== "none" && field.getClientRects().length > 0;
}

/** Elementor marks required fields on the wrapper; some inputs lack the `required` attribute. */
function missingRequired(form: HTMLFormElement): Field | null {
  for (const group of form.querySelectorAll<HTMLElement>(".elementor-field-required")) {
    const field = group.querySelector<Field>("input, select, textarea");
    if (!field || !isVisible(field)) continue;
    const empty = field instanceof HTMLInputElement && field.type === "checkbox" ? !field.checked : !field.value.trim();
    if (empty) return field;
  }
  return null;
}

function formTitle(form: HTMLFormElement): string {
  // popups carry their own heading ("quick booking"); page forms are named by the page
  const popup = form.closest(".elementor-popup-modal");
  const heading = popup?.querySelector(".elementor-heading-title")?.textContent?.replace(/\s+/g, " ").trim();
  return heading || document.title;
}

export interface WhatsAppResult {
  ok: boolean;
  message: string;
}

/** Validates the form, opens WhatsApp with its content and returns the status message to show. */
export function sendFormToWhatsApp(form: HTMLFormElement, lang: string): WhatsAppResult {
  const es = lang.startsWith("es");
  const missing = missingRequired(form);
  if (missing || !form.checkValidity()) {
    (missing ?? form.querySelector<Field>(":invalid"))?.focus();
    form.reportValidity();
    return { ok: false, message: es ? "Por favor, completa los campos obligatorios." : "Please fill in the required fields." };
  }

  let number = DEFAULT_WHATSAPP;
  const lines: string[] = [];
  for (const field of form.querySelectorAll<Field>("input, select, textarea")) {
    if (!field.name.startsWith("form_fields[") || !isVisible(field)) continue;
    if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) {
      // the consent checkbox is a requirement, not content worth sending
      if (field.classList.contains("elementor-acceptance-field") || !field.checked) continue;
    }
    const value = field.value.trim();
    if (!value) continue;
    if (field.name === "form_fields[pick]") number = RESTAURANT_WHATSAPP[value.toLowerCase()] ?? number;
    lines.push(`*${fieldLabel(form, field)}:* ${value}`);
  }

  const text = [`*${formTitle(form)}*`, ...lines, "", location.href].join("\n");
  const url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  const win = window.open(url, "_blank");
  if (win) win.opener = null;
  else location.href = url;
  form.reset();
  return {
    ok: true,
    message: es ? "Abriendo WhatsApp para enviar tu mensaje…" : "Opening WhatsApp to send your message…",
  };
}
