import type { Copy } from "./index";
import type { Locale } from "./routes";
import { sectionRoutes } from "./routes";

export type CopyKey = keyof Copy;

const sectionDetails = {
  calendar: {
    titleKey: "section.calendarTitle",
    descriptionKey: "section.calendarDescription",
  },
  communicates: {
    titleKey: "section.communicatesTitle",
    descriptionKey: "section.communicatesDescription",
  },
  map: {
    titleKey: "section.mapTitle",
    descriptionKey: "section.mapDescription",
  },
  chat: {
    titleKey: "section.chatTitle",
    descriptionKey: "section.chatDescription",
  },
  subscribe: {
    titleKey: "section.subscribeTitle",
    descriptionKey: "section.subscribeDescription",
  },
  about: {
    titleKey: "section.aboutTitle",
    descriptionKey: "section.aboutDescription",
  },
  legal: {
    titleKey: "section.legalTitle",
    descriptionKey: "section.legalDescription",
  },
  privacy: {
    titleKey: "section.privacyTitle",
    descriptionKey: "section.privacyDescription",
  },
  cookies: {
    titleKey: "section.cookiesTitle",
    descriptionKey: "section.cookiesDescription",
  },
} as const satisfies Record<
  (typeof sectionRoutes)[number],
  { titleKey: CopyKey; descriptionKey: CopyKey }
>;

export type PendingSection = {
  route: (typeof sectionRoutes)[number];
  locale: Locale;
  titleKey: CopyKey;
  descriptionKey: CopyKey;
  status: "pending";
  source: "generated";
};

export function getPendingSections(): PendingSection[] {
  const pendingRoutes = sectionRoutes.filter(
    (route) =>
      route !== "calendar" &&
      route !== "communicates" &&
      route !== "map" &&
      route !== "chat",
  );
  return pendingRoutes.flatMap((route) =>
    (["ca", "es", "en"] as const).map((locale) => ({
      route,
      locale,
      ...sectionDetails[route],
      status: "pending" as const,
      source: "generated" as const,
    })),
  );
}
