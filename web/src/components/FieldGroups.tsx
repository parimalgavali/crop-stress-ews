import { useEffect, useState } from 'react';
import type { Lang } from '../i18n';
import type { LocalStore, SavedField } from '../savedFields';
import { GROUP_TEXT, readGroups, writeGroups, type FieldGroup } from '../fieldGroups';
export function FieldGroups({ store, fields, lang, onFilter }: { store: LocalStore | null; fields: SavedField[]; lang: Lang; onFilter: (ids: string[] | null) => void }) {
  const t = GROUP_TEXT[lang];
  const [initial] = useState(() => { try { return { value: readGroups(store), error: false }; } catch { return { value: [], error: true }; } });
  const [groups, setGroups] = useState(initial.value);
  const [active, setActive] = useState('');
  const [status, setStatus] = useState<'saved' | 'removed' | 'error' | null>(null);
  useEffect(() => { onFilter(groups.find((g) => g.id === active)?.field_ids ?? null); }, [active, groups, onFilter]);
  const update = (next: FieldGroup[], message: 'saved' | 'removed' = 'saved') => {
    try { if (JSON.stringify(readGroups(store)) !== JSON.stringify(groups)) throw Error('Changed data'); writeGroups(store, next); setGroups(next); setStatus(message); } catch { setStatus('error'); }
  };
  return <section aria-label={t.title}><h3>{t.title}</h3><p className="hint">{t.privacy}</p>
    {initial.error && <p role="alert">{t.unreadable}</p>}
    <label>{t.filter}<select value={active} onChange={(e) => setActive(e.target.value)}><option value="">{t.all}</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
    <details className="evidence"><summary>{t.title}</summary>
      <form onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('groupName') ?? '').trim(); update([...groups, { id: crypto.randomUUID(), name, field_ids: [] }]); }}>
        <label>{t.name}<input name="groupName" required maxLength={80} /></label><button type="submit" disabled={initial.error}>{t.create}</button>
      </form>
      {groups.map((g) => <details key={g.id}><summary>{g.name}</summary>
        <form onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('rename') ?? '').trim(); update(groups.map((old) => old.id === g.id ? { ...old, name } : old)); }}>
          <label>{t.rename}: {g.name}<input name="rename" defaultValue={g.name} maxLength={80} required /></label><button type="submit">{t.rename}</button>
        </form>
        <fieldset><legend>{t.members}</legend>{fields.map((f) => <label className="report-option" key={f.field_id}><input type="checkbox" checked={g.field_ids.includes(f.field_id)} onChange={(e) => update(groups.map((old) => old.id === g.id ? { ...old, field_ids: e.target.checked ? [...old.field_ids, f.field_id] : old.field_ids.filter((id) => id !== f.field_id) } : old))} />{f.name || f.field_id}</label>)}</fieldset>
        <button type="button" onClick={() => update(groups.filter((old) => old.id !== g.id), 'removed')}>{t.remove}: {g.name}</button>
      </details>)}
    </details>
    {status && <p role={status === 'error' ? 'alert' : 'status'}>{t[status]}</p>}
  </section>;
}
