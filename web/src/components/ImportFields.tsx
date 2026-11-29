import { useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { IMPORT_TEXT, MAX_FIELDS_FILE, parseFieldsFile } from '../importFields';
import { SAVED_FIELDS_KEY, saveFields, type SavedField, type LocalStore } from '../savedFields';
import { Boundary } from './Boundary';
export function ImportFields({ lang, fields, store, onChange }: { lang: Lang; fields: SavedField[]; store: LocalStore | null; onChange: (fields: SavedField[]) => void }) {
  const t = IMPORT_TEXT[lang], request = useRef(0);
  const [preview, setPreview] = useState<ReturnType<typeof parseFieldsFile> | null>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'invalid' | 'failed' | 'saved' | null>(null);
  return <details className="evidence"><summary>{t.title}</summary><p>{t.format}</p><p className="hint">{t.warning}</p>
    <label>{t.file}<input type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={async (e) => {
      const id = ++request.current; setPreview(null); setStatus(null); setText('');
      const file = e.target.files?.[0]; if (!file) return;
      try { if (file.size > MAX_FIELDS_FILE) throw Error('Large'); const value = await file.text(); if (id === request.current) { setPreview(parseFieldsFile(value, fields)); setText(value); } } catch { if (id === request.current) setStatus('invalid'); }
    }} /></label>
    {preview && <><p>{t.rejected}: {preview.rejected} · {t.duplicates}: {preview.duplicates}</p>
      {preview.fields.map((f) => <article key={f.field_id}><h3>{f.name} · {f.imported_id}</h3><Boundary geometry={f.boundary!} label={`${t.preview}: ${f.name}`} /></article>)}
      <button type="button" disabled={!preview.fields.length} onClick={() => {
        try {
          if (!store) throw Error('Unavailable');
          const raw: unknown = JSON.parse(store.getItem(SAVED_FIELDS_KEY) ?? '[]');
          if (!Array.isArray(raw) || JSON.stringify(raw) !== JSON.stringify(fields)) throw Error('Changed data; reopen preview');
          const next = [...fields, ...parseFieldsFile(text, fields).fields];
          if (!saveFields(store, next)) throw Error('Save failed');
          onChange(next); setPreview(null); setText(''); setStatus('saved');
        } catch { setStatus('failed'); }
      }}>{t.approve}</button></>}
    {status && <p role={status === 'saved' ? 'status' : 'alert'}>{t[status]}</p>}
  </details>;
}
