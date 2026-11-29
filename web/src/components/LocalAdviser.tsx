import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '../i18n';
import { OBS_TEXT } from '../observationText';
import type { Observation } from '../observations';
import type { SavedField } from '../savedFields';
import { parseBackup } from '../restore';
import { validPhoto } from '../visitAttachments';
interface Grant {
    id: string;
    field_id: string;
    owner_id: string;
    adviser_id: string;
    owner_name: string;
    adviser_name: string;
    role: 'view' | 'edit';
    status: string;
}
interface Task {
    id: string;
    grant_id: string;
    field_id: string;
    due_date: string;
    note: string;
    status: string;
}
interface Review {
    id: string;
    reviewer_name: string;
    verdict: string;
    note: string;
}
interface Overview {
    fields: SavedField[];
    grants: Grant[];
    tasks: Task[];
    reviews: Review[];
}
interface Shared {
    field: SavedField;
    observations: {
        source_id: string;
        record: Observation;
    }[];
}
const T = {
    en: { who: 'Observer role (self-reported)', export: 'Download access and review records', exportInfo: 'This JSON includes review evidence and private details. It is separate from the app backup and contains no account tokens. Access, assignments and reviews otherwise stay in the local server database.', pending: 'pending', accepted: 'accepted', revoked: 'revoked', original: 'Original stored status', enStatus: 'unreviewed', title: 'Local adviser workspace', refresh: 'Refresh adviser workspace', info: 'Use separate local accounts to learn permissions. No email or real-person invitation is sent. Sync owned fields before sharing them.', field: 'Synced field to share', account: 'Existing local adviser account', role: 'Access level', view: 'View only', edit: 'Add findings and reviews', consent: 'I want this local account to access all synced visit notes, photos and recorded locations for this selected field.', invite: 'Invite local account', accept: 'Accept local field access', revoke: 'Revoke access', open: 'Open shared field', assign: 'Assign a visit', due: 'Visit due date', taskNote: 'Visit instructions', planned: 'planned', completed: 'completed', cancelled: 'cancelled', status: 'Visit status', visits: 'Assigned visits', reviews: 'Independent review records', record: 'Add adviser finding', date: 'Finding date', symptom: 'Finding', note: 'Finding note', review: 'Save separate review', verdict: 'Review decision', confirmed: 'confirmed', uncertain: 'uncertain', not_confirmed: 'not confirmed', reviewNote: 'Review note', saved: 'Local workspace updated.', error: 'Operation failed or permission changed. Refresh to check current access.', boundary: 'Shared observations', limits: 'A review is separate from the original observation and model prediction. Revoke stops future server access; it cannot erase an earlier download or already displayed copy.' },
    de: { who: 'Beobachterrolle (Selbstangabe)', export: 'Zugriff und Prüfprotokolle herunterladen', exportInfo: 'Diese JSON-Datei enthält Prüfnachweise und private Angaben. Sie ist getrennt von der App-Sicherung und enthält keine Kontotokens. Zugriff, Zuweisungen und Prüfungen bleiben sonst in der lokalen Serverdatenbank.', pending: 'ausstehend', accepted: 'angenommen', revoked: 'widerrufen', original: 'Ursprünglicher gespeicherter Status', enStatus: 'ungeprüft', title: 'Lokaler Berater-Arbeitsbereich', refresh: 'Berater-Arbeitsbereich aktualisieren', info: 'Nutzen Sie getrennte lokale Konten zum Lernen von Berechtigungen. Keine E-Mail oder Einladung an echte Personen. Eigene Felder vor dem Teilen synchronisieren.', field: 'Synchronisiertes Feld zum Teilen', account: 'Vorhandenes lokales Beraterkonto', role: 'Zugriff', view: 'Nur ansehen', edit: 'Beobachtungen und Prüfungen hinzufügen', consent: 'Dieses lokale Konto darf alle synchronisierten Besuchsnotizen, Fotos und aufgezeichneten Standorte dieses Feldes sehen.', invite: 'Lokales Konto einladen', accept: 'Lokalen Feldzugriff annehmen', revoke: 'Zugriff widerrufen', open: 'Geteiltes Feld öffnen', assign: 'Besuch zuweisen', due: 'Besuch fällig am', taskNote: 'Besuchshinweise', planned: 'geplant', completed: 'abgeschlossen', cancelled: 'abgesagt', status: 'Besuchsstatus', visits: 'Zugewiesene Besuche', reviews: 'Getrennte Prüfprotokolle', record: 'Beraterbeobachtung hinzufügen', date: 'Beobachtungsdatum', symptom: 'Beobachtung', note: 'Beobachtungsnotiz', review: 'Getrennte Prüfung speichern', verdict: 'Prüfentscheidung', confirmed: 'bestätigt', uncertain: 'unsicher', not_confirmed: 'nicht bestätigt', reviewNote: 'Prüfnotiz', saved: 'Lokaler Arbeitsbereich aktualisiert.', error: 'Vorgang fehlgeschlagen oder Berechtigung geändert. Aktuellen Zugriff neu laden.', boundary: 'Geteilte Beobachtungen', limits: 'Prüfungen bleiben getrennt von ursprünglicher Beobachtung und Modellvorhersage. Widerrufen stoppt künftigen Serverzugriff, löscht aber keine früheren Downloads oder bereits angezeigten Kopien.' },
};
export function LocalAdviser({ token, accountId, lang }: {
    token: string;
    accountId: string;
    lang: Lang;
}) {
    const t = T[lang];
    const [overview, setOverview] = useState<Overview | null>(null), [shared, setShared] = useState<Shared | null>(null);
    const [opened, setOpened] = useState<Grant | null>(null), [status, setStatus] = useState<'saved' | 'error' | null>(null);
    const [busy, setBusy] = useState(false);
    const api = useCallback(async (path: string, method = 'GET', data?: unknown) => {
        const response = await fetch(`/workspace/${path}`, { method, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
        if (!response.ok)
            throw Error('Access failed');
        return response.json();
    }, [token]);
    const refresh = useCallback(async () => {
        setShared(null);
        setOpened(null);
        setOverview(await api('collaboration') as Overview);
    }, [api]);
    useEffect(() => { let active = true; void api('collaboration').then((data: Overview) => { if (active)
        setOverview(data); }).catch(() => { if (active)
        setStatus('error'); }); return () => { active = false; }; }, [api]);
    const action = async (path: string, method: string, data?: unknown) => {
        setBusy(true);
        setStatus(null);
        try {
            await api(path, method, data);
            await refresh();
            setStatus('saved');
        }
        catch {
            setShared(null);
            setOpened(null);
            setStatus('error');
        }
        finally {
            setBusy(false);
        }
    };
    const owner = opened?.owner_id === accountId;
    const editable = owner || opened?.role === 'edit';
    return <section aria-label={t.title}><h3>{t.title}</h3><p>{t.info}</p><p className="hint">{t.limits}</p>
    <button type="button" disabled={busy} onClick={() => { void refresh().catch(() => setStatus('error')); }}>{t.refresh}</button>
    {overview && <>
      <p className="hint">{t.exportInfo}</p>
      <button type="button" disabled={busy} onClick={() => { void api('collaboration').then((data: Overview) => { const url = URL.createObjectURL(new Blob([JSON.stringify({ contract: 'cropews-local-collaboration', version: 1, exported_at: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'local-access-and-reviews.json'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }).catch(() => setStatus('error')); }}>{t.export}</button>
      <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void action('invitations', 'POST', { adviser: f.get('account'), field_id: f.get('field'), role: f.get('role') }); const checkbox = e.currentTarget.elements.namedItem('consent') as HTMLInputElement; checkbox.checked = false; }}>
        <label>{t.field}<select name="field" required><option value="">—</option>{overview.fields.map((f) => <option key={String(f.field_id)} value={String(f.field_id)}>{String(f.name)} · {String(f.field_id)}</option>)}</select></label>
        <label>{t.account}<input name="account" required minLength={3} maxLength={40}/></label>
        <label>{t.role}<select name="role"><option value="view">{t.view}</option><option value="edit">{t.edit}</option></select></label>
        <label><input type="checkbox" name="consent" required/>{t.consent}</label><button type="submit" disabled={busy}>{t.invite}</button>
      </form>
      <ul>{overview.grants.map((g) => <li key={g.id}>
        <p>{g.field_id} · {g.owner_name} → {g.adviser_name} · {g.role === 'edit' ? t.edit : t.view} · {t[g.status as 'pending' | 'accepted' | 'revoked']}</p>
        {g.adviser_id === accountId && g.status === 'pending' && <button disabled={busy} type="button" onClick={() => void action(`invitations/${g.id}/accept`, 'POST')}>{t.accept}: {g.field_id}</button>}
        {g.owner_id === accountId && g.status !== 'revoked' && <button disabled={busy} type="button" onClick={() => void action(`invitations/${g.id}`, 'DELETE')}>{t.revoke}: {g.field_id}</button>}
        {g.status === 'accepted' && <button type="button" disabled={busy} onClick={() => {
                        setBusy(true);
                        setShared(null);
                        setOpened(null);
                        void api(`shared/${g.id}`).then((data: Shared) => {
                            parseBackup(JSON.stringify({ schema_version: 1, exported_at: new Date().toISOString(), saved_fields: [data.field], checks: {}, observations: data.observations.map((o) => o.record), excluded: [] }));
                            setShared(data);
                            setOpened(g);
                        }).catch(() => setStatus('error')).finally(() => setBusy(false));
                    }}>{t.open}: {g.field_id}</button>}
        {g.owner_id === accountId && g.status === 'accepted' && g.role === 'edit' && <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void action('assignments', 'POST', { grant_id: g.id, due_date: f.get('due'), note: f.get('note') }); }}>
          <label>{t.due}: {g.field_id}<input name="due" type="date" required/></label><label>{t.taskNote}<input name="note" maxLength={280}/></label><button type="submit" disabled={busy}>{t.assign}: {g.field_id}</button>
        </form>}
      </li>)}</ul>
      <h4>{t.visits}</h4>{overview.tasks.map((task) => <div key={task.id}><p>{task.field_id} · {task.due_date} · {task.note}</p><label>{t.status}: {task.field_id}<select disabled={busy || !overview.grants.some((g) => g.id === task.grant_id && (g.owner_id === accountId || g.role === 'edit'))} value={task.status} onChange={(e) => void action(`assignments/${task.id}`, 'PATCH', { status: e.target.value })}>{(['planned', 'completed', 'cancelled'] as const).map((s) => <option value={s} key={s}>{t[s]}</option>)}</select></label></div>)}
      <h4>{t.reviews}</h4>{overview.reviews.map((r) => <p key={r.id}>{r.reviewer_name} · {t[r.verdict as 'confirmed' | 'uncertain' | 'not_confirmed']} · {r.note}</p>)}
    </>}
    {shared && opened && <section aria-label={t.boundary}><h4>{shared.field.name} · {opened.field_id}</h4>
      {shared.observations.map(({ source_id, record }) => <article key={source_id}><p>{record.observed_at} · {OBS_TEXT[lang].labels[record.symptom]} · {record.severity ? OBS_TEXT[lang].labels[record.severity] : OBS_TEXT[lang].unknown} · {t.original}: {record.review_status === 'unreviewed' ? t.enStatus : record.review_status} · {record.note}</p>
        {validPhoto(record.photo_data) && <img className="visit-photo" src={record.photo_data} alt={t.boundary}/>}
        {record.location && <p>{record.location.latitude}, {record.location.longitude} · {record.location.accuracy_m} m</p>}
        {editable && <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void action(`shared/${opened.id}/reviews`, 'POST', { source_id, verdict: f.get('verdict'), note: f.get('note') }); }}>
          <label>{t.verdict}<select name="verdict"><option value="uncertain">{t.uncertain}</option><option value="confirmed">{t.confirmed}</option><option value="not_confirmed">{t.not_confirmed}</option></select></label><label>{t.reviewNote}<input name="note" maxLength={2000}/></label><button type="submit" disabled={busy}>{t.review}</button>
        </form>}
      </article>)}
      {editable && <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void action(`shared/${opened.id}/observations`, 'POST', { observed_at: f.get('date'), observer_type: f.get('observer'), symptom: f.get('symptom'), note: f.get('note') }); }}>
        <label>{t.who}<select name="observer" defaultValue="other">{(['farmer','agronomist','developer','other'] as const).map((role) => <option key={role} value={role}>{OBS_TEXT[lang].labels[role]}</option>)}</select></label>
        <label>{t.date}<input name="date" type="date" required/></label><label>{t.symptom}<select name="symptom" aria-label={t.symptom}>{Object.entries(OBS_TEXT[lang].labels).filter(([key]) => ['none_seen', 'patchy_growth', 'yellowing', 'wilting', 'standing_water', 'bare_soil', 'lodging', 'other'].includes(key)).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label><label>{t.note}<input name="note" maxLength={10000}/></label><button type="submit" disabled={busy}>{t.record}</button>
      </form>}
    </section>}
    {status && <p role={status === 'error' ? 'alert' : 'status'}>{t[status]}</p>}
  </section>;
}
