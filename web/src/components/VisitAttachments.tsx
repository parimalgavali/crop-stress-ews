import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { ATTACH_TEXT, prepareVisitPhoto, type Attachments } from '../visitAttachments';
export function VisitAttachments({ value, onChange, onBusy, lang, prepare = prepareVisitPhoto }: {
  value: Attachments; onChange: (value: Attachments) => void; onBusy: (busy: boolean) => void; lang: Lang; prepare?: typeof prepareVisitPhoto;
}) {
  const t = ATTACH_TEXT[lang];
  const photoRequest = useRef(0), locationRequest = useRef(0);
  const current = useRef(value); current.current = value;
  const [status, setStatus] = useState<'busy' | 'error' | null>(null);
  const [locationStatus, setLocationStatus] = useState<'waiting' | 'failedLocation' | null>(null);
  useEffect(() => { onBusy(status === 'busy' || locationStatus === 'waiting'); }, [status, locationStatus, onBusy]);
  useEffect(() => () => { photoRequest.current++; locationRequest.current++; }, []);
  return <fieldset><legend>{t.photo}</legend>
    <label>{t.photo}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const id = ++photoRequest.current; setStatus('busy');
      try { const photo_data = await prepare(file); if (id === photoRequest.current) { onChange({ ...current.current, photo_data }); setStatus(null); } }
      catch { if (id === photoRequest.current) setStatus('error'); }
      e.target.value = '';
    }} /></label>
    {status && <p role={status === 'error' ? 'alert' : 'status'}>{t[status]}</p>}
    {value.photo_data && <img className="visit-photo" src={value.photo_data} alt={t.preview} />}
    <button type="button" disabled={!value.photo_data && status !== 'busy'} onClick={() => { photoRequest.current++; setStatus(null); onChange({ ...value, photo_data: undefined }); }}>{t.removePhoto}</button>
    <button type="button" onClick={() => {
      const id = ++locationRequest.current; setLocationStatus('waiting');
      const fail = () => { if (id === locationRequest.current) setLocationStatus('failedLocation'); };
      if (!navigator.geolocation) { fail(); return; }
      try { navigator.geolocation.getCurrentPosition((p) => {
        if (id !== locationRequest.current) return;
        const { latitude, longitude, accuracy: accuracy_m } = p.coords;
        if (![latitude, longitude, accuracy_m, p.timestamp].every(Number.isFinite) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracy_m < 0) { fail(); return; }
        onChange({ ...current.current, location: { latitude, longitude, accuracy_m, recorded_at: new Date(p.timestamp).toISOString() } }); setLocationStatus(null);
      }, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }); } catch { fail(); }
    }}>{t.location}</button>
    {locationStatus && <p role="status">{t[locationStatus]}</p>}
    {value.location && <p>{value.location.latitude.toFixed(6)}, {value.location.longitude.toFixed(6)} · {t.accuracy}: {Math.ceil(value.location.accuracy_m)} m{value.location.accuracy_m > 50 ? ` · ${t.poor}` : ''}</p>}
    <button type="button" disabled={!value.location && locationStatus !== 'waiting'} onClick={() => { locationRequest.current++; setLocationStatus(null); onChange({ ...value, location: undefined }); }}>{t.removeLocation}</button>
    <p className="hint">{t.info}</p>
  </fieldset>;
}
