// Real geographic boundary coordinates (longitude, latitude in WGS84 degrees)
// Simplified high-fidelity coastal & border outline of India for procedural dot-matrix projection.

export type LonLat = [number, number];

export const INDIA_BOUNDS = {
  minLon: 67.2,
  maxLon: 98.2,
  minLat: 6.0,
  maxLat: 37.8,
};

// Mainland India outer boundary (clockwise starting from Gujarat coast / Rann of Kutch)
export const INDIA_MAINLAND_POLYGON: LonLat[] = [
  [68.18, 23.72],
  [68.85, 24.18],
  [69.85, 24.62],
  [70.95, 24.68],
  [71.05, 25.45],
  [70.18, 25.75],
  [69.52, 26.85],
  [70.25, 27.62],
  [71.22, 28.05],
  [72.62, 28.88],
  [73.35, 29.85],
  [73.95, 30.25],
  [74.55, 31.12],
  [74.68, 31.82],
  [75.15, 32.32],
  [74.42, 32.78],
  [73.78, 33.42],
  [73.95, 34.45],
  [74.42, 34.72],
  [72.85, 36.15],
  [73.68, 36.88],
  [74.92, 37.05],
  [76.12, 36.45],
  [77.55, 35.85],
  [78.95, 35.42],
  [79.72, 34.55],
  [79.15, 33.55],
  [78.62, 32.65],
  [78.95, 31.48],
  [79.95, 30.82],
  [80.98, 30.18],
  [80.22, 29.35],
  [80.12, 28.82],
  [81.18, 28.35],
  [82.45, 27.65],
  [83.95, 27.45],
  [85.22, 26.82],
  [86.78, 26.52],
  [88.12, 26.42],
  [88.18, 27.18],
  [88.08, 27.95],
  [88.85, 28.08],
  [89.05, 27.32],
  [89.72, 26.75],
  [90.85, 26.82],
  [92.12, 26.88],
  [92.42, 27.58],
  [93.35, 28.18],
  [94.45, 28.82],
  [95.62, 29.22],
  [96.32, 28.88],
  [97.18, 28.18],
  [97.35, 27.32],
  [96.45, 27.18],
  [95.68, 26.62],
  [95.18, 25.95],
  [94.68, 25.12],
  [94.18, 24.12],
  [93.55, 23.85],
  [93.15, 22.95],
  [92.88, 22.02],
  [92.48, 22.65],
  [92.18, 23.85],
  [91.42, 22.95],
  [91.15, 23.75],
  [91.95, 24.95],
  [90.75, 25.25],
  [89.82, 25.68],
  [89.72, 26.15],
  [89.05, 26.25],
  [88.42, 25.65],
  [88.88, 24.38],
  [88.62, 23.22],
  [89.05, 21.65],
  [88.12, 21.62],
  [87.48, 21.62],
  [86.92, 21.45],
  [86.98, 20.68],
  [86.18, 19.92],
  [85.22, 19.52],
  [84.42, 18.88],
  [83.42, 17.75],
  [82.38, 16.95],
  [81.82, 16.38],
  [80.85, 15.82],
  [80.12, 14.88],
  [80.28, 13.78],
  [80.29, 13.08],
  [79.92, 12.12],
  [79.85, 10.95],
  [79.85, 10.28],
  [79.22, 9.68],
  [79.32, 9.25],
  [78.22, 8.85],
  [77.55, 8.08],
  [76.82, 8.55],
  [76.22, 9.95],
  [75.78, 11.25],
  [74.92, 12.68],
  [74.12, 14.65],
  [73.68, 15.88],
  [73.12, 17.25],
  [72.85, 18.92],
  [72.68, 20.38],
  [72.82, 21.68],
  [72.18, 21.72],
  [71.15, 20.78],
  [70.25, 20.92],
  [69.08, 22.12],
  [69.85, 22.85],
  [69.32, 23.02],
  [68.42, 23.38],
  [68.18, 23.72],
];

// Andaman & Nicobar Islands (simplified clusters)
export const ANDAMAN_NICOBAR_POLYGONS: LonLat[][] = [
  [
    [92.85, 13.55],
    [93.02, 13.15],
    [92.95, 12.38],
    [92.75, 11.62],
    [92.58, 11.65],
    [92.68, 12.45],
    [92.78, 13.25],
    [92.85, 13.55],
  ],
  [
    [92.52, 10.92],
    [92.62, 10.62],
    [92.45, 10.48],
    [92.38, 10.75],
    [92.52, 10.92],
  ],
  [
    [93.72, 7.25],
    [93.92, 7.05],
    [93.82, 6.75],
    [93.62, 6.95],
    [93.72, 7.25],
  ],
];

// Lakshadweep Islands (major coordinate dots)
export const LAKSHADWEEP_COORDS: LonLat[] = [
  [72.78, 11.12],
  [72.64, 10.57],
  [73.03, 10.07],
  [73.65, 10.12],
  [72.18, 10.85],
  [73.05, 8.28],
];

// Reference neighboring landmass silhouette (Sri Lanka) rendered faint for geographic context
export const SRI_LANKA_POLYGON: LonLat[] = [
  [80.02, 9.82],
  [80.82, 8.85],
  [81.82, 7.45],
  [81.25, 6.18],
  [80.22, 5.95],
  [79.72, 7.12],
  [79.88, 8.95],
  [80.02, 9.82],
];

export function pointInPolygon(lon: number, lat: number, polygon: LonLat[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isInsideIndia(lon: number, lat: number): boolean {
  if (pointInPolygon(lon, lat, INDIA_MAINLAND_POLYGON)) return true;
  for (const poly of ANDAMAN_NICOBAR_POLYGONS) {
    if (pointInPolygon(lon, lat, poly)) return true;
  }
  return false;
}

export interface ProjectionBox {
  width: number;
  height: number;
  paddingX: number;
  paddingY: number;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export function projectLonLat(lon: number, lat: number, box: ProjectionBox): [number, number] {
  const { minLon, maxLon, minLat, maxLat } = INDIA_BOUNDS;
  const zoom = box.zoom ?? 1;
  const panX = box.panX ?? 0;
  const panY = box.panY ?? 0;

  // Cosine latitude compensation around India's centroid (~22°N) for accurate proportions
  const cosLat = Math.cos((22 * Math.PI) / 180);
  const geoWidth = (maxLon - minLon) * cosLat;
  const geoHeight = maxLat - minLat;

  const availW = Math.max(100, box.width - box.paddingX * 2);
  const availH = Math.max(100, box.height - box.paddingY * 2);
  const scale = Math.min(availW / geoWidth, availH / geoHeight) * zoom;

  const drawW = geoWidth * scale;
  const drawH = geoHeight * scale;
  const originX = (box.width - drawW) / 2 + panX;
  const originY = (box.height - drawH) / 2 + panY;

  const x = originX + (lon - minLon) * cosLat * scale;
  const y = originY + (maxLat - lat) * scale;
  return [x, y];
}

export function unprojectXY(x: number, y: number, box: ProjectionBox): LonLat {
  const { minLon, maxLon, minLat, maxLat } = INDIA_BOUNDS;
  const zoom = box.zoom ?? 1;
  const panX = box.panX ?? 0;
  const panY = box.panY ?? 0;

  const cosLat = Math.cos((22 * Math.PI) / 180);
  const geoWidth = (maxLon - minLon) * cosLat;
  const geoHeight = maxLat - minLat;

  const availW = Math.max(100, box.width - box.paddingX * 2);
  const availH = Math.max(100, box.height - box.paddingY * 2);
  const scale = Math.min(availW / geoWidth, availH / geoHeight) * zoom;

  const drawW = geoWidth * scale;
  const drawH = geoHeight * scale;
  const originX = (box.width - drawW) / 2 + panX;
  const originY = (box.height - drawH) / 2 + panY;

  const lon = (x - originX) / (cosLat * scale) + minLon;
  const lat = maxLat - (y - originY) / scale;
  return [lon, lat];
}
