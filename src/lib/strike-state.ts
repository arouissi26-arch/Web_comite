/** Pure state calculation; day boundaries use Europe/Madrid, not the viewer's zone. */
export type HeroState = "sense_vaga" | "vaga_proxima" | "vaga_avui" | "vaga_finalitzada" | "urgent";
export type Strike = { status: string; source: string; idioma: string; estat: string; dataInici?: string; dataFi?: string; verificatEl?: string; fontOficialUrl?: string; urgent: boolean };
const madridDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
export function stateFor(strike: Strike | undefined, now: Date): HeroState {
  if (!strike || strike.status !== "published" || strike.source !== "client" || !strike.verificatEl || !strike.fontOficialUrl || !strike.dataInici || strike.estat === "cancel·lada") return "sense_vaga";
  const start = new Date(strike.dataInici);
  if (!Number.isFinite(start.getTime())) return "sense_vaga";
  const end = strike.dataFi ? new Date(strike.dataFi) : undefined;
  if (end && (!Number.isFinite(end.getTime()) || end.getTime() < start.getTime())) return "sense_vaga";
  if (strike.estat === "finalitzada" || (end ? now.getTime() > end.getTime() : madridDay(now) > madridDay(start))) return "vaga_finalitzada";
  if (madridDay(now) >= madridDay(start)) return "vaga_avui";
  return strike.urgent ? "urgent" : "vaga_proxima";
}
export function selectStrike<T extends Strike>(strikes: T[], locale: string, now: Date): T | undefined {
  const candidates = strikes.filter((s) => s.idioma === locale && stateFor(s, now) !== "sense_vaga");
  const active = candidates.filter((s) => stateFor(s, now) !== "vaga_finalitzada").sort((a, b) => Date.parse(a.dataInici!) - Date.parse(b.dataInici!));
  if (active.length) return active[0];
  return candidates.sort((a, b) => Date.parse(b.dataInici!) - Date.parse(a.dataInici!))[0];
}
