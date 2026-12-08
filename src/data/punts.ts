/**
 * Puntos de concentración.
 *
 * Datos: pendientes de confirmación. Las coordenadas de esta versión son de
 * ejemplo (centro de Barcelona) y llevan `example: true`, igual que las vagas.
 *
 * Por qué no se consulta Nominatim en runtime: la política de uso de OSM
 * prohíbe el geocoding masivo desde el navegador de los visitantes y añadiría
 * una dependencia externa al LCP. Las coordenadas se escriben a mano una vez.
 */
export interface MapPoint {
  id: string;
  name: string;
  /** Dirección postal o referencia, tal como la comunica el centro. */
  address: string;
  lat: number;
  lng: number;
  /** Si hay coordenadas confirmadas. Si no, el punto se lista pero no se mapea. */
  confirmed: boolean;
  example: boolean;
}

export const PUNTS: MapPoint[] = [
  {
    id: "porta-principal",
    name: "Porta principal del centre",
    address: "Adreça pendent de publicar",
    lat: 41.3874,
    lng: 2.1686,
    confirmed: false,
    example: true,
  },
  {
    id: "plaça-davant",
    name: "Plaça davant del centre",
    address: "Adreça pendent de publicar",
    lat: 41.3888,
    lng: 2.1671,
    confirmed: false,
    example: true,
  },
];

export function pointById(id: string | undefined): MapPoint | undefined {
  return id ? PUNTS.find((p) => p.id === id) : undefined;
}
