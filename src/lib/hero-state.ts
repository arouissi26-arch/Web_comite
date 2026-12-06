export type HeroState =
  | "sense_vaga"
  | "vaga_proxima"
  | "vaga_avui"
  | "vaga_finalitzada"
  | "urgent";

export type HeroVaga = {
  estat: "convocada" | "confirmada" | "cancel·lada" | "finalitzada";
  dataInici?: string | Date | undefined;
  dataFi?: string | Date | undefined;
  urgent: boolean;
  published: boolean;
  verified: boolean;
};

function toMilliseconds(value: string | Date | undefined): number | undefined {
  if (value === undefined) return undefined;
  const milliseconds =
    value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(milliseconds) ? undefined : milliseconds;
}

export function deriveHeroState(now: Date, vaga?: HeroVaga): HeroState {
  if (
    !vaga ||
    !vaga.published ||
    !vaga.verified ||
    vaga.estat === "cancel·lada"
  ) {
    return "sense_vaga";
  }

  if (vaga.estat === "finalitzada") return "vaga_finalitzada";
  const startsAt = toMilliseconds(vaga.dataInici);
  const endsAt = toMilliseconds(vaga.dataFi);
  if (startsAt === undefined) return "sense_vaga";
  const nowMs = now.getTime();

  if (endsAt !== undefined && nowMs >= endsAt) return "vaga_finalitzada";
  if (nowMs < startsAt) return vaga.urgent ? "urgent" : "vaga_proxima";
  return vaga.urgent ? "urgent" : "vaga_avui";
}

export function formatDateInMadrid(
  value: string | Date,
  locale: "ca" | "es" | "en",
): string {
  const date = value instanceof Date ? value : new Date(value);
  const dateLocale = { ca: "ca-ES", es: "es-ES", en: "en-GB" }[locale];
  return new Intl.DateTimeFormat(dateLocale, {
    timeZone: "Europe/Madrid",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}
