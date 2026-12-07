/** Instants must contain an offset. Arithmetic uses epoch time; Madrid is for display only. */
export type Strike = { id:string; start:string; end:string; cancelled:boolean };
export type HeroState = {kind:'sense_convocatoria'} | {kind:'programada'|'urgent'|'en_curs'|'finalitzada'|'cancellada'; strike:Strike};
export function computeHeroState(now: Date, strikes: Strike[]): HeroState {
 const time = now.getTime();
 const sorted = [...strikes].sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 const active = sorted.find(s=>!s.cancelled && Date.parse(s.start)<=time && time<Date.parse(s.end));
 if(active) return {kind:'en_curs',strike:active};
 const next = sorted.find(s=>!s.cancelled && Date.parse(s.start)>time);
 if(next) return {kind:Date.parse(next.start)-time<48*60*60*1000?'urgent':'programada',strike:next};
 const latest = sorted.filter(s=>Date.parse(s.start)<=time || s.cancelled).sort((a,b)=>Date.parse(b.start)-Date.parse(a.start))[0];
 return latest ? {kind:latest.cancelled?'cancellada':'finalitzada',strike:latest} : {kind:'sense_convocatoria'};
}
export function formatMadrid(value:string, locale:'ca'|'es') {return new Intl.DateTimeFormat(locale,{timeZone:'Europe/Madrid',dateStyle:'long',timeStyle:'short'}).format(new Date(value));}
