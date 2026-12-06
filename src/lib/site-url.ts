/** Canonical origin is optional until the client provides a domain. */
export function canonicalOrigin(value: string): string | undefined {
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("SITE_URL debe ser un origen HTTPS sin ruta ni credenciales.");
  return url.origin;
}
