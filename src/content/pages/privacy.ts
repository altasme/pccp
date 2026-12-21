import type { Localized } from "../types";

// DRAFT (PH-12). Written by ALTAVENTURES from the outline in the build spec, for PCCP and its counsel to review.
// It is not legal advice and not a final document. Items marked "to be confirmed" need PCCP's decision.
// The legacy site's privacy page was a generic template that described shops, payments, Matomo and Facebook plugins
// this website does not use, so it was not carried over.
export type PolicySection = { id: string; heading: string; paragraphs: string[]; list?: string[] };
export const PRIVACY_VERSION = "draft-1";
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
        "This website does not contain forms and does not ask you to create an account. PCCP does not collect names, email addresses, or messages through the website itself.",
        "If you email PCCP, PCCP receives your email address and whatever you choose to write. If you use PCCP's online application form, which opens in a separate tab and is run by PCCP on Google Forms, the details you enter there are collected by PCCP through that service.",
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
        "Authorized PCCP representatives. Service providers that help run the website: Cloudflare (hosting and, where enabled, cookieless analytics) and Google (for PCCP's online application form, if you use it).",
        "Providers may process data outside the Philippines.",
      ],
    },
    {
      id: "retention", heading: "How long data is kept",
      paragraphs: ["Retention periods: to be confirmed by PCCP."],
    },
    {
      id: "security", heading: "Security",
      paragraphs: ["The website is served over HTTPS with security headers. It contains no login and stores no personal data of its own."],
    },
    {
      id: "rights", heading: "Your rights",
      paragraphs: ["Under Republic Act No. 10173 you may ask to access, correct, or erase your personal data, object to its processing, and file a complaint with the National Privacy Commission. Write to info@pccp.ph to exercise these rights."],
    },
    {
      id: "cookies", heading: "Cookies and similar storage",
      paragraphs: [
        "This website sets one functional item to remember your language choice (a first-party cookie and local storage entry named pccp-locale). It is not used for tracking and is not shared.",
        "Website analytics, where enabled, use Cloudflare Web Analytics, which is cookieless and does not track individuals across sites.",
        "Links to LinkedIn, Instagram, and Google Forms lead to services with their own privacy policies.",
      ],
    },
    {
      id: "changes", heading: "Changes to this policy",
      paragraphs: ["This draft will be replaced by the version PCCP approves. The version and effective date will be shown here."],
    },
    {
      id: "version", heading: "Version and effective date",
      paragraphs: ["Version: draft 1. Effective date: not yet approved."],
    },
  ],
};
