import { LocalAdviser } from "./LocalAdviser";
import { useEffect, useRef, useState } from 'react';
import { browserStore } from '../localStore';
import { createBackup, downloadBackup, type Backup } from '../backup';
import { parseBackup, restoreBackup } from '../restore';
import type { Lang } from '../i18n';
interface Account {
    token: string;
    id: string;
    username: string;
}
interface Remote {
    revision: number;
    data: Backup | null;
}
const TEXT = {
    en: { title: 'Local learning workspace', info: 'Runs on your own computer. Separate browser profiles act as separate clients. Signing in does not upload your work.', register: 'Create local account', login: 'Sign in', name: 'Account name', password: 'Password (at least 12 characters)', enable: 'Enable sync for this account: send my saved fields, groups, notes, visits, photos and recorded locations to the local server.', sync: 'Sync now', waiting: 'Waiting for the local server. Local work is kept. Retry after reconnecting.', saved: 'Last sync succeeded. New edits need Sync now or reconnection.', error: 'Operation failed. Check the local server/account and keep your backup.', conflict: 'Two versions need your choice. Neither has been overwritten. Download your local backup before replacing it.', mine: 'Keep this browser version', server: 'Use server version', confirm: 'I understand the server version replaces this browser’s local work.', logout: 'Sign out', serverBackup: 'Download synced backup', backup: 'Download local backup', delete: 'Delete my server account and synced data', deleteConfirm: 'I want to delete my server account. My browser data stays here.', status: 'Status', signed: 'Signed in as', idle: 'Sync is off.', busy: 'Working…', remote: 'Server revision', privacy: 'Local-only learning setup; no paid service or email. Password recovery is unavailable. Keep backups. API responses and account tokens are not cached by the app.' },
    de: { title: 'Lokaler Lern-Arbeitsbereich', info: 'Läuft auf Ihrem Computer. Getrennte Browserprofile sind getrennte Clients. Anmelden lädt keine Einträge hoch.', register: 'Lokales Konto erstellen', login: 'Anmelden', name: 'Kontoname', password: 'Passwort (mindestens 12 Zeichen)', enable: 'Sync für dieses Konto aktivieren: Felder, Gruppen, Notizen, Besuche, Fotos und aufgezeichnete Standorte an den lokalen Server senden.', sync: 'Jetzt synchronisieren', waiting: 'Warte auf den lokalen Server. Lokale Einträge bleiben erhalten. Nach dem Verbinden erneut versuchen.', saved: 'Letzter Sync erfolgreich. Neue Änderungen benötigen Jetzt synchronisieren oder erneutes Verbinden.', error: 'Vorgang fehlgeschlagen. Lokalen Server/Konto prüfen und Sicherung behalten.', conflict: 'Zwei Versionen benötigen Ihre Wahl. Keine wurde überschrieben. Vor dem Ersetzen lokale Sicherung herunterladen.', mine: 'Diese Browserversion behalten', server: 'Serverversion verwenden', confirm: 'Ich verstehe, dass die Serverversion die lokalen Einträge dieses Browsers ersetzt.', logout: 'Abmelden', serverBackup: 'Synchronisierte Sicherung herunterladen', backup: 'Lokale Sicherung herunterladen', delete: 'Serverkonto und synchronisierte Daten löschen', deleteConfirm: 'Ich möchte mein Serverkonto löschen. Die Browserdaten bleiben hier.', status: 'Status', signed: 'Angemeldet als', idle: 'Sync ist aus.', busy: 'Wird bearbeitet…', remote: 'Serverrevision', privacy: 'Lokale Lernumgebung; kein Bezahldienst oder E-Mail. Keine Passwortwiederherstellung. Sicherungen behalten. API-Antworten und Kontotokens werden von der App nicht zwischengespeichert.' },
};
function comparable(data: Backup) { return JSON.stringify([data.saved_fields, data.checks, data.observations, data.groups ?? []]); }
async function fingerprint(data: Backup) { const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(comparable(data))); return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
export function WorkspaceSync({ lang, onRestored }: {
    lang: Lang;
    onRestored: () => void;
}) {
    const t = TEXT[lang];
    const [account, setAccount] = useState<Account | null>(null);
    const accountRef = useRef<Account | null>(null);
    accountRef.current = account;
    const generation = useRef(0), lock = useRef(false);
    const [enabled, setEnabled] = useState(false), [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<'idle' | 'saved' | 'waiting' | 'error'>('idle');
    const [remote, setRemote] = useState<Remote | null>(null);
    const [replace, setReplace] = useState(false), [deleting, setDeleting] = useState(false);
    const key = (a: Account) => `cropews.sync.${a.id}`;
    const api = async (path: string, method = 'GET', data?: unknown, a = accountRef.current) => {
        const response = await fetch(`/workspace/${path}`, { method, cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(a ? { Authorization: `Bearer ${a.token}` } : {}) }, body: data === undefined ? undefined : JSON.stringify(data) });
        if (!response.ok)
            throw Error(String(response.status));
        return response.json();
    };
    const sync = async (resolution?: 'mine' | 'server') => {
        const a = accountRef.current;
        if (!a || !enabled || lock.current)
            return;
        const id = generation.current;
        lock.current = true;
        setBusy(true);
        try {
            const local = parseBackup(JSON.stringify(createBackup(browserStore())));
            const server: Remote = await api('state');
            if (id !== generation.current)
                return;
            if (server.data)
                server.data = parseBackup(JSON.stringify(server.data));
            const metadata = JSON.parse(browserStore()?.getItem(key(a)) ?? 'null') as {
                revision: number;
                hash: string;
            } | null;
            const remember = async (revision: number, data: Backup) => { browserStore()?.setItem(key(a), JSON.stringify({ revision, hash: await fingerprint(data) })); };
            if (resolution && remote && remote.revision !== server.revision) {
                setRemote(server);
                setReplace(false);
                return;
            }
            if (resolution === 'server') {
                if (!replace || !server.data)
                    throw Error('Explicit replacement required');
                if (comparable(createBackup(browserStore())) !== comparable(local)) {
                    setRemote(server);
                    setReplace(false);
                    return;
                }
                const raw = window.localStorage;
                restoreBackup(raw, server.data, 'replace');
                await remember(server.revision, server.data);
                onRestored();
            }
            else if (server.data && comparable(server.data) === comparable(local)) {
                await remember(server.revision, local);
            }
            else if (!resolution && ((server.revision > 0 && !metadata) || (metadata && server.revision !== metadata.revision))) {
                setRemote(server);
                setReplace(false);
                return;
            }
            else {
                const result = await api('state', 'PUT', { revision: server.revision, data: local });
                if (id !== generation.current)
                    return;
                await remember(result.revision, local);
            }
            setRemote(null);
            setReplace(false);
            setStatus('saved');
        }
        catch (error) {
            if (id === generation.current)
                setStatus(error instanceof TypeError ? 'waiting' : 'error');
        }
        finally {
            lock.current = false;
            setBusy(false);
        }
    };
    const syncRef = useRef(sync);
    syncRef.current = sync;
    useEffect(() => {
        const online = () => {
            if (enabled)
                void syncRef.current();
        };
        window.addEventListener('online', online);
        return () => window.removeEventListener('online', online);
    }, [enabled]);
    useEffect(() => () => { generation.current++; }, []);
    const signOut = () => { generation.current++; setAccount(null); setEnabled(false); setRemote(null); setStatus('idle'); };
    return <section aria-label={t.title} className="backup-tools"><h2>{t.title}</h2><p>{t.info}</p><p className="hint">{t.privacy}</p>
    {!account ? <form onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                setBusy(true);
                const method = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') ?? 'login';
                void api(method, 'POST', { username: form.get('username'), password: form.get('password') }, null).then((value: Account) => { generation.current++; setAccount(value); setStatus('idle'); }).catch(() => setStatus('error')).finally(() => setBusy(false));
            }}><label>{t.name}<input name="username" autoComplete="username" required minLength={3} maxLength={40}/></label><label>{t.password}<input name="password" type="password" autoComplete="current-password" required minLength={12} maxLength={128}/></label><button type="submit" value="login" disabled={busy}>{t.login}</button><button type="submit" value="register" disabled={busy}>{t.register}</button></form> : <>
      <p>{t.signed}: {account.username}</p>
      <LocalAdviser key={account.id} token={account.token} accountId={account.id} lang={lang}/>
      <button type="button" disabled={busy} onClick={() => {
                void api('state').then((value: Remote) => {
                    if (!value.data)
                        throw Error('No synced data');
                    downloadBackup(parseBackup(JSON.stringify(value.data)));
                }).catch(() => setStatus('error'));
            }}>{t.serverBackup}</button>
      <label><input type="checkbox" checked={enabled} disabled={busy} onChange={(e) => { setEnabled(e.target.checked); setStatus('idle'); setRemote(null); }}/>{t.enable}</label>
      <button type="button" disabled={!enabled || busy} onClick={() => void sync()}>{t.sync}</button>
      <button type="button" disabled={busy} onClick={() => { void api('logout', 'POST').catch(() => { }); signOut(); }}>{t.logout}</button>
      {remote && <div role="alert"><p>{t.conflict} {t.remote}: {remote.revision} · {remote.data?.saved_fields.length ?? 0} fields · {remote.data?.observations.length ?? 0} visits</p><button type="button" disabled={busy} onClick={() => void sync('mine')}>{t.mine}</button><label><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)}/>{t.confirm}</label><button type="button" disabled={busy || !replace || !remote.data} onClick={() => void sync('server')}>{t.server}</button></div>}
      <label><input type="checkbox" checked={deleting} onChange={(e) => setDeleting(e.target.checked)}/>{t.deleteConfirm}</label><button type="button" disabled={!deleting || busy} onClick={() => { setBusy(true); void api('account', 'DELETE').then(() => { browserStore()?.setItem(key(account), 'null'); signOut(); }).catch(() => setStatus('error')).finally(() => setBusy(false)); }}>{t.delete}</button>
    </>}
    <button type="button" onClick={() => {
            try {
                downloadBackup(createBackup(browserStore()));
            }
            catch {
                setStatus('error');
            }
        }}>{t.backup}</button>
    <p role="status">{t.status}: {busy ? t.busy : t[status]}</p>
  </section>;
}
