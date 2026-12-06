import type { Locale } from "./index";
export type { Locale } from "./index";

export const routePaths = {
  home: { ca: "/ca/", es: "/es/", en: "/en/" },
  calendar: {
    ca: "/ca/calendari/",
    es: "/es/calendario/",
    en: "/en/calendar/",
  },
  communicates: {
    ca: "/ca/comunicats/",
    es: "/es/comunicados/",
    en: "/en/announcements/",
  },
  map: { ca: "/ca/mapa/", es: "/es/mapa/", en: "/en/map/" },
  chat: { ca: "/ca/xat/", es: "/es/chat/", en: "/en/chat/" },
  subscribe: {
    ca: "/ca/subscripcio/",
    es: "/es/suscripcion/",
    en: "/en/alerts/",
  },
  about: {
    ca: "/ca/sobre-aquesta-web/",
    es: "/es/sobre-esta-web/",
    en: "/en/about/",
  },
  legal: { ca: "/ca/marc-legal/", es: "/es/marco-legal/", en: "/en/legal/" },
  privacy: { ca: "/ca/privacitat/", es: "/es/privacidad/", en: "/en/privacy/" },
  cookies: { ca: "/ca/cookies/", es: "/es/cookies/", en: "/en/cookies/" },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteName = keyof typeof routePaths;

export const sectionRoutes = [
  "calendar",
  "communicates",
  "map",
  "chat",
  "subscribe",
  "about",
  "legal",
  "privacy",
  "cookies",
] as const satisfies readonly RouteName[];

export function localizedPath(route: RouteName, locale: Locale): string {
  return routePaths[route][locale];
}

export function routeForPathname(pathname: string): RouteName {
  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (
    Object.values(routePaths.communicates).some(
      (basePath) => normalized.startsWith(basePath) && normalized !== basePath,
    )
  ) {
    return "communicates";
  }
  for (const route of Object.keys(routePaths) as RouteName[]) {
    if (Object.values(routePaths[route]).some((path) => path === normalized)) {
      return route;
    }
  }
  return "home";
}

export function localeFromPathname(pathname: string): Locale {
  if (pathname.startsWith("/es/")) return "es";
  if (pathname.startsWith("/en/")) return "en";
  return "ca";
}
