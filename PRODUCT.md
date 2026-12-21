# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary (confirmed): prospective members, meaning Polish and Filipino business owners, investors, and professionals deciding whether to join PCCP. After the first screen they should explore or apply for membership. Secondary (inferred from the spec, not confirmed as equal weight): embassies, government agencies, and partner chambers judging PCCP's standing.

## Product Purpose
Public bilingual (English and Polish) website of the Polish Chamber of Commerce in the Philippines, a non-profit business chamber. It establishes who PCCP is, shows real activity (launch, delegations, events, news), and routes interested visitors to membership by email. Success: a prospective member leaves convinced PCCP is an established, credible institution and sends an application inquiry.

## Positioning
The institutional bridge between Poland and the Philippines, backed by real events, delegations and institutional cooperation (including the Polish Embassy and PAIH relationships PCCP itself has published). A neighbouring site cannot copy the specific record PCCP has built since its 2025 launch.

## Operating Context
Phase 1 is static: no backend, forms, accounts or payments. All calls to action are email (mailto) plus one external Google Form link pending PCCP confirmation. Hosted on Cloudflare Workers.

## Capabilities and Constraints
- Spec: `PCCP_CLAUDE_v1` (build spec) and `HANDOVER.md` govern. No invented history, leadership, fees, benefits, statistics, partners, events or imagery. Unresolved items render as labelled placeholders (PH-xx).
- No em dashes or en dashes anywhere (copy, comments, docs).
- Content lives in `src/content/` and `src/i18n/`, never hardcoded in components. Polish written by the assistant is draft.
- Brand tokens are provisional: navy, deep navy, red measured from the logo (about #D61B39), warm off-white, slate, gold (dark surfaces only). Red is not used for text on navy.
- Hero video: the client will supply real footage. Until then the hero shows a still poster from PCCP's own photography. Video must be muted, looped, skippable by reduced-motion and data-saver, and must not hurt LCP.
- Undecided: footage file, final logo vector, phone number, vision statement, membership terms.

## Brand Commitments
Name: Polish Chamber of Commerce in the Philippines (PCCP). Official logo: red wordmark with the Philippine sun inside the P (`public/brand/`). Voice: institutional, plain, bilingual.

## Evidence on Hand
Real photography of the 2025 launch, IT Summit, National Day, presidential visit reception, delegations to Malolos and Batangas, community gatherings (`public/assets/img/news/`). Three leader portraits. No testimonials, statistics or member lists exist; do not fabricate them.

## Product Principles
1. Authority comes from record and restraint, not decoration: real events, real names, quiet confidence.
2. Unity: one system across both languages and every page; two nations shown as partners, never as one dominating the other.
3. Never claim what PCCP has not published.
4. Warm, human, institutional: a community of people with standing, not a bureaucracy or a startup.

## Accessibility & Inclusion
WCAG 2.1 AA target. Respect `prefers-reduced-motion` and data-saver for the hero video; captions not needed while it is silent and decorative. Polish and English parity.

## Anti-references (confirmed)
Corporate-startup slick: gradients, neon, SaaS-landing look.
