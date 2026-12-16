import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { resolveWorldQuestAsset } from '../assets';
import type { WorldQuestMission } from '../types';

const MAP_TOP = 84; // latitudes shown: 84° N to the pole in the south
const MAP_BOTTOM = -90;
export const worldX = (lng: number) => ((lng + 180) / 360) * 100;
export const worldY = (lat: number) => ((MAP_TOP - lat) / (MAP_TOP - MAP_BOTTOM)) * 100;

/** The world from space with one large pin for each place. A pin is a button, so it works by tap, mouse or keyboard. */
export const WorldMap: React.FC<{
  missions: WorldQuestMission[];
  selectedId: string | null;
  completedIds: string[];
  onSelect: (mission: WorldQuestMission) => void;
}> = ({ missions, selectedId, completedIds, onSelect }) => {
  const done = new Set(completedIds);
  const frame = useRef<HTMLDivElement | null>(null);
  const selected = missions.find((m) => m.id === selectedId);
  const lng = selected?.coordinates.lng;
  // On a phone the map is wider than the screen and slides sideways; the chosen place comes to the middle.
  useEffect(() => {
    const el = frame.current;
    if (el && lng !== undefined) el.scrollLeft = (worldX(lng) / 100) * el.scrollWidth - el.clientWidth / 2;
  }, [lng]);
  return (
    <div className="wq-world-frame" ref={frame}>
    <div className="wq-world" role="group" aria-label="World map. Choose a place.">
      <img src={resolveWorldQuestAsset('/src/assets/maps/world.webp')} alt="" className="wq-world-img" />
      {missions.map((m) => {
        const on = m.id === selectedId;
        return (
          <button
            key={m.id}
            type="button"
            aria-pressed={on}
            aria-label={`${m.city}, ${m.country}${done.has(m.id) ? '. Stamp earned' : ''}`}
            onClick={() => onSelect(m)}
            className={`wq-pin${on ? ' is-on' : ''}${done.has(m.id) ? ' is-done' : ''}`}
            style={{ left: `${Math.min(97.5, Math.max(2.5, worldX(m.coordinates.lng)))}%`, top: `${worldY(m.coordinates.lat)}%` }}
          >
            <span className="wq-pin-dot">{done.has(m.id) && <Check aria-hidden="true" />}</span>
            {on && <span className={`wq-pin-name${worldX(m.coordinates.lng) > 70 ? ' is-left' : ''}`}>{m.city}</span>}
          </button>
        );
      })}
    </div>
    </div>
  );
};

/** Opening shot of a mission: the world map zooms down to the place, then its photo appears. Still with calm motion. */
export const FlyIn: React.FC<{ mission: WorldQuestMission; children: React.ReactNode }> = ({ mission, children }) => (
  <div className="wq-fly">
    {children}
    <div className="wq-fly-world" aria-hidden="true">
      <img
        src={resolveWorldQuestAsset('/src/assets/maps/world.webp')}
        alt=""
        style={{ transformOrigin: `${worldX(mission.coordinates.lng)}% ${worldY(mission.coordinates.lat)}%` }}
      />
    </div>
  </div>
);
