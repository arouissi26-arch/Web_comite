/** Deterministic local routing: user input is never executed or returned. */
export function answerCategory(input: string): "default" | "private" | "refuse" | "legal" | "process" | "purpose" | "strike" {
  const text = input.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\d -]{7,}\d)/i.test(text)) return "private";
  if (/persuad|convence|convenc|slogan|consigna|eslogan|reclut|manipul/.test(text)) return "refuse";
  if (/legal|derecho|dret|right|justifica|sancio|punish|law|llei|ley|nofc/.test(text)) return "legal";
  if (/process|proces|proceso|convoca|organitza|organiza|organis/.test(text)) return "process";
  if (/comissio|comision|commission|proposit|proposito|purpose/.test(text)) return "purpose";
  if (/vaga|huelga|strike|fecha|date|data/.test(text)) return "strike";
  return "default";
}
