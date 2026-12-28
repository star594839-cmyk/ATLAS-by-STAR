import { isInsideIndia } from '../../data/indiaGeo';
import { PatternState } from '../../types/atlas';
import { hash2D } from './GlitchTransition';

export interface DotPatternSample {
  intensity: number; // 0..1
  accent: boolean; // cobalt/metallic highlight dot
}

// Smooth value noise for organic procedural shading (no static images or textures)
function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const n00 = hash2D(xi, yi, seed);
  const n10 = hash2D(xi + 1, yi, seed);
  const n01 = hash2D(xi, yi + 1, seed);
  const n11 = hash2D(xi + 1, yi + 1, seed);

  const nx0 = n00 * (1 - u) + n10 * u;
  const nx1 = n01 * (1 - u) + n11 * u;
  return nx0 * (1 - v) + nx1 * v;
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function quietZoneMask(nx: number, ny: number, strength = 1): number {
  // Keeps headline and primary CTAs optically calm and razor-legible in center
  const dx = (nx - 0.5) / 0.29;
  const dy = (ny - 0.43) / 0.22;
  const d = Math.hypot(dx, dy);
  const mask = Math.max(0.08, Math.min(1, (d - 0.42) / 0.72));
  return 1 - (1 - mask) * strength;
}

// Precomputed aerospace network hubs (normalized canvas coordinates, framing sides & lower arc)
const NETWORK_HUBS: Array<[number, number]> = [
  [0.12, 0.28],
  [0.2, 0.44],
  [0.14, 0.64],
  [0.24, 0.76],
  [0.36, 0.84],
  [0.5, 0.88],
  [0.64, 0.84],
  [0.76, 0.76],
  [0.86, 0.64],
  [0.8, 0.44],
  [0.88, 0.28],
  [0.74, 0.2],
  [0.26, 0.2],
  [0.08, 0.52],
  [0.92, 0.52],
];

const NETWORK_EDGES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 10],
  [10, 11],
  [0, 12],
  [1, 13],
  [2, 13],
  [8, 14],
  [9, 14],
  [1, 3],
  [7, 9],
  [0, 13],
  [10, 14],
  [3, 5],
  [5, 7],
];

// Constellation clusters flanking left, right, and lower sky
const CONSTELLATION_STARS: Array<[number, number]> = [
  [0.09, 0.22],
  [0.16, 0.31],
  [0.11, 0.43],
  [0.21, 0.52],
  [0.14, 0.68],
  [0.25, 0.74],
  [0.32, 0.86],
  [0.91, 0.24],
  [0.83, 0.34],
  [0.88, 0.48],
  [0.79, 0.57],
  [0.85, 0.7],
  [0.74, 0.77],
  [0.67, 0.86],
  [0.5, 0.87],
  [0.19, 0.16],
  [0.81, 0.16],
];

const CONSTELLATION_LINKS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [7, 8],
  [8, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [12, 13],
  [6, 14],
  [14, 13],
  [0, 15],
  [7, 16],
];

export const DISCRETE_DOT_SIZES = [0.65, 1.15, 1.75, 2.45, 3.25];

export function snapDotSize(intensity: number, maxScale = 1): number {
  if (intensity <= 0.08) return 0;
  let idx = 0;
  if (intensity > 0.82) idx = 4;
  else if (intensity > 0.62) idx = 3;
  else if (intensity > 0.42) idx = 2;
  else if (intensity > 0.22) idx = 1;
  else idx = 0;
  return DISCRETE_DOT_SIZES[idx] * maxScale;
}

export class DotMatrixRenderer {
  public samplePattern(
    state: PatternState,
    nx: number,
    ny: number,
    aspect: number,
    time: number,
    gx: number,
    gy: number,
    quietStrength = 0.92
  ): DotPatternSample {
    const qm = state === 'india' ? 1 : quietZoneMask(nx, ny, quietStrength);

    if (state === 'constellation') {
      const n1 = valueNoise(nx * 5.2 + time * 0.04, ny * 5.2 - time * 0.025, 11);
      const n2 = valueNoise(nx * 10.5 - time * 0.03, ny * 10.5 + time * 0.02, 23);
      let val = Math.pow(n1 * 0.65 + n2 * 0.35, 1.55) * 0.72;
      let accent = false;

      // Swept orbital crescent on left and right margins
      const leftDist = Math.abs(Math.hypot((nx - 0.08) * aspect * 0.92, ny - 0.56) - 0.34);
      const rightDist = Math.abs(Math.hypot((nx - 0.92) * aspect * 0.92, ny - 0.48) - 0.31);
      if (leftDist < 0.075) val = Math.max(val, (1 - leftDist / 0.075) * 0.78);
      if (rightDist < 0.075) val = Math.max(val, (1 - rightDist / 0.075) * 0.78);

      // Constellation star nodes
      for (const [sx, sy] of CONSTELLATION_STARS) {
        const d = Math.hypot((nx - sx) * aspect, ny - sy);
        if (d < 0.045) {
          const boost = (1 - d / 0.045) * 1.05;
          if (boost > val) val = boost;
          if (d < 0.018) accent = true;
        }
      }

      // Constellation connecting segments
      for (const [a, b] of CONSTELLATION_LINKS) {
        const [ax, ay] = CONSTELLATION_STARS[a];
        const [bx, by] = CONSTELLATION_STARS[b];
        const segD = distToSegment(nx * aspect, ny, ax * aspect, ay, bx * aspect, by);
        if (segD < 0.012) {
          val = Math.max(val, (1 - segD / 0.012) * 0.66);
        }
      }

      return { intensity: Math.min(1, val * qm), accent };
    }

    if (state === 'orbital') {
      const breath = 1 + Math.sin(time * 0.55) * 0.03;
      const rot = time * 0.08;
      let val = 0;
      let accent = false;

      // Left planet & inclined rings
      const lx = (nx - 0.14) * aspect;
      const ly = ny - 0.56;
      const lRad = Math.hypot(lx, ly);
      if (lRad < 0.115 * breath) {
        const shading = 0.45 + 0.55 * (1 - lRad / (0.115 * breath));
        const terminator = Math.max(0.18, (lx / 0.115 + 0.45) * 0.85);
        val = Math.max(val, shading * terminator * 0.96);
      }
      const lrx = lx * Math.cos(0.45 + rot * 0.25) - ly * Math.sin(0.45 + rot * 0.25);
      const lry = lx * Math.sin(0.45 + rot * 0.25) + ly * Math.cos(0.45 + rot * 0.25);
      const lRing = Math.abs(Math.hypot(lrx / (0.28 * breath), lry / (0.078 * breath)) - 1);
      if (lRing < 0.24) {
        val = Math.max(val, (1 - lRing / 0.24) * 0.88);
        if (lRing < 0.055) accent = true;
      }

      // Right secondary orbital planet & swept rings
      const rx = (nx - 0.87) * aspect;
      const ry = ny - 0.44;
      const rRad = Math.hypot(rx, ry);
      if (rRad < 0.095 * breath) {
        const shading = 0.4 + 0.6 * (1 - rRad / (0.095 * breath));
        const terminator = Math.max(0.2, (-rx / 0.095 + 0.45) * 0.85);
        val = Math.max(val, shading * terminator * 0.92);
      }
      const rrx = rx * Math.cos(-0.42 - rot * 0.2) - ry * Math.sin(-0.42 - rot * 0.2);
      const rry = rx * Math.sin(-0.42 - rot * 0.2) + ry * Math.cos(-0.42 - rot * 0.2);
      const rRing = Math.abs(Math.hypot(rrx / (0.23 * breath), rry / (0.068 * breath)) - 1);
      if (rRing < 0.25) {
        val = Math.max(val, (1 - rRing / 0.25) * 0.82);
        if (rRing < 0.05) accent = true;
      }

      // Lower horizon planetary arc
      const arcDist = Math.abs(Math.hypot((nx - 0.5) * aspect * 0.65, ny - 1.28) - 0.52);
      if (arcDist < 0.085) {
        val = Math.max(val, (1 - arcDist / 0.085) * 0.72);
      }

      // Subtle star noise floor
      const sp = hash2D(gx, gy, 31);
      if (sp > 0.94) val = Math.max(val, 0.35);

      return { intensity: Math.min(1, val * qm), accent };
    }

    if (state === 'satellite') {
      let val = 0;
      let accent = false;

      // Symmetrical twin orbital satellites framing left and right sides
      const drawSat = (cx: number, cy: number, tilt: number, scale: number) => {
        const dx = (nx - cx) * aspect;
        const dy = ny - cy;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        const ux = (dx * c - dy * s) / scale;
        const uy = (dx * s + dy * c) / scale;

        // Core octagonal satellite bus
        if (Math.abs(ux) < 0.048 && Math.abs(uy) < 0.06) {
          val = Math.max(val, 0.88 - Math.abs(ux) * 3.2);
          if (Math.abs(ux) < 0.015 && Math.abs(uy) < 0.015) accent = true;
        }
        // Left & right solar array wings with crisp cell modulation
        if (Math.abs(ux) > 0.068 && Math.abs(ux) < 0.25 && Math.abs(uy) < 0.045) {
          const panelGrid = Math.abs(Math.sin(ux * 110)) > 0.16 && Math.abs(Math.sin(uy * 165)) > 0.14;
          val = Math.max(val, panelGrid ? 0.78 : 0.22);
          if (Math.abs(ux) > 0.15 && Math.abs(ux) < 0.165) accent = true;
        }
        // Support trusses
        if (Math.abs(ux) >= 0.045 && Math.abs(ux) <= 0.072 && Math.abs(uy) < 0.008) {
          val = Math.max(val, 0.7);
        }
        // Parabolic antenna dish
        const dishD = Math.hypot(ux, uy + 0.095);
        if (dishD < 0.045 && uy < -0.06) {
          val = Math.max(val, 0.86);
          accent = true;
        }
        // Faint signal arc radiating downward
        const sigD = Math.hypot(ux, uy - 0.08);
        if (uy > 0.08 && Math.abs(uy) < 0.26) {
          const wave = Math.sin(sigD * 75 - time * 2.2);
          if (wave > 0.76 && Math.abs(ux) < uy * 0.85) {
            val = Math.max(val, 0.42 * (1 - sigD / 0.26));
            accent = true;
          }
        }
      };

      drawSat(0.16, 0.46, -0.34 + Math.sin(time * 0.35) * 0.04, 1.08);
      drawSat(0.84, 0.56, 0.32 - Math.sin(time * 0.32) * 0.04, 0.96);

      // Swept aircraft wing trajectory arc at base
      const wArc = Math.abs(ny - (0.86 - Math.pow((nx - 0.5) * 1.4, 2) * 0.12));
      if (wArc < 0.032) {
        val = Math.max(val, (1 - wArc / 0.032) * 0.48);
      }

      const bg = valueNoise(nx * 6, ny * 6, 47);
      if (bg > 0.62) val = Math.max(val, (bg - 0.62) * 0.65);

      return { intensity: Math.min(1, val * qm), accent };
    }

    if (state === 'rocket') {
      let val = 0;
      let accent = false;

      // Twin abstract launch vehicles flanking left and right edges rising subtly
      const drawRocket = (cx: number, baseCy: number, scale: number, tilt: number) => {
        const dx = (nx - cx) * aspect;
        const dy = ny - baseCy;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        const ux = (dx * c - dy * s) / scale;
        const uy = (dx * s + dy * c) / scale; // negative = nose up

        // Nose fairing cone (-0.34 to -0.18)
        if (uy >= -0.34 && uy < -0.18) {
          const p = (uy + 0.34) / 0.16;
          const halfW = Math.pow(p, 0.72) * 0.046;
          if (Math.abs(ux) < halfW) {
            val = Math.max(val, 0.92 - (Math.abs(ux) / (halfW + 0.001)) * 0.42);
            if (p < 0.25) accent = true;
          }
        }
        // Main fuselage core (-0.18 to +0.16)
        if (uy >= -0.18 && uy <= 0.16) {
          const halfW = 0.046;
          if (Math.abs(ux) < halfW) {
            const band = Math.abs(Math.sin(uy * 38)) > 0.15 ? 1 : 0.55;
            val = Math.max(val, (0.85 - (Math.abs(ux) / halfW) * 0.36) * band);
            if (Math.abs(uy + 0.02) < 0.015) accent = true;
          }
        }
        // Swept delta booster fins (+0.02 to +0.19)
        if (uy >= 0.02 && uy <= 0.19) {
          const finProgress = (uy - 0.02) / 0.17;
          const outer = 0.046 + finProgress * 0.072;
          if (Math.abs(ux) >= 0.044 && Math.abs(ux) <= outer) {
            val = Math.max(val, 0.72 * (1 - (Math.abs(ux) - 0.044) / 0.085));
          }
        }
        // Plume dispersion cone (+0.17 to +0.44)
        if (uy > 0.17 && uy < 0.44) {
          const pp = (uy - 0.17) / 0.27;
          const plumeW = 0.028 + pp * 0.085;
          if (Math.abs(ux) < plumeW) {
            const flicker = valueNoise(ux * 25, uy * 20 - time * 3.5, 91);
            const strength = (1 - pp) * (1 - Math.abs(ux) / plumeW) * (0.45 + flicker * 0.55);
            val = Math.max(val, strength * 0.9);
            if (pp < 0.38 && Math.abs(ux) < 0.022) accent = true;
          }
        }
      };

      drawRocket(0.14, 0.52, 1.05, 0.04);
      drawRocket(0.86, 0.56, 0.92, -0.04);

      // Trajectory launch arc climbing across lower background
      const trajY = 0.88 - Math.sin(nx * Math.PI) * 0.08;
      if (Math.abs(ny - trajY) < 0.018) {
        val = Math.max(val, 0.56);
      }

      return { intensity: Math.min(1, val * qm), accent };
    }

    if (state === 'network') {
      let val = 0;
      let accent = false;

      for (const [hx, hy] of NETWORK_HUBS) {
        const d = Math.hypot((nx - hx) * aspect, ny - hy);
        if (d < 0.055) {
          const intensity = 1 - d / 0.055;
          val = Math.max(val, intensity * 0.96);
          if (d < 0.022) accent = true;
        }
      }

      for (const [a, b] of NETWORK_EDGES) {
        const [ax, ay] = NETWORK_HUBS[a];
        const [bx, by] = NETWORK_HUBS[b];
        const d = distToSegment(nx * aspect, ny, ax * aspect, ay, bx * aspect, by);
        if (d < 0.016) {
          const pulse = 0.72 + 0.28 * Math.sin(time * 2 + a * 0.9);
          val = Math.max(val, (1 - d / 0.016) * 0.65 * pulse);
        }
      }

      const ambient = valueNoise(nx * 7 + time * 0.02, ny * 7, 61);
      if (ambient > 0.58) {
        val = Math.max(val, (ambient - 0.58) * 0.65);
      }

      return { intensity: Math.min(1, val * qm), accent };
    }

    // STATE F: Real geographical dot-matrix silhouette of India (used during Explore Atlas transition)
    const width = 1000 * aspect;
    const height = 1000;
    const x = nx * width;
    const y = ny * height;
    const box = { width, height, paddingX: width * 0.22, paddingY: height * 0.1 };
    // Map canvas pixel directly back to India lon/lat by sampling nearest grid box
    const minLon = 67.2;
    const maxLon = 98.2;
    const minLat = 6.0;
    const maxLat = 37.8;
    const cosLat = Math.cos((22 * Math.PI) / 180);
    const geoW = (maxLon - minLon) * cosLat;
    const geoH = maxLat - minLat;
    const scale = Math.min((box.width - box.paddingX * 2) / geoW, (box.height - box.paddingY * 2) / geoH);
    const ox = (box.width - geoW * scale) / 2;
    const oy = (box.height - geoH * scale) / 2;
    const lon = (x - ox) / (cosLat * scale) + minLon;
    const lat = maxLat - (y - oy) / scale;

    if (isInsideIndia(lon, lat)) {
      const n = valueNoise(lon * 0.7, lat * 0.7, 108);
      // Slight subtle graticule line highlight along Tropic of Cancer 23.43N and 80E
      const tropic = Math.abs(lat - 23.43) < 0.32;
      const meridian = Math.abs(lon - 80.0) < 0.32;
      const accent = tropic || meridian || n > 0.84;
      return { intensity: 0.58 + n * 0.42, accent };
    }

    // Subtle ocean latitude/longitude dots outside India
    const latGrid = Math.abs(lat - Math.round(lat / 4) * 4) < 0.18;
    const lonGrid = Math.abs(lon - Math.round(lon / 4) * 4) < 0.18;
    if (latGrid && lonGrid) {
      return { intensity: 0.24, accent: false };
    }

    return { intensity: 0, accent: false };
  }
}
