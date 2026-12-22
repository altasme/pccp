// Privacy-preserving event hook. Cloudflare Web Analytics is cookieless and has no custom-event API, so events are
// dispatched as DOM events that a future analytics tool can listen to. No names, emails, or message content, ever.
type EventName = "membership_apply_click" | "language_switch" | "event_registration_click" | "contact_click" | "membership_form_step" | "membership_form_submit" | "membership_payment_report" | "membership_payment_print" | "membership_pay_link_email";

export function track(name: EventName, detail: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pccp:event", { detail: { name, ...detail } }));
}
