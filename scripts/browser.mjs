/**
 * browser.mjs — arranca un Chromium headless reutilizable.
 *
 * Por qué existe: en CI y en entornos sin navegador instalado usamos el
 * binario que trae `playwright` (`npx playwright install chromium`). En
 * sandboxes restringidos se puede apuntar a un binario propio con la
 * variable CCV_CHROME. El script no asume ninguna ruta concreta.
 */
import { existsSync } from "node:fs";

export async function launch() {
  const { chromium } = await import("playwright");
  /* En este entorno el Chromium de Playwright no está descargado; se usa el
     binario del sistema vía CCV_CHROME (documentado en README). */
  const executablePath = process.env.CCV_CHROME;
  return chromium.launch({
    headless: true,
    ...(executablePath && existsSync(executablePath) ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"],
  });
}
