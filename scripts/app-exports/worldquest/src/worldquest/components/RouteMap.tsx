import React, { useState } from 'react';
import { Compass, Flag, MapPin, Ruler, Route, Volume2, ZoomIn } from 'lucide-react';
import { resolveWorldQuestAsset } from '../assets';
import { PLACES } from '../places';
import type { WorldQuestMission } from '../types';

type Tool = 'route' | 'distance' | 'direction';

/** The longest round distance that fits in about a quarter of the map. */
export function scaleBar(kmWide: number): { km: number; percent: number } {
  const steps = [0.5, 1, 2, 5, 10, 20, 50];
  const km = [...steps].reverse().find((k) => k / kmWide <= 0.3) ?? steps[0];
  return { km, percent: (km / kmWide) * 100 };
}

/**
 * A real satellite picture of the place with the start, the goal and three map tools. Each tool draws one thing and
 * says it in one sentence the student can hear and reuse.
 */
export const RouteMap: React.FC<{
  mission: WorldQuestMission;
  onSpeak: (text: string) => void;
}> = ({ mission, onSpeak }) => {
  const place = PLACES[mission.id];
  const [used, setUsed] = useState<Tool[]>([]);
  const [tool, setTool] = useState<Tool | null>(null);
  const [close, setClose] = useState(false);
  const map = place?.map ?? null;
  // Without a satellite picture the two points sit on a plain drawn map.
  const [x1, y1] = map?.start ?? [28, 62];
  const [x2, y2] = map?.goal ?? [72, 38];
  const goal = mission.routeTarget.name;
  const direction = map ? place.direction : null;
  const lines: Record<Tool, string> = {
    route: `The route goes from ${mission.city} to ${goal}.`,
    distance: `The trip is about ${mission.routeTarget.approxDistanceKm} ${mission.routeTarget.approxDistanceKm === 1 ? 'kilometer' : 'kilometers'}.`,
    direction: `From ${mission.city}, go ${direction}.`,
  };
  const tools: { id: Tool; label: string; icon: React.ReactNode }[] = [
    { id: 'route', label: 'Show the route', icon: <Route aria-hidden="true" /> },
    { id: 'distance', label: 'How far?', icon: <Ruler aria-hidden="true" /> },
    ...(direction ? [{ id: 'direction' as const, label: 'Which way?', icon: <Compass aria-hidden="true" /> }] : []),
  ];
  const use = (id: Tool) => {
    setTool(id);
    setUsed((now) => (now.includes(id) ? now : [...now, id]));
  };
  const bar = map ? scaleBar(map.kmWide) : null;
  const angle = (Math.atan2((x2 - x1) * 1.6, y1 - y2) * 180) / Math.PI;
  const shown = used.length > 0;

  return (
    <section aria-labelledby="wq-route-title" className="wq-card">
      <h2 id="wq-route-title" className="wq-h2">
        Use the map tools
      </h2>
      <div className="wq-tools">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tool === t.id}
            onClick={() => use(t.id)}
            className={`wq-tool${tool === t.id ? ' is-on' : ''}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
        {map && (
          <button type="button" aria-pressed={close} onClick={() => setClose((v) => !v)} className={`wq-tool${close ? ' is-on' : ''}`}>
            <ZoomIn aria-hidden="true" /> {close ? 'Zoom out' : 'Zoom in'}
          </button>
        )}
      </div>

      <div className={`wq-route${map ? '' : ' is-drawn'}`}>
        <div
          className="wq-route-inner"
          style={close ? { transform: 'scale(1.9)', transformOrigin: `${(x1 + x2) / 2}% ${(y1 + y2) / 2}%` } : undefined}
        >
          {map && (
            <img
              src={resolveWorldQuestAsset(`/src/assets/maps/${mission.id}.webp`)}
              alt={`Satellite picture of ${mission.city} from above, with ${mission.city} and ${goal} marked.`}
            />
          )}
          {shown && (
            <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1={x1 * 1.6} y1={y1} x2={x2 * 1.6} y2={y2} className="wq-line-back" />
              <line x1={x1 * 1.6} y1={y1} x2={x2 * 1.6} y2={y2} className="wq-line" />
            </svg>
          )}
          <span className="wq-mark is-start" style={{ left: `${x1}%`, top: `${y1}%` }}>
            <MapPin aria-hidden="true" />
          </span>
          <span className="wq-mark is-goal" style={{ left: `${x2}%`, top: `${y2}%` }}>
            <Flag aria-hidden="true" />
          </span>
          {tool === 'distance' && (
            <span className="wq-dist" style={{ left: `${(x1 + x2) / 2}%`, top: `${(y1 + y2) / 2}%` }}>
              {mission.routeTarget.approxDistanceKm} km
            </span>
          )}
        </div>
        {tool === 'direction' && direction && (
          <div className="wq-compass" aria-hidden="true">
            <b className="n">N</b>
            <b className="e">E</b>
            <b className="s">S</b>
            <b className="w">W</b>
            <i style={{ transform: `rotate(${angle}deg)` }} />
          </div>
        )}
        {bar && !close && (
          <div className="wq-scale" style={{ width: `${bar.percent}%` }}>
            {bar.km} km
          </div>
        )}
      </div>

      <ul className="wq-legend">
        <li>
          <span className="wq-key is-start">
            <MapPin aria-hidden="true" />
          </span>
          Start: {mission.city}
        </li>
        <li>
          <span className="wq-key is-goal">
            <Flag aria-hidden="true" />
          </span>
          Goal: {goal}
        </li>
      </ul>

      <div className="wq-say" aria-live="polite">
        {tool ? (
          <>
            <p>{lines[tool]}</p>
            <button type="button" className="wq-hear" onClick={() => onSpeak(lines[tool])}>
              <Volume2 aria-hidden="true" /> Listen
            </button>
          </>
        ) : (
          <p>Tap a tool. Then say the sentence.</p>
        )}
      </div>
      <p className="wq-credit">
        {map ? (
          <>
            Map:{' '}
            <a href="https://cloudless.eox.at" target="_blank" rel="noopener noreferrer">
              Sentinel-2 cloudless
            </a>{' '}
            by EOX (contains modified Copernicus Sentinel data 2016), CC BY 4.0.
          </>
        ) : (
          'This is a simple drawing. It is not to scale.'
        )}
      </p>
    </section>
  );
};
