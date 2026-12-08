/**
 * hero-page — dades resoltes del cartell per a les pàgines.
 * Aquí es combina: contingut (collections) + màquina d'estats (pura) +
 * simulació (?sim en dev / CCV_SIM en build) + cadenes localitzades.
 *
 * Simulació (mai a producció sense voler-ho):
 *  - `astro dev`: cookie `ccv_sim=<estat>` (la posa scripts/capture-site.mjs).
 *    Motiu: en output static Astro.url NO conserva la query (?sim=…),
 *    verificat amb Astro 7.4.1; Astro.cookies sí llegeix la cookie.
 *  - build de demo: flag `CCV_SIM=<estat>` (l'HTML estàtic no llegeix res)
 *  - qualsevol estat forçat mostra l'etiqueta «SIMULAT» a la barra d'estat.
 */
import { getCollection } from 'astro:content';
import { SITE } from '../config/site';
import { STAMPS, t, type Locale } from '../i18n';
import { computeHeroState, type HeroComputed, type HeroState, type VagaInput } from './hero-state';
import {
  formatDate,
  formatRemaining,
  formatShortDate,
  formatTime,
  zonedToUtc,
} from './tz';

const STATES: readonly HeroState[] = [
  'sense',
  'programada',
  'urgent',
  'encurs',
  'finalitzada',
  'cancelada',
];

export function isHeroState(v: string): v is HeroState {
  return (STATES as readonly string[]).includes(v);
}

export interface HeroPageData {
  computed: HeroComputed;
  /** Estat resolt (després de la simulació, si n'hi ha). */
  state: HeroState;
  /** true si l'estat ve forçat (query/flag) → etiqueta «SIMULAT». */
  simMode: boolean;
  /** Banner global <48 h (només amb estat resolt urgent). */
  urgency: boolean;
  /** Hi ha entrades example:true en alguna col·lecció → avís visible. */
  example: boolean;
  /* ── cadenes per al cartell ── */
  dateText: string | null;
  digits: string | null;
  unit: string | null;
  countdown: string | null;
  countdownTargetIso: string | null;
  time: string | null;
  place: string | null;
  convener: string | null;
  /** Només estat sense: darrera actualització (data de build). */
  note: string | null;
}

export async function getHeroPage(lang: Locale): Promise<HeroPageData> {
  const [vagues, comunicats] = await Promise.all([
    getCollection('vagues'),
    getCollection('comunicats'),
  ]);
  const example = [...vagues, ...comunicats].some((e) => e.data.example === true);

  const inputs: VagaInput[] = vagues.map((v) => ({
    id: v.id,
    inici: v.data.inici,
    fi: v.data.fi,
    cancelada: v.data.cancelada,
    pendent: v.data.pendent,
  }));
  const computed = computeHeroState(new Date(), inputs);

  /* ── simulació ── */
  let state = computed.state;
  let simMode = false;
  if (SITE.simEnabled) {
    const forced =
      SITE.simState !== null && isHeroState(SITE.simState) ? SITE.simState : null;
    if (forced !== null) {
      state = forced;
      simMode = true;
    }
  }

  const vaga = computed.vaga;
  const now = new Date();
  const s = {
    days: t('posterDays', lang),
    hours: t('posterHours', lang),
    minutes: t('posterMinutes', lang),
    lastUpdate: t('lastUpdate', lang),
    nowLabel: t('nowLabel', lang),
  };

  const startUtc = vaga ? zonedToUtc(vaga.inici) : null;

  /* ── cadenes segons l'estat resolt ── */
  let dateText: string | null = null;
  let digits: string | null = null;
  let unit: string | null = null;
  let countdown: string | null = null;
  let countdownTargetIso: string | null = null;
  let time: string | null = null;
  let place: string | null = null;
  let convener: string | null = null;
  let note: string | null = null;

  if (vaga && startUtc && state !== 'sense') {
    dateText = formatDate(startUtc, lang);
    time = formatTime(startUtc, lang);

    // Camps lliures (opcionals; mai inventem punts reals).
    const full = vagues.find((v) => v.id === vaga.id);
    place = full?.data.punt_concentracio || null;
    convener = full?.data.convocant || null;

    const dd = String(startUtc.getDate()).padStart(2, '0');
    const mm = String(startUtc.getMonth() + 1).padStart(2, '0');

    if (state === 'programada' || state === 'urgent') {
      const mins = Math.max(0, Math.round((startUtc.getTime() - now.getTime()) / 60_000));
      if (mins >= 24 * 60) {
        digits = String(Math.floor(mins / (60 * 24))).padStart(2, '0');
        unit = s.days;
      } else if (mins >= 60) {
        digits = String(Math.floor(mins / 60)).padStart(2, '0');
        unit = s.hours;
      } else {
        digits = String(mins).padStart(2, '0');
        unit = s.minutes;
      }
      countdown = formatRemaining(now, startUtc, lang);
      countdownTargetIso = startUtc.toISOString();
      // Simulació d'urgència amb data real llunyana: el compte literal es
      // recalcula contra un objectiu simulat (l'etiqueta SIMULAT ho avisa).
      if (state === 'urgent' && mins > 48 * 60) {
        const simTarget = new Date(now.getTime() + 47 * 60 * 60 * 1000 + 13 * 60 * 1000);
        countdown = formatRemaining(now, simTarget, lang);
        countdownTargetIso = simTarget.toISOString();
        digits = '47';
        unit = s.hours;
      }
    } else if (state === 'encurs') {
      digits = STAMPS[lang].encurs;
      unit = null;
    } else if (state === 'finalitzada' || state === 'cancelada') {
      digits = `${dd}.${mm}`;
      unit = t(state === 'finalitzada' ? 'posterEnded' : 'posterCancelled', lang);
    }
  }

  if (state === 'sense') {
    note = `${s.lastUpdate}${formatShortDate(now, lang)} · ${formatTime(now, lang)}`;
  }

  const urgency = state === 'urgent';

  return {
    computed,
    state,
    simMode,
    urgency,
    example,
    dateText,
    digits,
    unit,
    countdown,
    countdownTargetIso,
    time,
    place,
    convener,
    note,
  };
}
