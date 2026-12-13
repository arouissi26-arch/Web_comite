/**
 * paginas.ts — coreografías PROPIAS de cada página (calendario, comunicado,
 * mapa, xat, qui som…). El núcleo común vive en movimiento.ts; aquí solo lo
 * que es de una página concreta. Mismo contrato: nunca se esconde lo que ya
 * se ve (`ctx.debajo`), curvas de tokens (`ctx.salida`, `ctx.vaiven`).
 */
export interface ContextoMovimiento {
  /** Curva de salida (token --ease-out). */
  readonly salida: string;
  /** Curva de vaivén (token --ease-inout). */
  readonly vaiven: string;
  /** true si el elemento está todavía por debajo de la pantalla. */
  readonly debajo: (el: Element) => boolean;
}

export function iniciarPaginas(ctx: ContextoMovimiento): void {
  /* Se rellena por página; mientras tanto no hace nada. */
  void ctx;
}
