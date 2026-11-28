import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SubfieldEntry } from '../api';
import type { Lang } from '../i18n';
import { patchPosition } from '../visitLocation';
const T = {
  en: { use: 'Show my position once', clear: 'Clear my position', waiting: 'Getting your position…',
    denied: 'Location permission was declined. You can still inspect the patches and record a visit.',
    failed: 'Location is unavailable or timed out. You can continue without it.',
    unsupported: 'Location is not supported in this browser.',
    limits: 'One position only; no background tracking. It is not saved or uploaded. Refresh manually as you move. This is not a route or permission to enter land.',
    poor: 'Poor accuracy: the position may be far from the area you want to inspect.',
    unavailable: 'This older patch grid has no supported map coordinates. Your position cannot be placed on it.',
    outside: 'Your position is outside this patch view. The accuracy area may still overlap it.',
    date: 'Satellite patches dated', caution: 'Candidate areas to investigate, not confirmed damage. North is toward the top for a north-up grid.',
    position: 'One-time position', accuracy: 'Reported accuracy radius', at: 'Position measured at',
  },
  de: { use: 'Meine Position einmal anzeigen', clear: 'Meine Position löschen', waiting: 'Position wird ermittelt…',
    denied: 'Standortfreigabe abgelehnt. Sie können weiterhin die Bereiche prüfen und einen Besuch festhalten.',
    failed: 'Standort nicht verfügbar oder Zeitüberschreitung. Sie können ohne Standort fortfahren.',
    unsupported: 'Dieser Browser unterstützt keine Standortbestimmung.',
    limits: 'Nur eine Position; keine Hintergrundverfolgung. Kein Speichern oder Hochladen. Beim Bewegen manuell aktualisieren. Keine Route oder Erlaubnis zum Betreten von Land.',
    poor: 'Geringe Genauigkeit: Die Position kann weit vom gewünschten Prüfbereich entfernt liegen.',
    unavailable: 'Dieses ältere Raster hat keine unterstützten Kartenkoordinaten. Ihre Position kann darin nicht angezeigt werden.',
    outside: 'Ihre Position liegt außerhalb dieser Ansicht. Der Genauigkeitsbereich kann sie dennoch überlappen.',
    date: 'Satellitenbereiche vom', caution: 'Zu untersuchende Bereiche, keine bestätigten Schäden. Bei nordorientierten Rastern liegt Norden oben.',
    position: 'Einmalige Position', accuracy: 'Gemeldeter Genauigkeitsradius', at: 'Position gemessen am',
  },
};
export function VisitLocation({ entry, lang, children }: { entry: SubfieldEntry; lang: Lang; children: ReactNode }) {
  const t = T[lang];
  const request = useRef(0);
  const [position, setPosition] = useState<{ lon: number; lat: number; accuracy: number; timestamp: number } | null>(null);
  const [status, setStatus] = useState<'waiting' | 'denied' | 'failed' | 'unsupported' | null>(null);
  useEffect(() => () => { request.current++; }, []);
  const point = position ? patchPosition(entry, position.lon, position.lat, position.accuracy) : null;
  const inside = point && point.x >= 0 && point.x <= 100 && point.y >= 0 && point.y <= 100;
  return <section aria-label={t.position}>
    <p>{t.date} {entry.date}. {t.caution}</p><p className="hint">{t.limits}</p>
    <button type="button" onClick={() => {
      const id = ++request.current; setPosition(null);
      if (!navigator.geolocation) { setStatus('unsupported'); return; }
      setStatus('waiting');
      try { navigator.geolocation.getCurrentPosition((p) => {
        if (id !== request.current) return;
        const { longitude: lon, latitude: lat, accuracy } = p.coords;
        if (![lon, lat, accuracy, p.timestamp].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || accuracy < 0) { setStatus('failed'); return; }
        setPosition({ lon, lat, accuracy, timestamp: p.timestamp }); setStatus(null);
      }, (error) => { if (id === request.current) setStatus(error.code === 1 ? 'denied' : 'failed'); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      } catch { setStatus('failed'); }
    }}>{t.use}</button>
    <button type="button" disabled={!position && status !== 'waiting'} onClick={() => { request.current++; setPosition(null); setStatus(null); }}>{t.clear}</button>
    {status && <p role="status">{t[status]}</p>}
    {position && <div role="status">
      <p>{t.position}: {position.lat.toFixed(6)}, {position.lon.toFixed(6)}. {t.accuracy}: {Math.ceil(position.accuracy)} m.</p>
      <p>{t.at}: {new Date(position.timestamp).toLocaleString(lang)}</p>
      {position.accuracy > 50 && <p>{t.poor}</p>}
      {!point && <p>{t.unavailable}</p>}{point && !inside && <p>{t.outside}</p>}
    </div>}
    <div style={{ position: 'relative', width: 'fit-content', maxWidth: '100%', overflow: 'hidden' }}>
      {children}
      {inside && point && <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        <ellipse cx={point.x} cy={point.y} rx={point.rx} ry={point.ry} fill="#0070dd" fillOpacity="0.18" stroke="#003b77" strokeWidth="0.5" />
        <circle cx={point.x} cy={point.y} r="2" fill="#0060c0" stroke="white" strokeWidth="1" />
      </svg>}
    </div>
  </section>;
}
