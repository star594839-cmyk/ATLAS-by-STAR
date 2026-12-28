import {
  Crosshair,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ANDAMAN_NICOBAR_POLYGONS,
  INDIA_MAINLAND_POLYGON,
  isInsideIndia,
  LAKSHADWEEP_COORDS,
  projectLonLat,
  SRI_LANKA_POLYGON,
  unprojectXY,
} from '../data/indiaGeo';
import {
  OrganizationCategory,
  RegisteredOrganization,
} from '../types/atlas';

interface IndiaDiscoveryMapProps {
  isDark: boolean;
  organizations: RegisteredOrganization[];
  currentUserId: string | null;
  onRequireSignIn: () => void;
  onAddOrganization: (org: Omit<RegisteredOrganization, 'id' | 'createdAt' | 'ownerId'>) => Promise<void>;
  onRemoveOrganization: (id: string) => Promise<void>;
}

const CATEGORIES: OrganizationCategory[] = [
  'All',
  'Launch Systems',
  'Propulsion',
  'Satellites',
  'Avionics',
  'Research',
  'Manufacturing',
  'Academia',
];

export function IndiaDiscoveryMap({
  isDark,
  organizations,
  currentUserId,
  onRequireSignIn,
  onAddOrganization,
  onRemoveOrganization,
}: IndiaDiscoveryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const [cursorGeo, setCursorGeo] = useState<{ lon: number; lat: number; inside: boolean } | null>(
    null
  );
  const [showGraticule, setShowGraticule] = useState(true);
  const [showOutline, setShowOutline] = useState(true);
  const [showOrbitalArcs, setShowOrbitalArcs] = useState(true);
  const [density, setDensity] = useState<'standard' | 'high'>('standard');

  const [categoryFilter, setCategoryFilter] = useState<OrganizationCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedOrg, setSelectedOrg] = useState<RegisteredOrganization | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  // Form state for adding a real organization marker
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Exclude<OrganizationCategory, 'All'>>('Satellites');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lonInput, setLonInput] = useState('');
  const [website, setWebsite] = useState('');
  const [summary, setSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredOrgs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter((org) => {
      if (categoryFilter !== 'All' && org.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        org.name.toLowerCase().includes(q) ||
        org.city.toLowerCase().includes(q) ||
        org.state.toLowerCase().includes(q) ||
        org.category.toLowerCase().includes(q)
      );
    });
  }, [organizations, categoryFilter, query]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let orbitalPhase = 0;
    const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderMap = () => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      const box = {
        width,
        height,
        paddingX: width < 640 ? 24 : 52,
        paddingY: width < 640 ? 28 : 42,
        zoom,
        panX: pan.x,
        panY: pan.y,
      };

      // 1. Graticule lines (real WGS84 latitude/longitude meridians & parallels)
      if (showGraticule) {
        ctx.save();
        ctx.lineWidth = 0.7;
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.34)' : 'rgba(11, 14, 20, 0.34)';

        for (let lon = 68; lon <= 96; lon += 4) {
          const [xTop, yTop] = projectLonLat(lon, 37.5, box);
          const [xBot, yBot] = projectLonLat(lon, 6.2, box);
          ctx.strokeStyle =
            lon === 80
              ? isDark
                ? 'rgba(96, 165, 250, 0.22)'
                : 'rgba(29, 78, 216, 0.16)'
              : isDark
              ? 'rgba(226, 232, 240, 0.07)'
              : 'rgba(11, 14, 20, 0.07)';
          ctx.beginPath();
          ctx.moveTo(xTop, yTop);
          ctx.lineTo(xBot, yBot);
          ctx.stroke();

          if (xTop > 20 && xTop < width - 26) {
            ctx.fillText(`${lon}°E`, xTop + 4, Math.min(height - 10, yBot - 6));
          }
        }

        for (let lat = 8; lat <= 36; lat += 4) {
          const [xL, yL] = projectLonLat(67.6, lat, box);
          const [xR, yR] = projectLonLat(97.8, lat, box);
          ctx.strokeStyle = isDark
            ? 'rgba(226, 232, 240, 0.07)'
            : 'rgba(11, 14, 20, 0.07)';
          ctx.beginPath();
          ctx.moveTo(xL, yL);
          ctx.lineTo(xR, yR);
          ctx.stroke();

          if (yL > 18 && yL < height - 18) {
            ctx.fillText(`${lat}°N`, Math.max(8, xL + 4), yL - 4);
          }
        }

        // Tropic of Cancer (23.4366°N) precision dashed reference
        const [txL, tyL] = projectLonLat(67.8, 23.4366, box);
        const [txR, tyR] = projectLonLat(97.6, 23.4366, box);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = isDark
          ? 'rgba(96, 165, 250, 0.34)'
          : 'rgba(29, 78, 216, 0.28)';
        ctx.beginPath();
        ctx.moveTo(txL, tyL);
        ctx.lineTo(txR, tyR);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? 'rgba(96, 165, 250, 0.65)' : 'rgba(29, 78, 216, 0.65)';
        ctx.fillText('23.4°N Tropic of Cancer', Math.max(12, txL + 6), tyL - 6);
        ctx.restore();
      }

      // 2. Faint Sri Lanka context outline (non-interactive reference geometry)
      ctx.save();
      ctx.beginPath();
      SRI_LANKA_POLYGON.forEach(([lon, lat], idx) => {
        const [x, y] = projectLonLat(lon, lat, box);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(11, 14, 20, 0.13)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      // 3. Horizontal scanline LED dot-matrix sampling inside authentic India polygons
      const step = density === 'high' ? 8 : 11;
      const dotRadius = density === 'high' ? 1.55 : 2.05;
      const mainRGB = isDark ? '226, 232, 240' : '11, 14, 20';
      const accentRGB = isDark ? '96, 165, 250' : '29, 78, 216';

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const [lon, lat] = unprojectXY(x, y, box);
          if (lon < 67 || lon > 98.5 || lat < 5.5 || lat > 38) continue;

          if (isInsideIndia(lon, lat)) {
            const wave = Math.sin(lon * 0.42 + lat * 0.25) * 0.5 + 0.5;
            const onTropic = Math.abs(lat - 23.4366) < 0.24;
            const onMeridian = Math.abs(lon - 80.0) < 0.22;
            const r = dotRadius * (0.72 + wave * 0.42);
            const alpha = isDark ? 0.34 + wave * 0.44 : 0.32 + wave * 0.48;

            ctx.beginPath();
            ctx.arc(x, y, onTropic || onMeridian ? r * 1.15 : r, 0, Math.PI * 2);
            ctx.fillStyle =
              onTropic || onMeridian
                ? `rgba(${accentRGB}, ${Math.min(0.9, alpha + 0.18)})`
                : `rgba(${mainRGB}, ${alpha})`;
            ctx.fill();
          }
        }
      }

      // Lakshadweep coordinate dots
      LAKSHADWEEP_COORDS.forEach(([lon, lat]) => {
        const [x, y] = projectLonLat(lon, lat, box);
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${mainRGB}, 0.7)`;
        ctx.fill();
      });

      // 4. Crisp India coastal boundary vector outline
      if (showOutline) {
        const drawPoly = (poly: Array<[number, number]>) => {
          ctx.beginPath();
          poly.forEach(([lon, lat], idx) => {
            const [x, y] = projectLonLat(lon, lat, box);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.stroke();
        };

        ctx.save();
        ctx.strokeStyle = isDark
          ? 'rgba(244, 243, 239, 0.52)'
          : 'rgba(11, 14, 20, 0.52)';
        ctx.lineWidth = 1.15;
        drawPoly(INDIA_MAINLAND_POLYGON);
        ANDAMAN_NICOBAR_POLYGONS.forEach(drawPoly);
        ctx.restore();
      }

      // 5. Mathematical sun-synchronous orbital pass trajectories (not fake stations)
      if (showOrbitalArcs) {
        ctx.save();
        ctx.strokeStyle = isDark
          ? 'rgba(96, 165, 250, 0.28)'
          : 'rgba(29, 78, 216, 0.24)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 7]);

        const tracks = [71.5, 83.2, 92.4];
        tracks.forEach((baseLon, idx) => {
          ctx.beginPath();
          for (let lat = 6.5; lat <= 37.5; lat += 0.8) {
            const lon = baseLon - (lat - 20) * 0.14;
            const [x, y] = projectLonLat(lon, lat, box);
            if (lat === 6.5) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Travelling satellite sub-point marker along ground track
          const t = ((orbitalPhase * (0.28 + idx * 0.06) + idx * 0.37) % 1 + 1) % 1;
          const sLat = 37.5 - t * 31.0;
          const sLon = baseLon - (sLat - 20) * 0.14;
          const [sx, sy] = projectLonLat(sLon, sLat, box);
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? '#60A5FA' : '#1D4ED8';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? 'rgba(96, 165, 250, 0.4)'
            : 'rgba(29, 78, 216, 0.34)';
          ctx.stroke();
          ctx.setLineDash([3, 7]);
        });
        ctx.restore();
      }

      // 6. Plot ONLY user-registered real organization markers (never invented)
      filteredOrgs.forEach((org) => {
        const [x, y] = projectLonLat(org.lon, org.lat, box);
        const isSelected = selectedOrg?.id === org.id;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, isSelected ? 7.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#60A5FA' : '#1D4ED8';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, isSelected ? 12 : 9, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? 'rgba(96,165,250,0.48)' : 'rgba(29,78,216,0.4)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = isDark ? '#F4F3EF' : '#0B0E14';
        ctx.fillText(org.name, x + 12, y + 4);
        ctx.restore();
      });
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderMap();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!motionReduced && showOrbitalArcs) {
        orbitalPhase += dt * 0.22;
      }
      renderMap();
      if (!motionReduced && showOrbitalArcs) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!motionReduced && showOrbitalArcs) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    isDark,
    zoom,
    pan,
    showGraticule,
    showOutline,
    showOrbitalArcs,
    density,
    filteredOrgs,
    selectedOrg,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const [lon, lat] = unprojectXY(lx, ly, {
        width: rect.width,
        height: rect.height,
        paddingX: rect.width < 640 ? 24 : 52,
        paddingY: rect.width < 640 ? 28 : 42,
        zoom,
        panX: pan.x,
        panY: pan.y,
      });
      setCursorGeo({ lon, lat, inside: isInsideIndia(lon, lat) });
    }

    if (isDragging && dragStartRef.current) {
      setPan({
        x: dragStartRef.current.px + (e.clientX - dragStartRef.current.x),
        y: dragStartRef.current.py + (e.clientY - dragStartRef.current.y),
      });
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const box = {
      width: rect.width,
      height: rect.height,
      paddingX: rect.width < 640 ? 24 : 52,
      paddingY: rect.width < 640 ? 28 : 42,
      zoom,
      panX: pan.x,
      panY: pan.y,
    };

    for (const org of filteredOrgs) {
      const [ox, oy] = projectLonLat(org.lon, org.lat, box);
      if (Math.hypot(lx - ox, ly - oy) <= 14) {
        setSelectedOrg(org);
        return;
      }
    }

    if (formOpen) {
      const [lon, lat] = unprojectXY(lx, ly, box);
      setLatInput(lat.toFixed(4));
      setLonInput(lon.toFixed(4));
    }
  };

  const handleSubmitOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireSignIn();
      return;
    }
    const lat = Number(latInput);
    const lon = Number(lonInput);

    if (!name.trim() || !city.trim() || !stateName.trim()) {
      setFormError('Please provide the organization name, city, and state.');
      return;
    }
    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < 6 || lat > 37.8 || lon < 67 || lon > 98.5) {
      setFormError('Coordinates must be valid WGS84 values within India bounds (6–37.8°N, 67–98.5°E).');
      return;
    }

    setFormError(null);
    try {
      await onAddOrganization({
        name: name.trim(),
        category,
        city: city.trim(),
        state: stateName.trim(),
        lat,
        lon,
        website: website.trim() || undefined,
        summary: summary.trim(),
      });

      setName('');
      setCity('');
      setStateName('');
      setLatInput('');
      setLonInput('');
      setWebsite('');
      setSummary('');
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save organization.');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-16 sm:px-8">
      {/* Header Row */}
      <div className="mb-8 flex flex-col justify-between gap-6 border-b border-black/[0.08] pb-6 lg:flex-row lg:items-end dark:border-white/[0.1]">
        <div>
          <p className="mb-2 font-mono text-[11px] tracking-[0.2em] text-[#0B0E14]/55 uppercase dark:text-[#F4F3EF]/55">
            Discovery Atlas
            <span className="mx-2 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true">
              ·
            </span>
            WGS84 Geographic Projection
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#0B0E14] sm:text-4xl dark:text-[#F4F3EF]">
            India Aerospace Map
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#0B0E14]/68 dark:text-[#F4F3EF]/68">
            Mathematically projected dot-matrix geography using actual latitude and longitude
            boundaries. No fabricated markers are shown; only organizations registered on this
            atlas appear on the map.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase transition-colors hover:bg-[#1a2232] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] lg:self-auto dark:bg-[#F4F3EF] dark:text-[#0B0E14] dark:hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Register Organization</span>
        </button>
      </div>

      {/* Main Split Map Viewport + Registry Side Column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Interactive Geographic Dot-Matrix Stage */}
        <div className="relative overflow-hidden rounded-xl border border-black/[0.08] bg-[#FAF9F6] dark:border-white/[0.1] dark:bg-[#0B0F17]">
          {/* Map Canvas */}
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setCursorGeo(null);
            }}
            onClick={handleCanvasClick}
            className={`relative h-[520px] w-full select-none sm:h-[600px] ${
              isDragging ? 'cursor-grabbing' : formOpen ? 'cursor-crosshair' : 'cursor-grab'
            }`}
            role="img"
            aria-label="Interactive dot-matrix geographic map of India showing latitude and longitude projection"
          >
            <canvas ref={canvasRef} className="block h-full w-full" />

            {/* Top-left Layer Controls */}
            <div className="pointer-events-auto absolute top-4 left-4 flex flex-wrap items-center gap-1.5 rounded-lg border border-black/[0.08] bg-[#F4F3EF]/90 p-1.5 backdrop-blur-md dark:border-white/[0.1] dark:bg-[#070A0F]/88">
              <span className="flex items-center gap-1 px-2 font-mono text-[10px] tracking-[0.1em] text-[#0B0E14]/55 uppercase dark:text-[#F4F3EF]/55">
                <Layers className="h-3 w-3" />
                Layers
              </span>
              <button
                type="button"
                onClick={() => setShowOutline((v) => !v)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  showOutline
                    ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                    : 'text-[#0B0E14]/65 hover:bg-black/5 dark:text-[#F4F3EF]/65 dark:hover:bg-white/5'
                }`}
              >
                Boundary
              </button>
              <button
                type="button"
                onClick={() => setShowGraticule((v) => !v)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  showGraticule
                    ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                    : 'text-[#0B0E14]/65 hover:bg-black/5 dark:text-[#F4F3EF]/65 dark:hover:bg-white/5'
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setShowOrbitalArcs((v) => !v)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  showOrbitalArcs
                    ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                    : 'text-[#0B0E14]/65 hover:bg-black/5 dark:text-[#F4F3EF]/65 dark:hover:bg-white/5'
                }`}
              >
                Orbits
              </button>
              <button
                type="button"
                onClick={() => setDensity((d) => (d === 'standard' ? 'high' : 'standard'))}
                className="rounded px-2 py-1 text-[11px] font-medium text-[#0B0E14]/70 transition-colors hover:bg-black/5 dark:text-[#F4F3EF]/70 dark:hover:bg-white/5"
              >
                {density === 'standard' ? 'Dense' : 'Fine'}
              </button>
            </div>

            {/* Bottom-right Zoom & Reset Controls */}
            <div className="pointer-events-auto absolute right-4 bottom-4 flex flex-col gap-1 rounded-lg border border-black/[0.08] bg-[#F4F3EF]/90 p-1 backdrop-blur-md dark:border-white/[0.1] dark:bg-[#070A0F]/88">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded text-[#0B0E14] hover:bg-black/5 dark:text-[#F4F3EF] dark:hover:bg-white/10"
                aria-label="Zoom in"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded text-[#0B0E14] hover:bg-black/5 dark:text-[#F4F3EF] dark:hover:bg-white/10"
                aria-label="Zoom out"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="flex h-8 w-8 items-center justify-center rounded text-[#0B0E14] hover:bg-black/5 dark:text-[#F4F3EF] dark:hover:bg-white/10"
                aria-label="Reset map view"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Bottom-left Coordinate Readout */}
            <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-lg border border-black/[0.08] bg-[#F4F3EF]/90 px-3 py-1.5 font-mono text-[11px] tabular-nums text-[#0B0E14]/75 backdrop-blur-md dark:border-white/[0.1] dark:bg-[#070A0F]/88 dark:text-[#F4F3EF]/75">
              <Crosshair className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              {cursorGeo ? (
                <span>
                  {cursorGeo.lat.toFixed(2)}°N, {cursorGeo.lon.toFixed(2)}°E
                  <span className="ml-2 text-[#0B0E14]/45 dark:text-[#F4F3EF]/45">
                    {cursorGeo.inside ? 'India' : 'Ocean / Region'}
                  </span>
                </span>
              ) : (
                <span>Move pointer to inspect coordinates</span>
              )}
            </div>

            {formOpen && (
              <div className="pointer-events-none absolute top-4 right-4 rounded-md border border-[#1D4ED8]/30 bg-[#1D4ED8]/10 px-3 py-1.5 font-mono text-[11px] text-[#1D4ED8] backdrop-blur-md dark:border-[#60A5FA]/35 dark:bg-[#60A5FA]/15 dark:text-[#93C5FD]">
                Click map to pick coordinates
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Registry Search, Honest Empty State, or Register Form */}
        <aside className="flex flex-col gap-5">
          {formOpen ? (
            <form
              onSubmit={handleSubmitOrg}
              className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                  Add Organization
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded p-1 text-[#0B0E14]/60 hover:bg-black/5 dark:text-[#F4F3EF]/60 dark:hover:bg-white/10"
                  aria-label="Close form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                    Organization name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Legal organization name"
                    className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                    Sector
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as Exclude<OrganizationCategory, 'All'>)
                    }
                    className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                      State
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                      Latitude (°N)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                      placeholder="12.9716"
                      className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 font-mono text-xs tabular-nums text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                      Longitude (°E)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={lonInput}
                      onChange={(e) => setLonInput(e.target.value)}
                      placeholder="77.5946"
                      className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 font-mono text-xs tabular-nums text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                    Website (optional)
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://"
                    className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                    Focus summary
                  </label>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Brief description of aerospace capabilities"
                    className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-700 dark:text-rose-400">{formError}</p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#0B0E14] py-2.5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14] dark:hover:bg-white"
                >
                  {currentUserId ? 'Save to Live Registry' : 'Sign In to Register'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex h-full flex-col rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
              <div className="flex items-baseline justify-between border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
                <h2 className="font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                  Registered Directory
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                  {filteredOrgs.length} entries
                </span>
              </div>

              <div className="relative mt-4">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#0B0E14]/40 dark:text-[#F4F3EF]/40" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name, city, or sector"
                  className="w-full rounded-lg border border-black/12 bg-white py-2 pr-3 pl-9 text-sm text-[#0B0E14] focus:border-[#1D4ED8] focus:outline-none dark:border-white/12 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {CATEGORIES.slice(0, 5).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                        : 'text-[#0B0E14]/60 hover:bg-black/[0.05] dark:text-[#F4F3EF]/60 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex-1 overflow-y-auto">
                {filteredOrgs.length === 0 ? (
                  <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-black/12 px-5 py-8 text-center dark:border-white/12">
                    <p className="font-display text-sm font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
                      No registered organizations yet
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#0B0E14]/60 dark:text-[#F4F3EF]/60">
                      STAR ATLAS displays only verified and user-submitted entries. No fictional
                      organizations or invented map markers are included.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFormOpen(true)}
                      className="mt-5 rounded-full border border-black/18 px-4 py-2 text-xs font-medium text-[#0B0E14] transition-colors hover:border-black/40 dark:border-white/20 dark:text-[#F4F3EF] dark:hover:border-white/40"
                    >
                      Register First Entry
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                    {filteredOrgs.map((org) => (
                      <li key={org.id} className="py-3">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrg(org)}
                            className="text-left"
                          >
                            <p className="font-display text-sm font-semibold text-[#0B0E14] hover:text-[#1D4ED8] dark:text-[#F4F3EF] dark:hover:text-[#60A5FA]">
                              {org.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#0B0E14]/60 dark:text-[#F4F3EF]/60">
                              {org.category} · {org.city}, {org.state}
                            </p>
                            <p className="mt-1 font-mono text-[11px] tabular-nums text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                              {org.lat.toFixed(4)}°N, {org.lon.toFixed(4)}°E
                            </p>
                          </button>
                          {currentUserId && org.ownerId === currentUserId && (
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedOrg?.id === org.id) setSelectedOrg(null);
                                void onRemoveOrganization(org.id);
                              }}
                              className="rounded p-1.5 text-[#0B0E14]/45 hover:bg-rose-500/10 hover:text-rose-600 dark:text-[#F4F3EF]/45 dark:hover:text-rose-400"
                              aria-label={`Remove ${org.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        {org.summary && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[#0B0E14]/68 dark:text-[#F4F3EF]/68">
                            {org.summary}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
