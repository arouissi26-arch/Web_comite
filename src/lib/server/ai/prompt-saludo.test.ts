import { describe, expect, it } from 'vitest';
import { JSON_INSTRUCTION, SYSTEM_PROMPT } from './chat';

/*
 * ── EL PROMPT ES PARTE DEL PRODUCTO ───────────────────────────────────────
 *
 * Estos tres fallos se vieron EN PANTALLA, no en un test:
 *   · «hola» recibía el regaño de ámbito en vez de un saludo;
 *   · «cuánto falta para la vaga» decía «no consta» con la fecha delante,
 *     porque el prompt exigía que la respuesta saliera LITERALMENTE del
 *     contexto y una resta de días no es literal;
 *   · el mismo regaño se disparaba con una pregunta legítima.
 *
 * El prompt vive en una constante; aquí se comprueba que las reglas que
 * arreglaron aquello siguen escritas. Si alguien las borra, esto se pone rojo.
 */
describe('el prompt deja claro lo que antes no', () => {
  it('dice que un saludo se saluda y no es estar fuera de lugar', () => {
    expect(SYSTEM_PROMPT).toMatch(/SALUDAR NO ES ESTAR FORA DE LLOC/);
    expect(SYSTEM_PROMPT).toMatch(/es respon saludant/);
  });

  it('dice que un saludo cuenta como pregunta legítima del centro', () => {
    expect(JSON_INSTRUCTION).toMatch(/salutació/i);
    expect(JSON_INSTRUCTION).toMatch(/SÍ és true/);
  });

  it('permite calcular días a partir de una fecha del contexto', () => {
    expect(SYSTEM_PROMPT).toMatch(/CALCULAR A PARTIR D'UNA DATA/);
    expect(SYSTEM_PROMPT).toMatch(/resta/);
    expect(JSON_INSTRUCTION).toMatch(/resta de dies/);
  });

  it('sigue prohibiendo inventarse una fecha', () => {
    /* La parte que NO se puede perder al relajar la anterior. */
    expect(SYSTEM_PROMPT).toMatch(/inventar-te una data que no aparegui al CONTEXT/);
  });

  it('pide ser útil: respuesta parcial, orientar y seguir la conversación', () => {
    expect(SYSTEM_PROMPT).toMatch(/Una resposta parcial val més que un «no ho sé»/);
    expect(SYSTEM_PROMPT).toMatch(/missatges anteriors/);
    expect(SYSTEM_PROMPT).toMatch(/com funciona la web/);
  });
});
