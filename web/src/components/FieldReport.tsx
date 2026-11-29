import { OBS_TEXT } from "../observationText";
import { useState } from 'react';
import type { Lang } from '../i18n';
import { browserStore } from '../localStore';
import { OBS_STORAGE_KEY, type Observation } from '../observations';
import { parseBackup } from '../restore';
import { fieldLink } from '../fieldLink';
import { fieldReportHtml, REPORT_TEXT, type ReportOptions } from '../fieldReport';
export function FieldReport({ fieldId, district, summary, asOf, issuedAt, lang }: { fieldId: string; district: string; summary: string; asOf?: string; issuedAt?: string; lang: Lang }) {
  const t = REPORT_TEXT[lang];
  const [visits, setVisits] = useState<Observation[] | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [options, setOptions] = useState<ReportOptions>({ notes: false, photos: false, locations: false });
  const [status, setStatus] = useState<'done' | 'error' | 'invalid' | null>(null);
  const html = fieldReportHtml({ field: fieldId, district, summary, asOf, issuedAt, lang, link: fieldLink(fieldId), visits: (visits ?? []).filter((_, i) => chosen.includes(i)), options });
  const file = () => new File([html], 'field-visit-report.html', { type: 'text/html' });
  return <section aria-label={t.title}>
    <button type="button" onClick={() => {
      try {
        const store = browserStore(); if (!store) throw Error('Storage unavailable');
        const data = parseBackup(JSON.stringify({ schema_version: 1, exported_at: new Date().toISOString(), saved_fields: [], checks: {}, observations: JSON.parse(store.getItem(OBS_STORAGE_KEY) ?? '[]'), excluded: [] }));
        setVisits((data.observations as Observation[]).filter((v) => v.field_id === fieldId)); setChosen([]); setOptions({ notes: false, photos: false, locations: false }); setStatus(null);
      } catch { setVisits(null); setStatus('invalid'); }
    }}>{t.open}</button>
    {visits && <>
      <p>{t.intro}</p><p className="hint">{t.link}</p>
      <fieldset><legend>{t.visits}</legend>{visits.map((v, i) => <label className="report-option" key={i}><input type="checkbox" checked={chosen.includes(i)} onChange={(e) => setChosen((old) => e.target.checked ? [...old, i] : old.filter((n) => n !== i))} />{v.observed_at} · {OBS_TEXT[lang].labels[v.symptom]}</label>)}</fieldset>
      {(['notes', 'photos', 'locations'] as const).map((key) => <label className="report-option" key={key}><input type="checkbox" checked={options[key]} onChange={(e) => setOptions({ ...options, [key]: e.target.checked })} />{t[key]}</label>)}
      <iframe className="report-preview" title={t.preview} sandbox="" srcDoc={html} />
      <div className="more-buttons"><button type="button" onClick={() => {
        const url = URL.createObjectURL(file()); const a = document.createElement('a'); a.href = url; a.download = 'field-visit-report.html'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setStatus('done');
      }}>{t.download}</button>
      {typeof navigator.share === 'function' && <button type="button" onClick={async () => {
        try { const attachment = file(); if (!navigator.canShare?.({ files: [attachment] })) { setStatus('error'); return; } await navigator.share({ files: [attachment], title: t.title }); }
        catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus('error'); }
      }}>{t.share}</button>}</div><p className="hint">{t.fallback}</p>
    </>}
    {status && <p role={status === 'done' ? 'status' : 'alert'}>{t[status]}</p>}
  </section>;
}
