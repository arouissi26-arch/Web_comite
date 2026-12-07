import { describe, expect, it } from 'vitest';
import { computeHeroState, formatMadrid } from './hero';
const s={id:'x',start:'2026-03-29T10:00:00+02:00',end:'2026-03-29T12:00:00+02:00',cancelled:false};
describe('computeHeroState',()=>{
 it('sin convocatoria',()=>expect(computeHeroState(new Date(),[]).kind).toBe('sense_convocatoria'));
 it('el umbral de 48 horas es estricto',()=>{expect(computeHeroState(new Date('2026-03-27T08:00:00Z'),[s]).kind).toBe('programada');expect(computeHeroState(new Date('2026-03-27T08:01:00Z'),[s]).kind).toBe('urgent')});
 it('gestiona inicio y fin',()=>{expect(computeHeroState(new Date(s.start),[s]).kind).toBe('en_curs');expect(computeHeroState(new Date(s.end),[s]).kind).toBe('finalitzada')});
 it('muestra cancelación',()=>expect(computeHeroState(new Date('2026-03-28T08:00:00Z'),[{...s,cancelled:true}]).kind).toBe('cancellada'));
 it('usa Madrid durante el cambio horario',()=>expect(formatMadrid('2026-03-29T08:00:00Z','es')).toContain('10:00'));
});
