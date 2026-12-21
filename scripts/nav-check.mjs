// Client-side navigation check: clicks every internal link from /en/ and fails on a router error screen, console error or 4xx.
// Usage: node scripts/nav-check.mjs [baseUrl]  (serve dist first)
import { createRequire } from "node:module"; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch();
 const base=process.argv[2]||'http://localhost:4173'; let failed=0;
 const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
 const errs=[]; p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,400))); p.on('pageerror',e=>errs.push('PAGEERR '+String(e).slice(0,400)));
 p.on('requestfailed',r=>errs.push('REQFAIL '+r.url()));
 p.on('response',r=>{ if(r.status()>=400) errs.push('HTTP '+r.status()+' '+r.url()); });
 await p.goto(base+'/en/',{waitUntil:'networkidle'}); await p.waitForTimeout(1000);
 const hrefs=await p.$$eval('a[href^="/"]',as=>[...new Set(as.map(a=>a.getAttribute('href')))].filter(h=>!h.includes('.')).slice(0,40));
 console.log(hrefs.length,'links');
 for (const h of hrefs) {
  errs.length=0;
  await p.evaluate(()=>window.scrollTo(0,0));
  const a=p.locator(`a[href="${h}"]:visible`).first();
  if(!(await a.count())) continue;
  await a.click().catch(e=>errs.push('CLICK '+e.message.slice(0,80)));
  await p.waitForTimeout(700);
  const bad=await p.evaluate(()=>/Unexpected Application Error/.test(document.body.innerText));
  if(bad||errs.length) failed++, console.log(h,'BAD',bad,errs.slice(0,3));
  await p.goto(base+'/en/',{waitUntil:'networkidle'}); 
 }
 console.log('nav-check:',failed,'problem(s)'); process.exitCode=failed?1:0;
 await b.close();
})();
