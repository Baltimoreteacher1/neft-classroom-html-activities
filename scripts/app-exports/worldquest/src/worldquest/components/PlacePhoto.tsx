import React from 'react';
import { resolveWorldQuestAsset, WORLDQUEST_ASSETS } from '../assets';
import { PLACES } from '../places';
import type { WorldQuestMission } from '../types';

/** The real photo of a mission's place. A teacher-made mission has none, so it keeps its painted picture. */
export const PlacePhoto: React.FC<{ mission: WorldQuestMission; className?: string; eager?: boolean; decorative?: boolean }> = ({
  mission,
  className = '',
  eager = false,
  decorative = false,
}) => {
  const place = PLACES[mission.id];
  const art = WORLDQUEST_ASSETS[mission.artworkKey];
  return (
    <img
      src={place ? resolveWorldQuestAsset(`/src/assets/places/${mission.id}.webp`) : art.src}
      alt={decorative ? '' : place ? place.alt : art.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`block object-cover ${className}`}
    />
  );
};

export const PhotoCredit: React.FC<{ missionId: string }> = ({ missionId }) => {
  const place = PLACES[missionId];
  if (!place) return null;
  return (
    <p className="wq-credit">
      Photo:{' '}
      <a href={place.source} target="_blank" rel="noopener noreferrer">
        {place.credit}
      </a>
      ,{' '}
      {place.licenseUrl ? (
        <a href={place.licenseUrl} target="_blank" rel="license noopener noreferrer">
          {place.license}
        </a>
      ) : (
        place.license
      )}
    </p>
  );
};

/** Every photo and map credit in one fold, for the pages that show many photos at once. */
export const AllCredits: React.FC<{ missions: WorldQuestMission[] }> = ({ missions }) => (
  <details className="wq-fold">
    <summary>Photo and map credits</summary>
    <p className="wq-credit">
      Satellite maps:{' '}
      <a href="https://cloudless.eox.at" target="_blank" rel="noopener noreferrer">
        Sentinel-2 cloudless
      </a>{' '}
      by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016),{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener noreferrer">
        CC BY 4.0
      </a>
      , brightened. World map: NASA Blue Marble. Photos are resized and some are cropped.
    </p>
    <ul className="wq-credits">
      {missions.filter((m) => PLACES[m.id]).map((m) => (
        <li key={m.id}>
          <strong>{m.city}.</strong> <PhotoCredit missionId={m.id} />
        </li>
      ))}
    </ul>
  </details>
);
