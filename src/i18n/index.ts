export type Locale = 'ca' | 'es';
export const messages = {
  ca: { skip: 'Ves al contingut', site: 'Comissió de Comunicació de Vagues', description: 'Informació sobre convocatòries de vaga estudiantil.' },
  es: { skip: 'Ir al contenido', site: 'Comisión de Comunicación de Huelgas', description: 'Información sobre convocatorias de huelga estudiantil.' },
} satisfies Record<Locale, Record<string, string>>;
