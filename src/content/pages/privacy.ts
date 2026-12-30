import type { Localized } from "../types";

// DRAFT (PH-12). Written by ALTAVENTURES from the outline in the build spec, for PCCP and its counsel to review.
// It is not legal advice and not a final document. Items marked "to be confirmed" need PCCP's decision.
// The legacy site's privacy page was a generic template that described shops, payments, Matomo and Facebook plugins
// this website does not use, so it was not carried over.
export type PolicySection = { id: string; heading: string; paragraphs: string[]; list?: string[] };
export const PRIVACY_VERSION = "draft-4";
export const PRIVACY: Localized<PolicySection[]> = {
  pl: null,
  en: [
    {
      id: "who", heading: "Who we are and how to contact us",
      paragraphs: [
        "This website is operated by the Polish Chamber of Commerce in the Philippines (PCCP), Bldg. 1, One Fort Santiago, Sta. Clara Street, Intramuros, Manila 1002. Questions about privacy can be sent to info@pccp.ph.",
        "PCCP's privacy contact or Data Protection Officer: to be confirmed.",
      ],
    },
    {
      id: "collect", heading: "What this website collects",
      paragraphs: [
        "This website does not ask you to create an account. It has one form: the membership application form.",
        "If you apply for membership through that form, PCCP collects what you enter: the type of membership; your name, position, email address and phone number; your organization's name, registration number, Tax Identification Number, industry, business address and website; optionally the name, position, email address and phone number of your company representative; your answers about your connection to Polish and Philippine business, your expectations and your contribution; and your confirmations. If you report your membership fee transfer on the payment screen, PCCP also stores the payment receipt you upload (a photo, screenshot or PDF of the transfer confirmation), the date of the transfer and, if you give it, the name on the paying account. The receipt is kept privately and only PCCP's administrators can view it; it is deleted together with your application. PCCP also stores the date of the application, the language of the form, your browser type, and a one-way hash of your IP address that changes daily and is used only to limit repeated submissions. Your IP address itself is not stored.",
        "If you email PCCP, PCCP receives your email address and whatever you choose to write.",
        "Like any web service, the hosting provider processes technical data needed to deliver pages, such as IP address, browser type, and the time of the request.",
      ],
    },
    {
      id: "why", heading: "Why data is used",
      paragraphs: ["To answer your enquiry, to review a membership application, to keep the website secure, and to understand in aggregate how the website is used."],
    },
    {
      id: "basis", heading: "Legal basis",
      paragraphs: ["To be confirmed by PCCP and its counsel under the Data Privacy Act of 2012 (Republic Act No. 10173)."],
    },
    {
      id: "access", heading: "Who can access it",
      paragraphs: [
        "Authorized PCCP representatives, including the Board of the Chamber when it reviews applications. They read applications in a password-protected administration area of this website, which records who changed what. Service providers that help run the website: Cloudflare (hosting, the database that stores membership applications, storage for images published on the website, and, where enabled, cookieless analytics).",
        "Providers may process data outside the Philippines.",
      ],
    },
    {
      id: "retention", heading: "How long data is kept",
      paragraphs: ["Retention periods, including how long membership applications are kept after a decision: to be confirmed by PCCP."],
    },
    {
      id: "security", heading: "Security",
      paragraphs: ["The website is served over HTTPS with security headers. Membership applications are sent over HTTPS and stored in a database that cannot be read from the public website; only authorized PCCP representatives will have access to it."],
    },
    {
      id: "rights", heading: "Your rights",
      paragraphs: ["Under Republic Act No. 10173 you may ask to access, correct, or erase your personal data, object to its processing, and file a complaint with the National Privacy Commission. Write to info@pccp.ph to exercise these rights."],
    },
    {
      id: "cookies", heading: "Cookies and similar storage",
      paragraphs: [
        "This website sets one functional item to remember your language choice (a first-party cookie and local storage entry named pccp-locale). It is not used for tracking and is not shared.",
        "While you fill in the membership application form, your answers are kept in your browser's session storage for that tab only, so they are not lost if the page reloads. They are removed when you submit, and when you close the tab. After you submit, your application reference and payment details stay in that tab's session storage so the payment screen remains available until you close it.",
        "Website analytics, where enabled, use Cloudflare Web Analytics, which is cookieless and does not track individuals across sites.",
        "Links to LinkedIn and Instagram lead to services with their own privacy policies.",
      ],
    },
    {
      id: "changes", heading: "Changes to this policy",
      paragraphs: ["This draft will be replaced by the version PCCP approves. The version and effective date will be shown here."],
    },
    {
      id: "version", heading: "Version and effective date",
      paragraphs: ["Version: draft 4. Effective date: not yet approved."],
    },
  ],
};
