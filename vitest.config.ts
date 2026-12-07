import { defineConfig } from "vitest/config";

// Solo lógica pura (máquina de estados, guardarraíles del chat, validación).
// Sin DOM: lo que necesita navegador se comprueba con capturas.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
