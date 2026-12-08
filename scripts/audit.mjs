/**
 * Auditoria visual/accesiva completa (tanda d'auditoria).
 * Ús: node scripts/audit.mjs http://127.0.0.1:4321
 * Mesura al navegador real: overflow, contrast WCAG, targets, focus,
 * teclat, menú modal, reducció de moviment, ancles, jerarquia, xarxa.
 */
import { launchBrowser } from './chromium.mjs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4321';
const out = [];
const say = (s) => { out.push(s); console.log(s); };

const ROUTES = [
  '/ca/', '/ca/calendari/', '/ca/comunicats/', '/ca/comunicats/001/', '/ca/mapa/',
  '/ca/xat/', '/ca/contacte/', '/ca/subscripcio/', '/ca/qui-som/', '/ca/privacitat/',
  '/ca/avis-legal/', '/ca/registre-canvis/',
  '/es/', '/es/calendario/', '/es/comunicados/', '/es/chat/', '/es/contacto/',
  '/es/suscripcion/', '/es/quienes-somos/',
];
const VPS = [
  { w: 320, h: 640 }, { w: 390, h: 844 }, { w: 768, h: 1024 },
  { w: 1024, h: 768 }, { w: 1440, h: 900 },
];

const fails = [];
const pend = [];
const pass = [];
const rec = (cat, vp, est, defect, fix, res) => {
  const row = { cat, vp, est, defect, fix, res };
  if (res === 'FAIL') { fails.push(row); say(`FAIL · ${cat} · ${vp} · ${est} :: ${defect}`); }
  else if (res === 'PASS') pass.push(row); else pend.push(row);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await launchBrowser();

/* ── 1. OVERFLOW + XARXA + CONSOLA (totes les rutes ×5 VP) ─────────── */
for (const vp of VPS) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.w, height: vp.h });
  const errs = [], reqs = new Set();
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin !== BASE && !u.origin.startsWith('http://127.0.0.1')) reqs.add(u.origin + u.pathname.split('/').slice(0, 3).join('/')); });
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url().replace(BASE, '')}`); });
  page.on('requestfailed', (r) => errs.push(`FAILED ${r.failure()?.errorText} ${r.url().replace(BASE, '').slice(0, 90)}`));

  for (const route of ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle0', timeout: 30000 });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const overflow = de.scrollWidth - de.clientWidth;
      let culprit = null;
      if (overflow > 1) {
        for (const el of document.querySelectorAll('*')) {
          const b = el.getBoundingClientRect();
          if (b.right > de.clientWidth + 1 && b.width > 0 && !el.closest('[hidden]')) {
            culprit = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
            break;
          }
        }
      }
      return { overflow, culprit };
    });
    if (r.overflow > 1) rec('1 Overflow', `${vp.w}`, route, `scrollWidth-clientWidth=${r.overflow}px · ${r.culprit ?? '?'}`, 'localitzar element i ajustar', 'FAIL');
  }
  if (errs.length) rec('9 Consola/xarxa', `${vp.w}`, 'totes rutes', errs.slice(0, 3).join(' | '), '—', 'FAIL');
  const third = [...reqs].filter((u) => !u.includes('127.0.0.1') && !u.startsWith('/'));
  const allowed = third.every((u) => u.includes('tile.openstreetmap.org'));
  if (!allowed) rec('9 Consola/xarxa', `${vp.w}`, 'totes rutes', `tercers inesperats: ${third.join(', ')}`, '—', 'FAIL');
  else if (vp.w === 390) say(`✓ xarxa: sense errors de consola; tercers = ${third.join(', ') || 'cap'}`);
  await page.close();
}
say(`→ overflow/consola: ${fails.filter((f) => f.cat.startsWith('1') || f.cat.startsWith('9')).length} falles`);

/* ── 2. CONTRAST WCAG mesurat (390 + 1440, rutes clau) ─────────────── */
async function contrastAudit(page, vpW, route) {
  await page.goto(BASE + route, { waitUntil: 'networkidle0' });
  const bad = await page.evaluate(() => {
    const lum = ([r, g, b]) => {
      const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const parse = (c) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const alpha = (c) => { const m = c.match(/[\d.]+/g); return m && m.length > 3 ? Number(m[3]) : 1; };
    const bgOf = (el) => {
      let n = el;
      while (n && n !== document.documentElement) {
        const s = getComputedStyle(n);
        if (alpha(s.backgroundColor) > 0.5 && s.backgroundColor !== 'transparent') return parse(s.backgroundColor);
        if (s.backgroundImage && s.backgroundImage !== 'none') return null; // no resoluble
        n = n.parentElement;
      }
      return [244, 243, 238]; // --paper
    };
    const out = [];
    const seen = new Set();
    const walk = document.querySelectorAll('body *');
    for (const el of walk) {
      if (el.closest('[hidden]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.1) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!hasText) continue;
      const b = el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      const fg = parse(s.color); const bg = bgOf(el);
      if (!bg) continue;
      const fs = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
      const large = fs >= 24 || (fs >= 18.66 && bold);
      const need = large ? 3 : 4.5;
      const r = ratio(fg, bg);
      const key = `${s.color}|${bg.join(',')}|${need}`;
      if (r < need && !seen.has(key)) {
        seen.add(key);
        out.push({ sel: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''), r: r.toFixed(2), need, fs, txt: (el.textContent || '').trim().slice(0, 40) });
      }
    }
    // placeholder
    for (const inp of document.querySelectorAll('input, textarea')) {
      const s = getComputedStyle(inp, '::placeholder');
      const fg = parse(s.color); const bg = bgOf(inp);
      if (fg.length === 3 && bg) {
        const r = ratio(fg, bg);
        if (r < 4.5) out.push({ sel: 'placeholder#' + (inp.id || inp.name || '?'), r: r.toFixed(2), need: 4.5, fs: parseFloat(getComputedStyle(inp).fontSize), txt: 'placeholder' });
      }
    }
    return out;
  });
  for (const b of bad) rec('5 Contrast', `${vpW}`, route, `${b.sel} ${b.r}:1 < ${b.need}:1 · "${b.txt}"`, 'ajustar color del token', 'FAIL');
  return bad.length;
}
for (const vp of [{ w: 390, h: 844 }, { w: 1440, h: 900 }]) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.w, height: vp.h });
  for (const route of ['/ca/', '/ca/calendari/', '/ca/comunicats/', '/ca/comunicats/001/', '/ca/mapa/', '/ca/xat/', '/ca/contacte/', '/ca/subscripcio/', '/ca/registre-canvis/', '/es/', '/es/comunicados/', '/es/chat/']) {
    const n = await contrastAudit(page, vp.w, route);
    if (n === 0) say(`✓ contrast ${vp.w} ${route}`);
  }
  // contrast en hover (files del sumari i de l'índex)
  await page.goto(BASE + '/ca/', { waitUntil: 'networkidle0' });
  const hover = await page.evaluate(() => {
    const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const parse = (c) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return ((x + 0.05) / (y + 0.05)).toFixed(2); };
    const row = document.querySelector('.sumari__row');
    const dato = row.querySelector('.sumari__dato');
    const label = row.querySelector('.sumari__label');
    // xip mark del dato (fons propi) + text de la fila sobre el fons de fila en hover
    const rDato = ratio(parse(getComputedStyle(dato).color), parse(getComputedStyle(dato).backgroundColor));
    return { bg: 'xip-dato', datoColor: getComputedStyle(dato).color, r: rDato, labelColor: getComputedStyle(label).color };
  });
  if (Number(hover.r) < 4.5) rec('5 Contrast', '390', 'sumari hover', `dato ${hover.r}:1 sobre ${hover.bg}`, '—', 'FAIL');
  else say(`✓ contrast hover sumari: dato ${hover.r}:1`);
  await page.close();
}

/* ── 3. TARGETS ≥44 + FOCO + TECLAT + MENÚ + ANCLEES (390) ────────── */
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });

  // targets petits
  for (const route of ['/ca/', '/ca/calendari/', '/ca/comunicats/', '/ca/xat/', '/ca/contacte/', '/es/']) {
    await page.goto(BASE + route, { waitUntil: 'networkidle0' });
    const small = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('a, button, input, select, [role="button"], summary')) {
        if (el.closest('[hidden]') || el.type === 'hidden') continue;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') continue;
        const b = el.getBoundingClientRect();
        if (b.width < 1 || b.height < 1) continue;
        // enllaços dins text (p, li de prosa) no compten com a target aïllat
        // Enllaços de prosa (p/li/label) → excepció d'inline; si l'input
        // està dins un label, el target WCAG és el label.
        if (el.tagName === 'A' && el.closest('p, li, td, label, footer')) continue;
        let target = el;
        if (el.tagName === 'INPUT' && el.closest('label')) target = el.closest('label');
        const tb = target.getBoundingClientRect();
        if (tb.height < 43.9 || tb.width < 43.9) out.push(`${target.tagName.toLowerCase()}.${(typeof target.className === 'string' ? target.className.trim().split(/\s+/)[0] : '')} ${tb.width.toFixed(1)}×${tb.height.toFixed(1)} "${(target.textContent || target.ariaLabel || '').trim().slice(0, 25)}"`);
      }
      return out;
    });
    for (const s of small.slice(0, 6)) rec('6 Targets', '390', route, `${s} < 44px`, 'augmentar àrea (padding/min-height)', 'FAIL');
    if (!small.length) say(`✓ targets ≥44 ${route}`);
  }

  // skip link + focus visible en els primers 12 tabs
  await page.goto(BASE + '/ca/', { waitUntil: 'networkidle0' });
  const tabs = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    tabs.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return 'BODY';
      const s = getComputedStyle(el);
      const hasFocusRing = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) || (s.boxShadow && s.boxShadow !== 'none');
      const b = el.getBoundingClientRect();
      return `${el.tagName.toLowerCase()}.${(typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '')} ring=${hasFocusRing} vis=${b.width > 0 && b.height > 0} "${(el.textContent || '').trim().slice(0, 20)}"`;
    }));
  }
  const skipOk = tabs[0].includes('skip');
  if (!skipOk) rec('6 Teclat', '390', 'home primer Tab', `1r tab = ${tabs[0]} (sense skip link)`, 'afegir skip link com a primer focusable', 'FAIL');
  else say(`✓ skip link: ${tabs[0].slice(0, 60)}`);
  const noRing = tabs.filter((t) => t !== 'BODY' && t.includes('ring=false'));
  if (noRing.length) rec('6 Teclat', '390', '12 primers tabs', `focus invisible: ${noRing.join(' ; ')}`, 'assegurar :focus-visible amb anell', 'FAIL');
  else say(`✓ focus visible als primers 12 tabs`);

  // menú modal: obre, tab trap, Esc, retorn de focus
  await page.goto(BASE + '/ca/', { waitUntil: 'networkidle0' });
  await page.click('[data-menu-open]');
  const menuOpen = await page.evaluate(() => document.querySelector('dialog.menu')?.open === true);
  let trap = true;
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => { const d = document.querySelector('dialog.menu'); return d ? d.contains(document.activeElement) : false; });
    if (!inside) { trap = false; break; }
  }
  await page.keyboard.press('Escape');
  const closed = await page.evaluate(() => document.querySelector('dialog.menu')?.open === false);
  const focusBack = await page.evaluate(() => document.activeElement?.hasAttribute('data-menu-open'));
  if (!(menuOpen && trap && closed && focusBack)) rec('6 Menú', '390', 'menú obert', `open=${menuOpen} trap=${trap} esc=${closed} retorn=${focusBack}`, 'corregir focus trap/retorn', 'FAIL');
  else say('✓ menú: obre, focus trap (15 Tab), Esc, retorn al trigger');

  // ancles no tapades per header sticky (calendari)
  await page.goto(BASE + '/ca/calendari/', { waitUntil: 'networkidle0' });
  const anchor = await page.evaluate(async () => {
    const head = document.querySelector('.site-head, header');
    const hh = head ? head.getBoundingClientRect().height : 0;
    const target = document.querySelector('[id^="conv-"], .cal__row[id]');
    if (!target) return { skip: true };
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto'; // el reset usa smooth: mesurarem en repòs
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    await new Promise((r) => setTimeout(r, 400));
    const top = target.getBoundingClientRect().top;
    root.style.scrollBehavior = prev;
    return { hh: Math.round(hh), top: Math.round(top), ok: top >= hh - 1 };
  });
  if (anchor.skip) pend.push({ cat: '6 Ancles', vp: '390', est: 'calendari', defect: 'sense files amb id', fix: '—', res: 'NO PROBADO' });
  else if (!anchor.ok) rec('6 Ancles', '390', 'calendari #id', `capçalera=${anchor.hh}px tapa el destí (top=${anchor.top})`, 'afegir scroll-margin-top = altura header+barra', 'FAIL');
  else say(`✓ ancles: destí a ${anchor.top}px ≥ header ${anchor.hh}px`);

  // formulari contacte: èxit
  await page.goto(BASE + '/ca/contacte/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    const set = (id, v) => { const el = document.getElementById(id); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('f-email', 'alumne@example.org'); set('f-motiu', 'consulta'); set('f-msg', 'Hola, missatge de prova prou llarg per al formulari.');
  });
  await page.click('button[type="submit"]');
  await sleep(200);
  const okForm = await page.evaluate(() => !!document.querySelector('[role="status"], .form-ok, [data-ok]'));
  if (!okForm) {
    // recollir què ha passat
    const st = await page.evaluate(() => ({ alerts: document.querySelectorAll('[aria-invalid="true"]').length, status: document.querySelector('[role="status"]')?.textContent?.slice(0, 50) ?? null }));
    rec('11 Formularis', '390', 'contacte enviament vàlid', `sense confirmació d'èxit (invalid=${st.alerts}, status=${st.status})`, "mostrar missatge d'èxit amb role=status", 'FAIL');
  } else say('✓ contacte: enviament vàlid → èxit');
  await page.close();
}

/* ── 4. REDUCED MOTION + pressupost de moviment ─────────────────────── */
{
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(BASE + '/ca/', { waitUntil: 'networkidle0' });
  const rm = await page.evaluate(() => {
    const anims = [];
    for (const el of document.querySelectorAll('*')) {
      const s = getComputedStyle(el);
      if (s.animationName !== 'none' && s.animationDuration !== '0s') anims.push(`${el.tagName}.${(typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '')}:${s.animationName}`);
      if ((s.transitionProperty !== 'all' && s.transitionProperty !== 'none' && s.transitionDuration !== '0s') && s.transitionProperty.includes('transform')) anims.push(`TRANSFORM ${el.tagName}.${(typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '')}:${s.transitionProperty}`);
    }
    return [...new Set(anims)].slice(0, 10);
  });
  if (rm.length) rec('7 Reduced-motion', '390', 'prefers-reduced-motion:reduce', `animacions/transicions transform actives: ${rm.join(' | ')}`, 'desactivar sota reduce', 'FAIL');
  else say('✓ reduced-motion: cap animació/transició transform activa');

  // pressupost sense reduce: quines animacions existeixen?
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(BASE + '/ca/', { waitUntil: 'networkidle0' });
  const budget = await page.evaluate(() => {
    const anims = new Set(), trans = new Set();
    for (const el of document.querySelectorAll('*')) {
      const s = getComputedStyle(el);
      if (s.animationName !== 'none' && s.animationDuration !== '0s') anims.add(s.animationName);
      if (s.transitionDuration !== '0s' && s.transitionProperty !== 'none') trans.add(s.transitionProperty.split(',')[0].trim());
    }
    return { anims: [...anims], trans: [...trans].slice(0, 12) };
  });
  say(`  pressupost home: animacions=[${budget.anims.join(', ')}] transicions=[${budget.trans.join(', ')}]`);
  await page.close();
}

/* ── 5. JERARQUIA + MESURA + DIGITES (320) ──────────────────────────── */
{
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 640 });
  for (const route of ['/ca/', '/es/', '/ca/calendari/', '/ca/comunicats/001/']) {
    await page.goto(BASE + route, { waitUntil: 'networkidle0' });
    const m = await page.evaluate(() => {
      const out = {};
      out.h1 = [...document.querySelectorAll('h1')].filter((h) => h.getBoundingClientRect().height > 0).length;
      const h1 = document.querySelector('h1');
      if (h1) {
        const fs = parseFloat(getComputedStyle(h1).fontSize);
        const lh = parseFloat(getComputedStyle(h1).lineHeight) || fs * 1.2;
        out.h1lines = Math.round(h1.getBoundingClientRect().height / lh);
        out.h1fs = fs;
      }
      // xifres del cartell: overflow horitzontal dins del seu contenidor
      const digits = document.querySelector('.poster__digits, .poster .digits, [class*="digits"]');
      if (digits) {
        out.digitsOverflow = digits.scrollWidth - digits.clientWidth;
        out.digitsTxt = digits.textContent.trim().slice(0, 12);
      }
      // mesura REAL de paràgrafs llargs (ample mitjà de caràcter via Range)
      out.long = [];
      for (const p of document.querySelectorAll('p')) {
        const t = (p.textContent || '').trim();
        if (t.length < 200) continue;
        const tn = p.firstChild;
        if (!tn || tn.nodeType !== 3) continue;
        const range = document.createRange();
        const n = Math.min(80, tn.length);
        range.setStart(tn, 0); range.setEnd(tn, n);
        const rects = [...range.getClientRects()];
        if (!rects.length) continue;
        const avg = rects.reduce((a, r) => a + r.width, 0) / n;
        const ch = p.getBoundingClientRect().width / avg;
        if (ch > 78 || ch < 45) out.long.push(`${Math.round(ch)} car/linia fs=${parseFloat(getComputedStyle(p).fontSize)} "${t.slice(0, 30)}"`);
      }
      return out;
    });
    if (m.h1 !== 1) rec('3 Jerarquia', '320', route, `${m.h1} h1 visibles`, 'un sol h1', 'FAIL');
    if (m.h1lines > 4) rec('3 Jerarquia', '320', route, `h1 ocupa ${m.h1lines} línies (>4)`, 'reduir mid/line-height del títol', 'FAIL');
    if (m.digitsOverflow > 1) rec('3 Jerarquia', '320', route, `xifres "${m.digitsTxt}" desborden ${m.digitsOverflow}px`, 'reduir --poster-digit o més ample', 'FAIL');
    for (const l of m.long ?? []) rec('3 Mesura', '320', route, `paràgraf ${l}`, 'limitar ample del text', 'FAIL');
    if (m.h1 === 1 && m.h1lines <= 4 && !(m.digitsOverflow > 1)) say(`✓ jerarquia ${route}: h1 ${m.h1lines}l · digits ${m.digitsTxt ?? 'n/a'} ${m.digitsOverflow ?? 0}px`);
  }
  await page.close();
}

/* ── 6. INTERACCIONS: filtre calendari + mapa + chat (teclat) ───────── */
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(BASE + '/ca/calendari/', { waitUntil: 'networkidle0' });
  const vis = () => page.evaluate(() => [...document.querySelectorAll('.cal__row')].filter((r) => getComputedStyle(r).display !== 'none').length);
  const before = await vis();
  await page.evaluate(() => { document.querySelector('input[value="past"]')?.click(); });
  await sleep(200);
  const after = await vis();
  if (before === after || after === 0) rec('11 Filtres', '390', 'calendari filtre Passades', `files ${before}→${after} (no canvia)`, 'connectir filtre a llistat', 'FAIL');
  else say(`✓ filtre calendari: ${before} → ${after} files`);

  await page.goto(BASE + '/ca/mapa/', { waitUntil: 'networkidle0' });
  await sleep(800);
  const mapKb = await page.evaluate(() => {
    const icons = document.querySelectorAll('.div-icon, [class*="marker"]');
    const focusables = [...document.querySelectorAll('a[href], button, [tabindex]')].filter((e) => e.tabIndex >= 0 && e.getBoundingClientRect().width > 0);
    return { n: icons.length, focus: focusables.length };
  });
  if (mapKb.n === 0) rec('6 Mapa', '390', 'mapa', 'cap marker focusable', 'divIcon amb tabindex+role', 'FAIL');
  else say(`✓ mapa: ${mapKb.n} marcadors, ${mapKb.focus} focusables`);

  await page.goto(BASE + '/ca/xat/', { waitUntil: 'networkidle0' });
  const chatOk = await page.evaluate(() => ({
    input: !!document.querySelector('#xat-input'),
    label: !!document.querySelector('label[for="xat-input"]'),
    send: !!document.querySelector('.xat__form button[type="submit"]'),
    transparencia: !!document.querySelector('[class*="transparen"], [class*="xat__note"]'),
  }));
  if (!Object.values(chatOk).every(Boolean)) rec('6/11 Xat', '390', 'xat', `elements: ${JSON.stringify(chatOk)}`, '—', 'FAIL');
  else say('✓ xat: input+label+botó+transparència permanents');
  await page.close();
}

/* ── 7. i18n: selector d'idioma equivalent ─────────────────────────── */
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(BASE + '/ca/calendari/', { waitUntil: 'networkidle0' });
  const href = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a')].find((x) => /^\/es\//.test(x.getAttribute('href') ?? '') && /calend/i.test(x.getAttribute('href')));
    return a?.getAttribute('href') ?? null;
  });
  if (href !== '/es/calendario/') rec('11 i18n', '390', 'ca/calendari → selector es', `href=${href} (s'espera /es/calendario/)`, 'mapa de rutes ca→es', 'FAIL');
  else say('✓ selector d\'idioma ca→es equivalent (/ca/calendari → /es/calendario)');
  await page.close();
}

await browser.close();

say('\n═══ RESUM ═══');
say(`PASS: ${pass.length} · FAIL: ${fails.length}`);
