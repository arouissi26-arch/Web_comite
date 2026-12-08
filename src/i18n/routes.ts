export const routeMap = {
  home: { ca: '/ca/', es: '/es/' },
  calendar: { ca: '/ca/calendari/', es: '/es/calendario/' },
  releases: { ca: '/ca/comunicats/', es: '/es/comunicados/' },
  map: { ca: '/ca/mapa/', es: '/es/mapa/' },
  chat: { ca: '/ca/xat/', es: '/es/chat/' },
  contact: { ca: '/ca/contacte/', es: '/es/contacto/' },
  subscription: { ca: '/ca/subscripcio/', es: '/es/suscripcion/' },
  about: { ca: '/ca/qui-som/', es: '/es/quienes-somos/' },
  privacy: { ca: '/ca/privacitat/', es: '/es/privacidad/' },
  legal: { ca: '/ca/avis-legal/', es: '/es/aviso-legal/' },
  changes: { ca: '/ca/registre-canvis/', es: '/es/registro-cambios/' },
} as const;

export type RouteKey = keyof typeof routeMap;
export type Locale = 'ca' | 'es';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBasePath(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!basePath || normalized === basePath || normalized.startsWith(`${basePath}/`)) return normalized;
  return `${basePath}${normalized}`;
}

function withoutBasePath(path: string): string {
  return basePath && (path === basePath || path.startsWith(`${basePath}/`))
    ? path.slice(basePath.length) || '/'
    : path;
}

export function pathFor(key: RouteKey, locale: Locale): string {
  return withBasePath(routeMap[key][locale]);
}

export function routeKeyForPath(path: string): RouteKey | undefined {
  const route = withoutBasePath(path);
  return (Object.keys(routeMap) as RouteKey[]).find((key) => routeMap[key].ca === route || routeMap[key].es === route);
}

export function localePath(path: string, locale: Locale): string {
  const route = withoutBasePath(path);
  const segments = route.split('/').filter(Boolean);
  if (segments[0] === 'ca' || segments[0] === 'es') segments[0] = locale;
  return withBasePath(`/${segments.join('/')}${route.endsWith('/') && segments.length ? '/' : ''}`);
}
