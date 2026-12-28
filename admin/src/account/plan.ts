// The website service account shown in Admin, Account: the domain and the upgrades ALTAVENTURES offers PCCP.
// Prices and terms as given by ALTAVENTURES (2026-12-28). Edit here; nothing in this file is sent to the server.

export const ACCOUNT = {
  domain: "pccp.ph",
  /** Next .ph renewal date as an ISO date (for example "2027-11-25"); null shows "To be confirmed". */
  renewalDate: null as string | null,
  renewalPrice: "₱1,800.00",
  renewalNote: ".ph domain renewal is excluded in the service package.",
};

/** Who to reach to upgrade: WhatsApp and Viber on the same number. */
export const UPGRADE_CONTACT = {
  name: "ALTAVENTURES",
  phone: "+639212836683",
  phoneDisplay: "+63 921 283 6683",
};

export type UpgradeGroup = "Email" | "Features" | "Support and development";
export type Upgrade = { id: string; group: UpgradeGroup; name: string; price: string; terms: string; icon: string };

export const UPGRADES: Upgrade[] = [
  { id: "business-webmail", group: "Email", icon: "mail", name: "Business Webmail", price: "₱1,500 / year",
    terms: "1 main inbox, unlimited users. Additional inboxes ₱300 / year each." },
  { id: "team-webmail", group: "Email", icon: "inboxes", name: "Team Webmail", price: "₱1,999 / year",
    terms: "3 inboxes, unlimited users. Additional inboxes ₱300 / year each." },
  { id: "email-notifications", group: "Email", icon: "send", name: "Business & Customer Email Notifications", price: "From ₱1,500 / year",
    terms: "Up to 3,000 transactional or marketing emails per month." },
  { id: "payment-gateway", group: "Features", icon: "card", name: "Payment Gateway Integration", price: "₱3,000 one-time",
    terms: "Registration not included." },
  { id: "booking", group: "Features", icon: "calendar", name: "Booking System", price: "₱5,000 one-time",
    terms: "" },
  { id: "support-standard", group: "Support and development", icon: "lifebuoy", name: "Standard Dedicated Tech Support", price: "₱1,000 / month",
    terms: "Billed annually." },
  { id: "support-priority", group: "Support and development", icon: "headset", name: "Priority Tech Support", price: "₱3,500 / month",
    terms: "Billed annually." },
  { id: "support-exclusive", group: "Support and development", icon: "crown", name: "Exclusive Tech Support", price: "Subject to quote",
    terms: "" },
  { id: "custom-development", group: "Support and development", icon: "code", name: "Custom Development", price: "Subject to quote",
    terms: "" },
];
