// Regenerates src/i18n/DRAFT_PL.md: every UI string with its English source and draft Polish. Run: node scripts/draft-pl.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const L = "src/i18n/locales";
const flat = (o, p = "") => (o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k)) : [[p, o]]);
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
let out = `# Polish drafts awaiting native review

All Polish UI text below was written by the build assistant and is **DRAFT**. It must be reviewed by a native speaker
nominated by PCCP before launch. Polish content fields (news, pages) use a translation status: only \`approved\` Polish is
shown, otherwise the English text is shown with a notice (PH-13).

Content-level Polish carried from the legacy pccp.ph site (overview, mission, goals, membership category lines and
benefits, leadership titles) is marked \`approved\` in code because PCCP already published it, but it has not been
re-verified by PCCP for this build.

Regenerate with \`node scripts/draft-pl.mjs\`. Status for every row: draft.

`;
for (const f of readdirSync(join(L, "en")).filter((x) => x.endsWith(".json")).sort()) {
  const en = flat(JSON.parse(readFileSync(join(L, "en", f), "utf8")));
  const pl = new Map(flat(JSON.parse(readFileSync(join(L, "pl", f), "utf8"))));
  out += `\n## ${f}\n\n| Key | English | Polish (draft) |\n|---|---|---|\n`;
  for (const [k, v] of en) out += `| \`${k}\` | ${cell(v)} | ${cell(pl.get(k) ?? "")} |\n`;
}
writeFileSync("src/i18n/DRAFT_PL.md", out);
console.log("DRAFT_PL.md written");
