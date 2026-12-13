import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, Eye, Globe, Layers, MapPin, Mountain, Navigation, ShieldCheck } from 'lucide-react';
import { WORLDQUEST_ASSETS } from '../assets';
import { calculateDistanceKm } from '../missionEngine';
import type { Continent, WorldQuestMission } from '../types';

const GOOGLE_MAPS_API_KEY =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_MAPS_API_KEY) ||
  '';

const GOOGLE_MAPS_MAP_ID =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_MAPS_MAP_ID) ||
  'DEMO_MAP_ID';

const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

const CONTINENT_CENTERS: Record<Continent, { lat: number; lng: number }> = {
  'North America': { lat: 38, lng: -98 },
  'South America': { lat: -15, lng: -62 },
  Europe: { lat: 49, lng: 12 },
  Africa: { lat: 5, lng: 20 },
  Asia: { lat: 32, lng: 98 },
  Oceania: { lat: -25, lng: 145 },
  Antarctica: { lat: -75, lng: 10 },
};

// Simplified stylized continent outlines (lon, lat pairs) for the offline/interactive 3D orthographic globe
const CONTINENT_POLYGONS: { name: Continent; pts: [number, number][] }[] = [
  {
    name: 'North America',
    pts: [
      [-165, 65], [-135, 68], [-95, 68], [-62, 52], [-75, 35], [-82, 24],
      [-98, 22], [-84, 9], [-78, 8], [-105, 19], [-122, 37], [-135, 56],
    ],
  },
  {
    name: 'South America',
    pts: [
      [-79, 10], [-62, 10], [-35, -6], [-40, -23], [-58, -38], [-68, -54],
      [-75, -45], [-71, -18], [-81, -4],
    ],
  },
  {
    name: 'Europe',
    pts: [
      [-9, 37], [-5, 48], [6, 54], [18, 69], [40, 66], [42, 46],
      [28, 41], [15, 38], [3, 42],
    ],
  },
  {
    name: 'Africa',
    pts: [
      [-17, 15], [-6, 35], [11, 37], [33, 31], [44, 12], [51, 11],
      [40, -11], [32, -28], [19, -35], [12, -16], [8, 4], [-8, 5],
    ],
  },
  {
    name: 'Asia',
    pts: [
      [35, 38], [55, 55], [95, 72], [140, 68], [160, 58], [140, 38],
      [122, 24], [105, 10], [98, 18], [78, 8], [67, 25], [50, 29], [36, 32],
    ],
  },
  {
    name: 'Oceania',
    pts: [
      [114, -22], [130, -12], [148, -18], [153, -28], [146, -38],
      [130, -32], [115, -34],
    ],
  },
  {
    name: 'Antarctica',
    pts: [
      [-180, -72], [-120, -73], [-60, -65], [0, -70], [60, -68],
      [120, -67], [175, -72], [180, -85], [-180, -85],
    ],
  },
];

function projectOrthographic(
  lat: number,
  lng: number,
  centerLat: number,
  centerLng: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; visible: boolean } {
  const toRad = Math.PI / 180;
  const phi = lat * toRad;
  const lam = lng * toRad;
  const phi0 = centerLat * toRad;
  const lam0 = centerLng * toRad;
  const cosC =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);

  const x = cx + radius * Math.cos(phi) * Math.sin(lam - lam0);
  const y =
    cy -
    radius *
      (Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));

  return { x, y, visible: cosC >= -0.05 };
}

interface RouteOverlayProps {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
}

function GoogleRouteLine({ origin, destination }: RouteOverlayProps) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib) return;
    const line = new mapsLib.Polyline({
      path: [origin, destination],
      geodesic: true,
      strokeColor: '#0284C7',
      strokeOpacity: 0.9,
      strokeWeight: 3,
    });
    line.setMap(map);
    return () => {
      line.setMap(null);
    };
  }, [map, mapsLib, origin, destination]);

  return null;
}

interface StreetViewPanelProps {
  lat: number;
  lng: number;
  locationLabel: string;
}

function StreetViewPanel({ lat, lng, locationLabel }: StreetViewPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const streetViewLib = useMapsLibrary('streetView');
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    if (!streetViewLib || !containerRef.current) return;
    let active = true;
    const svService = new streetViewLib.StreetViewService();
    setStatus('loading');

    svService.getPanorama(
      { location: { lat, lng }, radius: 5000 },
      (
        data: { location?: { latLng?: { lat: () => number; lng: () => number } } } | null,
        responseStatus: string
      ) => {
        if (!active) return;
        if (responseStatus === 'OK' && data?.location?.latLng && containerRef.current) {
          setStatus('ready');
          new streetViewLib.StreetViewPanorama(containerRef.current, {
            position: data.location.latLng,
            pov: { heading: 120, pitch: 5 },
            zoom: 1,
            addressControl: false,
            fullscreenControl: true,
          });
        } else {
          setStatus('unavailable');
        }
      }
    );

    return () => {
      active = false;
    };
  }, [streetViewLib, lat, lng]);

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
      <div
        ref={containerRef}
        className={`h-full w-full ${status === 'ready' ? 'block' : 'hidden'}`}
      />
      {status === 'loading' && (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-200">
          Searching nearest Google Street View imagery around {locationLabel}…
        </div>
      )}
      {status === 'unavailable' && (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-900 p-6 text-center text-slate-100">
          <Eye className="h-7 w-7 text-amber-400" />
          <p className="max-w-md text-sm font-medium">
            No public Street View road panorama was found within 5 km of {locationLabel} (common for
            protected rainforests, coral reefs, mountains, and polar stations).
          </p>
          <p className="max-w-md text-xs text-slate-300">
            Switch to Satellite / Terrain view or the Illustrated Expedition Mode to inspect this
            biome safely.
          </p>
        </div>
      )}
    </div>
  );
}

export interface WorldGlobeMapProps {
  missions: WorldQuestMission[];
  selectedMission: WorldQuestMission | null;
  completedIds: string[];
  lightweightMode: boolean;
  onToggleLightweight: (next: boolean) => void;
  onSelectMission?: (mission: WorldQuestMission) => void;
  focusMode?: 'global' | 'mission';
  reducedMotion?: boolean;
}

export const WorldGlobeMap: React.FC<WorldGlobeMapProps> = ({
  missions,
  selectedMission,
  completedIds,
  lightweightMode,
  onToggleLightweight,
  onSelectMission,
  focusMode = 'global',
  reducedMotion = false,
}) => {
  const hasGoogleKey = Boolean(GOOGLE_MAPS_API_KEY);
  const [viewMode, setViewMode] = useState<'globe' | 'google' | 'streetview' | 'lightweight'>(
    () => {
      if (lightweightMode) return 'lightweight';
      if (focusMode === 'mission' && hasGoogleKey) return 'google';
      return 'globe';
    }
  );
  const [googleMapType, setGoogleMapType] = useState<'hybrid' | 'satellite' | 'terrain' | 'roadmap'>(
    'hybrid'
  );
  const [center, setCenter] = useState<{ lat: number; lng: number }>(() =>
    selectedMission
      ? { lat: selectedMission.coordinates.lat, lng: selectedMission.coordinates.lng }
      : { lat: 18, lng: 12 }
  );
  const dragRef = useRef<{ dragging: boolean; x: number; y: number; lat: number; lng: number }>({
    dragging: false,
    x: 0,
    y: 0,
    lat: 18,
    lng: 12,
  });

  useEffect(() => {
    if (lightweightMode && (viewMode === 'google' || viewMode === 'streetview')) {
      setViewMode('lightweight');
    }
  }, [lightweightMode, viewMode]);

  useEffect(() => {
    if (selectedMission) {
      setCenter({
        lat: selectedMission.coordinates.lat,
        lng: selectedMission.coordinates.lng,
      });
    }
  }, [selectedMission]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const computedDistanceKm = useMemo(() => {
    if (!selectedMission) return null;
    return calculateDistanceKm(selectedMission.coordinates, selectedMission.routeTarget);
  }, [selectedMission]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      dragging: true,
      x: e.clientX,
      y: e.clientY,
      lat: center.lat,
      lng: center.lng,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const nextLng = ((dragRef.current.lng - dx * 0.45 + 540) % 360) - 180;
    const nextLat = Math.max(-78, Math.min(78, dragRef.current.lat + dy * 0.35));
    setCenter({ lat: nextLat, lng: nextLng });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const focusContinent = (continent: Continent) => {
    setCenter(CONTINENT_CENTERS[continent]);
    if (viewMode === 'lightweight') setViewMode('globe');
  };

  const globeRadius = 152;
  const cx = 240;
  const cy = 180;

  const activeArtwork = selectedMission
    ? WORLDQUEST_ASSETS[selectedMission.artworkKey]
    : WORLDQUEST_ASSETS.panoramaLandmarks;

  return (
    <section
      aria-label="WorldQuest Interactive Globe and Geospatial Explorer"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      {/* Mode Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {selectedMission
              ? `${selectedMission.city}, ${selectedMission.country}`
              : 'Interactive World Globe & Satellite Explorer'}
          </h3>
          <p className="text-xs text-slate-600">
            {selectedMission ? (
              <span className="font-mono tabular-nums">
                {selectedMission.coordinates.lat.toFixed(2)}°,{' '}
                {selectedMission.coordinates.lng.toFixed(2)}° · Elevation{' '}
                {selectedMission.elevationMeters} m · Target {selectedMission.routeTarget.name} (
                {computedDistanceKm ?? selectedMission.routeTarget.approxDistanceKm} km)
              </span>
            ) : (
              'Drag the 3D orthographic globe, jump to any continent, or inspect missions in Satellite & Lightweight modes.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Map view modes">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'globe'}
            onClick={() => setViewMode('globe')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'globe'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            3D Globe
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'google'}
            disabled={!hasGoogleKey || lightweightMode}
            onClick={() => setViewMode('google')}
            title={
              !hasGoogleKey
                ? 'Configure VITE_GOOGLE_MAPS_API_KEY to enable live Google Maps Satellite & Terrain'
                : lightweightMode
                  ? 'Disable Lightweight Mode to load live Google Maps imagery'
                  : 'Open live Google Maps Satellite & Terrain view'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
              viewMode === 'google'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Google Maps
          </button>

          {selectedMission && (
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'streetview'}
              disabled={!hasGoogleKey || lightweightMode}
              onClick={() => setViewMode('streetview')}
              title={
                !hasGoogleKey
                  ? 'Configure VITE_GOOGLE_MAPS_API_KEY for embedded Street View'
                  : 'Explore street-level panorama'
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                viewMode === 'streetview'
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Street View
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'lightweight'}
            onClick={() => {
              onToggleLightweight(!lightweightMode);
              setViewMode(!lightweightMode ? 'lightweight' : 'globe');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'lightweight'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Lightweight Mode
          </button>
        </div>
      </div>

      {/* VIEW 1: Interactive 3D Orthographic World Globe */}
      {viewMode === 'globe' && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
            <svg
              viewBox="0 0 480 360"
              className="h-[340px] w-full select-none touch-none sm:h-[370px]"
              role="img"
              aria-label="Draggable 3D world globe showing WorldQuest expedition beacons across all seven continents"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              <defs>
                <radialGradient id="wqOceanGrad" cx="38%" cy="32%" r="70%">
                  <stop offset="0%" stopColor="#1e5a85" />
                  <stop offset="65%" stopColor="#0f3554" />
                  <stop offset="100%" stopColor="#081c30" />
                </radialGradient>
                <clipPath id="wqGlobeClip">
                  <circle cx={cx} cy={cy} r={globeRadius} />
                </clipPath>
              </defs>

              {/* Subtle starfield coordinates */}
              <rect width="480" height="360" fill="#09131f" />
              <circle cx={cx} cy={cy} r={globeRadius + 5} fill="none" stroke="#1e3a5f" strokeWidth="1" />
              <circle cx={cx} cy={cy} r={globeRadius} fill="url(#wqOceanGrad)" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.45" />

              {/* Graticule Latitude / Longitude Lines */}
              <g clipPath="url(#wqGlobeClip)" stroke="#38bdf8" strokeOpacity="0.16" fill="none" strokeWidth="0.75">
                {[-60, -30, 0, 30, 60].map((lat) => {
                  const pts: string[] = [];
                  for (let lng = -180; lng <= 180; lng += 12) {
                    const p = projectOrthographic(lat, lng, center.lat, center.lng, globeRadius, cx, cy);
                    if (p.visible) pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
                  }
                  return pts.length > 2 ? <polyline key={`lat-${lat}`} points={pts.join(' ')} /> : null;
                })}
                {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lng) => {
                  const pts: string[] = [];
                  for (let lat = -84; lat <= 84; lat += 12) {
                    const p = projectOrthographic(lat, lng, center.lat, center.lng, globeRadius, cx, cy);
                    if (p.visible) pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
                  }
                  return pts.length > 2 ? <polyline key={`lng-${lng}`} points={pts.join(' ')} /> : null;
                })}
              </g>

              {/* Continent Landmasses */}
              <g clipPath="url(#wqGlobeClip)">
                {CONTINENT_POLYGONS.map((cont) => {
                  const projected = cont.pts
                    .map(([lng, lat]) =>
                      projectOrthographic(lat, lng, center.lat, center.lng, globeRadius, cx, cy)
                    )
                    .filter((p) => p.visible);
                  if (projected.length < 3) return null;
                  const pathD =
                    projected
                      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                      .join(' ') + ' Z';
                  return (
                    <path
                      key={cont.name}
                      d={pathD}
                      fill={cont.name === 'Antarctica' ? '#cbd5e1' : '#1b6b58'}
                      fillOpacity={cont.name === 'Antarctica' ? '0.68' : '0.78'}
                      stroke="#6ee7b7"
                      strokeOpacity="0.35"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Route corridor arc for selected mission */}
                {selectedMission && (() => {
                  const p1 = projectOrthographic(
                    selectedMission.coordinates.lat,
                    selectedMission.coordinates.lng,
                    center.lat,
                    center.lng,
                    globeRadius,
                    cx,
                    cy
                  );
                  const p2 = projectOrthographic(
                    selectedMission.routeTarget.lat,
                    selectedMission.routeTarget.lng,
                    center.lat,
                    center.lng,
                    globeRadius,
                    cx,
                    cy
                  );
                  if (!p1.visible || !p2.visible) return null;
                  return (
                    <g>
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#fbbf24"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <circle cx={p2.x} cy={p2.y} r="4" fill="#fbbf24" />
                    </g>
                  );
                })()}

                {/* Mission Markers */}
                {missions.map((m) => {
                  const p = projectOrthographic(
                    m.coordinates.lat,
                    m.coordinates.lng,
                    center.lat,
                    center.lng,
                    globeRadius,
                    cx,
                    cy
                  );
                  if (!p.visible) return null;
                  const isSelected = selectedMission?.id === m.id;
                  const isDone = completedSet.has(m.id);
                  return (
                    <g
                      key={m.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCenter({ lat: m.coordinates.lat, lng: m.coordinates.lng });
                        onSelectMission?.(m);
                      }}
                    >
                      {isSelected && !reducedMotion && (
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="11"
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="1.5"
                          strokeOpacity="0.8"
                        />
                      )}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isSelected ? 6 : 4.2}
                        fill={isSelected ? '#f59e0b' : isDone ? '#10b981' : '#38bdf8'}
                        stroke="#0f172a"
                        strokeWidth="1.2"
                      />
                      {isSelected && (
                        <text
                          x={p.x + 9}
                          y={p.y + 4}
                          fill="#f8fafc"
                          fontSize="11"
                          fontWeight="600"
                          style={{ paintOrder: 'stroke', stroke: '#09131f', strokeWidth: 3 }}
                        >
                          {m.city}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Bottom-left compass telemetry */}
            <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-slate-950/80 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 tabular-nums backdrop-blur-xs">
              <Compass className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Center {center.lat.toFixed(1)}°, {center.lng.toFixed(1)}° · Drag to rotate
              </span>
            </div>
          </div>

          {/* Quick Continent Jump Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CONTINENT_CENTERS) as Continent[]).map((cont) => (
              <button
                key={cont}
                type="button"
                onClick={() => focusContinent(cont)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900"
              >
                {cont}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: Live Google Maps Platform (@vis.gl/react-google-maps) */}
      {viewMode === 'google' && hasGoogleKey && !lightweightMode && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['hybrid', 'satellite', 'terrain', 'roadmap'] as const).map((typeId) => (
                <button
                  key={typeId}
                  type="button"
                  onClick={() => setGoogleMapType(typeId)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${
                    googleMapType === typeId
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {typeId}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              Google Maps Platform · Satellite & Terrain
            </span>
          </div>

          <div className="h-[360px] w-full overflow-hidden rounded-xl border border-slate-200">
            <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
              <GoogleMap
                defaultCenter={
                  selectedMission
                    ? selectedMission.coordinates
                    : { lat: center.lat, lng: center.lng }
                }
                center={
                  selectedMission
                    ? selectedMission.coordinates
                    : undefined
                }
                defaultZoom={selectedMission ? 11 : 3}
                mapId={GOOGLE_MAPS_MAP_ID}
                mapTypeId={googleMapType}
                gestureHandling="greedy"
                internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                className="h-full w-full"
              >
                {(selectedMission ? [selectedMission] : missions).map((m) => (
                  <AdvancedMarker
                    key={m.id}
                    position={m.coordinates}
                    title={`${m.city}, ${m.country} — ${m.title}`}
                    onClick={() => onSelectMission?.(m)}
                  >
                    <div className="flex items-center gap-1 rounded-full border-2 border-white bg-sky-700 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
                      <MapPin className="h-3 w-3" />
                      <span>{m.city}</span>
                    </div>
                  </AdvancedMarker>
                ))}

                {selectedMission && (
                  <>
                    <AdvancedMarker
                      position={{
                        lat: selectedMission.routeTarget.lat,
                        lng: selectedMission.routeTarget.lng,
                      }}
                      title={selectedMission.routeTarget.name}
                    >
                      <div className="flex items-center gap-1 rounded-full border-2 border-white bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
                        <Navigation className="h-3 w-3" />
                        <span>{selectedMission.routeTarget.name}</span>
                      </div>
                    </AdvancedMarker>
                    <GoogleRouteLine
                      origin={selectedMission.coordinates}
                      destination={{
                        lat: selectedMission.routeTarget.lat,
                        lng: selectedMission.routeTarget.lng,
                      }}
                    />
                  </>
                )}
              </GoogleMap>
            </APIProvider>
          </div>
        </div>
      )}

      {/* VIEW 3: Embedded Google Street View Panorama */}
      {viewMode === 'streetview' && hasGoogleKey && !lightweightMode && selectedMission && (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
          <StreetViewPanel
            lat={selectedMission.coordinates.lat}
            lng={selectedMission.coordinates.lng}
            locationLabel={`${selectedMission.city}, ${selectedMission.country}`}
          />
        </APIProvider>
      )}

      {/* VIEW 4: Accessible Illustrated Lightweight Explorer (COPPA K-2 Default & Offline Mode) */}
      {viewMode === 'lightweight' && (
        <div className="overflow-hidden rounded-xl border border-emerald-200 bg-stone-50">
          <div className="relative h-52 w-full sm:h-60">
            <img
              src={activeArtwork.src}
              alt={activeArtwork.alt}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 text-white">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200">
                Lightweight & Classroom-Safe Explorer
              </p>
              <p className="font-display text-xl font-semibold">
                {selectedMission
                  ? `${selectedMission.city}, ${selectedMission.country}`
                  : 'All 7 Continents Ready Offline'}
              </p>
            </div>
          </div>

          {selectedMission && (
            <div className="grid gap-3 p-4 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Coordinates
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {selectedMission.coordinates.lat.toFixed(2)}°,{' '}
                  {selectedMission.coordinates.lng.toFixed(2)}°
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <Mountain className="h-3.5 w-3.5 text-emerald-700" />
                  Elevation
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {selectedMission.elevationMeters} meters
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <Navigation className="h-3.5 w-3.5 text-sky-700" />
                  Route Corridor
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {selectedMission.routeTarget.name} (
                  {computedDistanceKm ?? selectedMission.routeTarget.approxDistanceKm} km)
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Honest Geospatial Platform & Google Earth Note */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {hasGoogleKey
            ? 'Live Google Maps Platform (Satellite, Terrain, Hybrid & Street View) active. Lightweight & 3D Globe modes remain available offline.'
            : 'Running in built-in 3D Globe & Lightweight Explorer mode (add VITE_GOOGLE_MAPS_API_KEY to activate live Google Maps Satellite & Street View).'}
        </span>
        <span className="text-slate-600">
          Note: Google Earth does not provide a public embeddable third-party JS SDK; WorldQuest uses official Google Maps Platform APIs.
        </span>
      </div>
    </section>
  );
};
