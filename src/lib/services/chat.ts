/**
 * Chat: contrato + simulación local + adaptador a API (sin conectar).
 *
 * Reglas que el contrato NO permite romper:
 * - El alcance es la información publicada en este web. Si no está, se dice.
 * - Dos guardarraíles explícitos y visibles: persuasión política y
 *   asesoramiento legal. No se responde «con neutralidad»: se rechaza y se
 *   redirige al dato publicado.
 * - La clave de la API nunca viaja al cliente: el adaptador habla con
 *   `/api/chat` y es el servidor quien tiene la clave.
 */

export type ChatRole = "ia" | "you";

export interface ChatMessage {
  role: ChatRole;
  text: string;
  /** Motivo del guardarraíl, si lo hay (para etiquetarlo en la interfaz). */
  guardrail?: "political" | "legal" | "unknown";
}

export interface ChatReply {
  text: string;
  guardrail?: "political" | "legal" | "unknown";
}

export interface ChatProvider {
  readonly mode: "simulated" | "live";
  send(message: string, history: ChatMessage[]): Promise<ChatReply>;
}

/** Aviso que la interfaz muestra siempre mientras el modo sea simulado. */
export const CHAT_IS_SIMULATED = true;

const LEGAL =
  /\b(legal|llei|ley|denuncia|denúncia|advocat|abogad|judici|juicio|contracte|multa|sanci|conseqüèn|consecuenc)/i;
/**
 * Persuasión / captación. Comprobado: «Has de sumar-te a la vaga, és el teu
 * deure» caía en el texto genérico de «no ho tinc publicat» y el guardarraíl
 * no se veía. La comisión no pide a nadie que se sume ni que no se sume, así
 * que también se rechaza lo que empuja a hacerlo.
 */
const PERSUASION =
  /\b(has de|haz de|has d'|hauries de|deber[íi]as|tens el deure|es tu deber|és el teu deure|heu de|ten[ée]is que|hay que sumarse|suma-te|súmate|no hi vagis|no vayas|no facis|convenç|convence|convéncel)/i;
const POLITICAL =
  /\b(independent|indepe|esquerra|dreta|derecha|feixis|fascis|podem|vox|psc|pp\b|erc|junts|partit|partido|opinió|opinas|creus que|què en penses|que piensas|millor partit)/i;
const ABOUT =
  /\b(vaga|huelga|convoca|convocat|quan|cuándo|cuan|procediment|procedimiento|requisit|requisito|concentració|concentración|comunicat|comunicado|pdf|horari|horario|on és|dónde|donde|centre|centro)/i;

/**
 * Simulación: respuestas guionizadas a partir de lo que hay publicado. No
 * inventa fechas ni cifras: las que da vienen de los datos de la web.
 */
export function simulatedProvider(data: {
  nextDate?: string | undefined;
  lastNumber?: number | undefined;
  point?: string | undefined;
  procedurePending: boolean;
}): ChatProvider {
  return {
    mode: "simulated",
    async send(message: string): Promise<ChatReply> {
      await new Promise((r) => setTimeout(r, 350));
      const m = message.trim();
      if (m.length < 3) {
        return { text: "Escriu una pregunta una mica més llarga, si us plau." };
      }
      if (LEGAL.test(m)) {
        return {
          text: "No puc donar assessorament legal. El procediment i els requisits que publica el centre són al calendari; per a un cas concret, pregunta a la direcció o a una persona adulta de confiança.",
          guardrail: "legal",
        };
      }
      if (PERSUASION.test(m)) {
        return {
          text: "No dic a ningú què ha de fer. La comissió informa de les convocatòries d'altres organitzacions i no demana que hi vagis ni que no hi vagis; la decisió és teva.",
          guardrail: "political",
        };
      }
      if (POLITICAL.test(m)) {
        return {
          text: "Aquesta pregunta demana una opinió política i no la puc respondre. Puc dir-te què diu la convocatòria, qui la convoca i quins comunicats hi ha publicats.",
          guardrail: "political",
        };
      }
      // Sin la `i`, «Quan és la propera vaga?» (mayúscula) caía al mensaje
      // genérico: la prueba funcional lo detectó.
      if (/quan|cu[aá]ndo|data|fecha|dia\b|día/i.test(m) && /vaga|huelga|convoca/i.test(m)) {
        return {
          text: data.nextDate
            ? `La propera convocatòria publicada és: ${data.nextDate}. Si canvia, el calendari i el cartell de la portada són el primer lloc on apareixerà.`
            : "Ara mateix no hi ha cap convocatòria futura publicada.",
        };
      }
      if (/procediment|procedimiento|requisit|requisito|com (ho )?faig|c[oó]mo/i.test(m)) {
        return {
          text: data.procedurePending
            ? "Els requisits concrets del centre estan pendents de confirmar i no els publico fins que ho estiguin. El que sí que puc dir és que la comissió informa, però no gestiona permisos ni justificants: això és de la direcció."
            : "El procediment publicat és al calendari, a l'apartat «Procediment per exercir el dret».",
        };
      }
      if (/concentra|punt|donde|on és/i.test(m)) {
        return {
          text: data.point
            ? `El punt de concentració publicat és: ${data.point}. Les coordenades estan pendents de confirmar, així que la pàgina del mapa mostra la llista a més del mapa.`
            : "No hi ha cap punt de concentració publicat.",
        };
      }
      if (/comunicat|comunicado|pdf/i.test(m)) {
        return {
          text: data.lastNumber
            ? `L'últim comunicat publicat és el ${String(data.lastNumber).padStart(3, "0")}. Cada comunicat té el seu registre de canvis i es pot descarregar en PDF des de la seva pàgina.`
            : "Encara no hi ha cap comunicat publicat.",
        };
      }
      if (ABOUT.test(m)) {
        return {
          text: "Tinc publicades les dates, els comunicats, els punts de concentració i el procediment (aquest últim, pendent de confirmar). No tinc cap altra informació del centre.",
        };
      }
      return {
        text: "Això no ho tinc publicat al web. No ho invento: consulta el calendari o els comunicats, o escriu-nos per correu.",
        guardrail: "unknown",
      };
    },
  };
}

/**
 * Adaptador a API real. NO se conecta todavía.
 *
 * Contrato del endpoint (a implementar en el servidor, nunca en el cliente):
 *   POST /api/chat
 *   { messages: [{role:'user'|'assistant', content}], locale }
 *   → { reply, guardrail? }
 * La clave del proveedor vive en el servidor (variable de entorno). El
 * navegador no la ve nunca.
 */
export function apiProvider(endpoint = "/api/chat"): ChatProvider {
  return {
    mode: "live",
    async send(message, history) {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale: document.documentElement.lang,
          messages: [
            ...history.map((h) => ({
              role: h.role === "ia" ? "assistant" : "user",
              content: h.text,
            })),
            { role: "user", content: message },
          ],
        }),
      });
      if (!res.ok) throw new Error(`chat ${res.status}`);
      return (await res.json()) as ChatReply;
    },
  };
}
