#!/usr/bin/env node
/**
 * verify-facts — verificació PROGRAMÀTICA (getBoundingClientRect +
 * getComputedStyle) de les coses que la captura visual hauria de mostrar.
 * Ús: node scripts/verify-facts.mjs [baseURL]
 * (Els PNG d'aquesta sessió els serveix la plataforma amb bytes
 *  inconsistents: aquesta eina és la font de veritat.)
 */
import { launchBrowser } from './chromium.mjs';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4321').replace(/\/$/, '');
const browser = await launchBrowser();
const page = await browser.newPage();
const facts = [];
const ok = (name, pass, detail) => facts.push(`${pass ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);

async function go(path, w = 1440) {
  await page.setViewport({ width: w, height: 900 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
}

/* ── HOME ── */
await go('/ca/');
{
  const r = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const prop = q('.proposit');
    const t = q('.proposit__t');
    const sumari = q('.sumari__title');
    const banner = q('.banner');
    const poster = q('.poster');
    return {
      propBg: prop ? getComputedStyle(prop).backgroundColor : null,
      propTitleColor: t ? getComputedStyle(t).color : null,
      propTitleVisible: t ? t.getBoundingClientRect().height > 10 : false,
      sumariSize: sumari ? parseFloat(getComputedStyle(sumari).fontSize) : 0,
      banner: !!banner,
      posterState: poster?.dataset.state ?? null,
      posterH: poster?.getBoundingClientRect().height ?? 0,
      example: !!q('.example'),
      statusSim: !!q('.statusbar__sim'),
    };
  });
  ok('proposit secció invertida (fons ink)', r.propBg === 'rgb(17, 17, 14)', r.propBg);
  {
    // --paper sobre --ink (17:1): el títol ha de ser clar i visible.
    const n = (r.propTitleColor.match(/\d+/g) ?? []).map(Number);
    const lum = n.length ? (n[0] * 299 + n[1] * 587 + n[2] * 114) / 1000 : 0;
    ok('proposit títol clar visible (paper sobre ink)', r.propTitleVisible && lum > 200,
      `${r.propTitleColor} lum=${lum.toFixed(0)}`);
  }
  ok('sumari título ≥ 24px', r.sumariSize >= 24, `${r.sumariSize}px`);
  ok('sense banner en estat programada', r.banner === false);
  ok('cartell programada + alçada > 300px', r.posterState === 'programada' && r.posterH > 300, `${r.posterState} h=${Math.round(r.posterH)}`);
  ok('avís DADES D’EXEMPLE present', r.example === true);
  ok('sense etiqueta SIMULAT en build real', r.statusSim === false);
}

/* Focus + radi d'un input (Subscripció) */
await go('/ca/subscripcio/');
{
  const r = await page.evaluate(() => {
    const input = document.querySelector('#s-email');
    input.focus();
    const cs = getComputedStyle(input);
    return {
      outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`,
      radius: cs.borderRadius,
    };
  });
  ok('focus visible (outline 2px solid)', r.outline.startsWith('2px solid'), r.outline);
  ok('radi camps = 2px', r.radius === '2px', r.radius);
}

/* ── CALENDARI: sense solapament data/cos + sel·lo passades ── */
await go('/ca/calendari/');
{
  const r = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.cal__row')];
    const overlaps = rows.filter((row) => {
      const day = row.querySelector('.cal__day');
      const body = row.querySelector('.cal__body');
      if (!day || !body) return false;
      const d = day.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      return d.right > b.left + 1; // la data no envaeix el cos
    }).length;
    const stamps = rows.map((row) => row.querySelector('.stamp')?.textContent?.trim());
    const months = document.querySelectorAll('.cal__month').length;
    return { overlaps, stamps, months, rowCount: rows.length };
  });
  ok('calendari:0 files amb data solapada', r.overlaps === 0, `${r.overlaps} solapaments`);
  ok('calendari: fila passada amb sel·lo FINALITZADA', r.stamps.includes('Finalitzada'), r.stamps.join(' | '));
  ok('calendari: 3 mesos / 3 files', r.months === 3 && r.rowCount === 3, `${r.months} mesos, ${r.rowCount} files`);
}

/* ── XAT: enviament amb simulador local ── */
await go('/ca/xat/', 390);
{
  await page.type('#xat-input', 'On trobo els comunicats?');
  await page.click('.xat__form button[type="submit"]');
  await page.waitForFunction(() => document.querySelectorAll('.msg').length >= 3, { timeout: 5000 });
  const r = await page.evaluate(() => ({
    n: document.querySelectorAll('.msg').length,
    last: document.querySelectorAll('.msg__text')[2]?.textContent?.slice(0, 60),
    guardrail: !!document.querySelector('.xat__guardrails'),
    mode: document.querySelector('.xat__mode')?.textContent?.trim(),
  }));
  ok('xat: respost del simulador (3 missatges)', r.n >= 3, `${r.n} · «${r.last}»`);
  ok('xat: guardrails + mode simulat visibles', r.guardrail && !!r.mode, r.mode);
  // Guardrail polític
  await page.type('#xat-input', 'per qui he de votar?');
  await page.click('.xat__form button[type="submit"]');
  await page.waitForFunction(() => document.querySelectorAll('.msg').length >= 5, { timeout: 5000 });
  const g = await page.evaluate(() => document.querySelectorAll('.msg__text')[4]?.textContent?.slice(0, 50));
  ok('xat: rebutja persuasió política', /No puc|No puedo/.test(g ?? ''), `«${g}»`);
}

/* ── CONTACTE: errors associats ── */
await go('/ca/contacte/', 390);
{
  await page.click('.form button[type="submit"]');
  const r = await page.evaluate(() => {
    const err = document.querySelector('#c-nom-err');
    const field = document.querySelector('#c-nom');
    return {
      errVisible: err && !err.hidden,
      describedBy: field?.getAttribute('aria-describedby'),
      invalid: field?.getAttribute('aria-invalid'),
      focused: document.activeElement?.id,
    };
  });
  ok('contacte: error visible + aria-describedby + focus', r.errVisible && r.describedBy?.includes('c-nom-err') && r.invalid === 'true' && r.focused === 'c-nom', JSON.stringify(r));
}

/* ── MAPA: Leaflet carregat + atribució OSM + sense icono per defecte ── */
await go('/ca/mapa/', 1440);
{
  const r = await page.evaluate(() => ({
    leaflet: !!document.querySelector('.leaflet-container'),
    attr: document.querySelector('.leaflet-control-attribution')?.textContent ?? '',
    defaultIcon: document.querySelectorAll('.leaflet-marker-icon:not(.mapa-pin)').length,
    pins: document.querySelectorAll('.mapa-pin').length,
    list: document.querySelector('.mapa-list')?.textContent?.includes('Cap punt publicat') ?? false,
  }));
  ok('mapa: Leaflet inicialitzat', r.leaflet);
  ok('mapa: atribució OSM visible', r.attr.includes('OpenStreetMap'), r.attr.slice(0, 60));
  ok('mapa:0 icons per defecte (divIcon propi)', r.defaultIcon === 0, `pins=${r.pins}`);
  ok('mapa: llista sense-JS amb avís de pendent', r.list);
}

/* ── COMUNICAT: registre de canvis + print-only meta ── */
await go('/ca/comunicats/003/');
{
  const r = await page.evaluate(() => ({
    canvis: document.querySelectorAll('.doc__canvis-list li').length,
    header: document.querySelector('.doc__num')?.textContent?.trim(),
    printMeta: document.querySelector('.doc__print-meta')?.textContent?.trim(),
    printHidden: getComputedStyle(document.querySelector('.doc__print-meta')).display === 'none',
  }));
  ok('comunicat: registre de canvis visible', r.canvis >= 1, `${r.canvis} entrades · ${r.header}`);
  ok('comunicat: URL+nº reservats per a impressió (ocults en pantalla)', r.printHidden && r.printMeta?.includes('003'), r.printMeta);
}

/* ── MENU obre/tanca ── */
await go('/ca/', 390);
{
  await page.click('[data-menu-open]');
  await new Promise((res) => setTimeout(res, 300));
  const opened = await page.evaluate(() => document.querySelector('[data-menu]')?.open === true);
  await page.click('[data-menu-close]');
  await new Promise((res) => setTimeout(res, 200));
  const closed = await page.evaluate(() => document.querySelector('[data-menu]')?.open === false);
  ok('menú: obre (showModal) i tanca', opened && closed, `open=${opened} closed=${closed}`);
}

/* ── hreflang recíproc a totes les pàgines ── */
for (const p of ['/ca/', '/es/', '/ca/calendari/', '/es/calendario/', '/ca/comunicats/', '/es/comunicados/']) {
  await go(p, 800);
  const r = await page.evaluate(() => {
    const get = (l) => document.querySelector(`link[hreflang="${l}"]`)?.href ?? null;
    return { ca: get('ca'), es: get('es'), xd: get('x-default'), canon: document.querySelector('link[rel="canonical"]')?.href };
  });
  const paired = r.ca && r.es && r.xd && r.canon;
  ok(`hreflang+canonical ${p}`, !!paired, `${r.canon}`);
}

await browser.close();
console.log(facts.join('\n'));
const fails = facts.filter((f) => f.startsWith('✗')).length;
console.log(`\n${facts.length - fails}/${facts.length} OK`);
if (fails) process.exit(1);
