import { WorkspaceSync } from "./components/WorkspaceSync";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchDates,
  fetchFields,
  fetchRisk,
  loadLive,
  loadScoreboard,
  type Scoreboard,
  type FieldCollection,
  type FieldRisk,
  type Level,
  type LiveSeason,
} from "./api";
import { IntroDialog } from "./components/IntroDialog";
import { OfflineVisits } from "./components/OfflineVisits";
import { BackupTools } from "./components/BackupTools";
import { ReadFieldButton } from "./components/ReadFieldButton";
import { MyFields } from "./components/MyFields";
import { browserStore } from "./savedFields";
import { MapView } from "./components/MapView";
import { LiveCard } from "./components/LiveCard";
import { CheckPanel } from "./components/CheckPanel";
import { RiskCard } from "./components/RiskCard";
import { formatDate, speechText, STRINGS, type Lang } from "./i18n";
import { outerRing } from "./fieldPhoto";
import {
  LIVE_STRINGS,
  healthLine,
  overviewCounts,
  staleNotice,
  worstLevel,
  worstFieldId,
  weeklyDigest,
} from "./live";
import { setUrlField, urlField } from "./fieldLink";

const YEARS = [2024, 2025];
const RANK: Record<Level, number> = { green: 0, amber: 1, red: 2 };
// Write-protected ntfy server (ADR 0073); no subscribe link without one.
const NTFY_URL = (import.meta.env.VITE_NTFY_URL ?? "").replace(/\/+$/, "");

function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(
    navigator.language.startsWith("de") ? "de" : "en",
  );
  const [year, setYear] = useState(YEARS[0]);
  const [dates, setDates] = useState<string[]>([]);
  const [dateIdx, setDateIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fields, setFields] = useState<FieldCollection | null>(null);
  const [selected, setSelected] = useState<string | null>(() =>
    urlField(window.location.search),
  );
  const [risk, setRisk] = useState<FieldRisk | null>(null);
  const [error, setError] = useState(false);
  const [isLive, setIsLive] = useState(() => urlField(window.location.search) != null);
  const [board, setBoard] = useState<Scoreboard | null | undefined>();
  const [live, setLive] = useState<LiveSeason | null>(null);
  const [liveError, setLiveError] = useState(false);
  const [intro, setIntro] = useState(
    () => { try { return browserStore()?.getItem("cropews-intro-seen") == null; } catch { return true; } },
  );
  const [localRevision, setLocalRevision] = useState(0);
  const [draft, setDraft] = useState<[number, number][] | null>(null);
  const s = STRINGS[lang];
  const l = LIVE_STRINGS[lang];
  const date = dates[dateIdx];
  const shown: FieldCollection | null = isLive
    ? (live?.fields ?? null)
    : fields;
  const online = useOnline();
  const offline = online ? null : l.offline;
  const stale = isLive && live ? staleNotice(live.as_of, lang) : null;
  const overview = isLive && live ? overviewCounts(live.risk) : null;
  const digest = isLive && live ? weeklyDigest(live, lang) : null;
  const liveField = isLive
    ? live?.fields.features.find((f) => f.properties.field_id === selected)
    : undefined;

  const [liveReadout, setLiveReadout] = useState<{ id: string | null; lang: Lang; text: string } | null>(null);
  const receiveSummary = useCallback((text: string) => {
    setLiveReadout((before) => before?.id === selected && before.lang === lang && before.text === text ? before : { id: selected, lang, text });
  }, [selected, lang]);
  const selectedRisk = isLive ? (selected ? live?.risk?.[selected] : undefined)
    : risk?.field_id === selected && risk.date === date && risk.year === year ? risk : undefined;
  const selectedProps = shown?.features.find((f) => f.properties.field_id === selected)?.properties;
  const conditionReadout = isLive && liveReadout?.id === selected && liveReadout.lang === lang ? liveReadout.text : '';
  const replayFieldSelected = !isLive && Boolean(selectedProps);
  const readout = selectedProps ? [
    `${s.field} ${selectedProps.field_id}, ${selectedProps.district}.`,
    selectedRisk ? speechText(selectedRisk, lang) : `${s.missingRiskNote} ${s.inspect}`,
    conditionReadout,
  ].join(' ') : null;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    fetchDates(year)
      .then((d) => {
        setDates(d);
        setDateIdx(0);
      })
      .catch(() => setError(true));
  }, [year]);

  useEffect(() => {
    let active = true;
    if (date)
      fetchFields(year, date)
        .then((value) => { if (active) setFields(value); })
        .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [year, date]);

  useEffect(() => {
    let active = true;
    setRisk(null);
    if (selected && date && !isLive) fetchRisk(selected, year, date)
      .then((value) => { if (active) setRisk(value); })
      .catch(() => { if (active) setRisk(null); });
    return () => { active = false; };
  }, [selected, year, date, isLive]);

  useEffect(() => {
    if (isLive && board === undefined) loadScoreboard().then(setBoard);
  }, [isLive, board]);

  useEffect(() => {
    if (isLive && !live)
      loadLive()
        .then(setLive)
        .catch(() => setLiveError(true));
  }, [isLive, live]);

  useEffect(() => {
    setUrlField(isLive ? selected : null);
  }, [selected, isLive]);

  useEffect(() => { setPlaying(false); }, [selected, year, isLive]);

  useEffect(() => {
    if (!playing) return;
    if (!replayFieldSelected || dates.length === 0) {
      setPlaying(false);
      return;
    }
    const t = setInterval(() => {
      setDateIdx((i) => {
        if (i + 1 >= dates.length) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1200);
    return () => clearInterval(t);
  }, [playing, dates.length, selected, isLive, replayFieldSelected]);

  const options = useMemo(
    () =>
      [...(shown?.features ?? [])].sort(
        (a, b) =>
          (isLive ? RANK[b.properties.level ?? "green"] -
            RANK[a.properties.level ?? "green"] : 0) ||
          a.properties.field_id.localeCompare(b.properties.field_id),
      ),
    [shown, isLive],
  );

  return (
    <div className={`app${selected ? " has-field" : ""}`}>
      <a className="skip-link" href="#field-panel">{lang === 'de' ? 'Direkt zu den Feldern' : 'Skip to field controls'}</a>
      {intro && <IntroDialog lang={lang} onClose={() => {
        try { browserStore()?.setItem("cropews-intro-seen", "1"); } catch { /* Help can close without storage. */ }
        setIntro(false);
      }} />}

      <header className="bar">
        <div>
          <h1>{s.title}</h1>
          <p className="subtitle">{s.subtitle}</p>
        </div>
        <div className="toggles">
          <div role="group" aria-label={s.season}>
            <button
              type="button"
              className="chip"
              aria-pressed={isLive}
              onClick={() => {
                setIsLive(true);
                setPlaying(false);
                setSelected(null);
              }}
            >
              {l.live}
            </button>
            {YEARS.map((y) => (
              <button
                key={y}
                type="button"
                className="chip"
                aria-pressed={!isLive && y === year}
                onClick={() => {
                  setIsLive(false);
                  setYear(y);
                  setSelected(null);
                }}
              >
                {y}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="chip"
            aria-label={s.introOpen}
            title={s.introOpen}
            onClick={() => setIntro(true)}
          >
            ?
          </button>
          <div role="group" aria-label={s.language}>
            {(["de", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                className="chip"
                aria-pressed={l === lang}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      {isLive && overview && (
        <div className="overview" aria-label={l.overviewLabel}>
          <span className="overview-counts" role="status">
            {l.overview(overview.red, overview.amber, overview.green)}
          </span>
          <button
            type="button"
            onClick={() => {
              const w = worstFieldId(live?.risk);
              if (w) setSelected(w);
            }}
          >
            {l.overviewWorst}
          </button>
          <span className="hint">{l.overviewNone}</span>
          {digest && <p className="hint digest">{digest}</p>}
          {live?.scouting && live.scouting.queue.length > 0 && (
            <details className="queue">
              <summary>
                {l.queueTitle(
                  live.scouting.queue.length,
                  live.scouting.horizon_days,
                )}
              </summary>
              <ol>
                {live.scouting.queue.map((q) => (
                  <li key={q.field_id}>
                    <button
                      type="button"
                      onClick={() => setSelected(q.field_id)}
                    >
                      {q.field_id} · {q.district} ·{" "}
                      {Math.round(q.risk * 100)}%
                      {q.quality_status === "limited" ? " ⚠" : ""}
                      {q.checked_recently ? ` · ${l.queueChecked}` : ""}
                    </button>
                  </li>
                ))}
              </ol>
              {live.scouting.unavailable.length > 0 && (
                <p className="hint">
                  {l.queueUnavailable(live.scouting.unavailable.length)}
                </p>
              )}
            </details>
          )}
        </div>
      )}

      <main className={`main${selected ? " has-selection" : ""}`}>
        <div className="mapwrap">
          <MapView
            fields={shown}
            selected={selected}
            onSelect={setSelected}
            draft={isLive ? draft : null}
            onMapClick={
              isLive && draft ? (p) => setDraft([...draft, p]) : undefined
            }
          />
        </div>
        <aside id="field-panel" className="panel" tabIndex={-1} aria-label={lang === "de" ? "Feldbedienung" : "Field controls"}>
          {error && <p role="alert">Data not reachable.</p>}
          <div className="panel-tools">
            <label className="field-label" htmlFor="field-select">
              {s.field}
            </label>
            <div className="field-selector-row">
            <select
              id="field-select"
              className="big-select"
              value={selected ?? ""}
              onChange={(e) => setSelected(e.target.value || null)}
            >
              <option value="">{s.chooseField}</option>
              {options.map((f) => (
                <option key={f.properties.field_id} value={f.properties.field_id}>
                  {`${s.field} ${f.properties.field_id} · ${f.properties.district} · ${f.properties.area_ha.toFixed(1)} ha${
                    f.properties.level ? ` · ${s.level[f.properties.level]}` : ""
                  }`}
                </option>
              ))}
            </select>
            <ReadFieldButton text={readout} lang={lang} identity={`${isLive ? "live" : year}|${selected}|${date}`} />
            </div>
            {isLive &&
              options.length > 1 &&
              (() => {
                const idx = options.findIndex(
                  (f) => f.properties.field_id === selected,
                );
                return (
                  <div className="field-nav">
                    <button
                      type="button"
                      disabled={idx <= 0}
                      onClick={() =>
                        setSelected(options[idx - 1].properties.field_id)
                      }
                    >
                      {l.prevField}
                    </button>
                    <button
                      type="button"
                      disabled={idx === options.length - 1}
                      onClick={() =>
                        setSelected(
                          options[Math.min(idx + 1, options.length - 1)]
                            .properties.field_id,
                        )
                      }
                    >
                      {l.nextField}
                    </button>
                  </div>
                );
              })()}
          </div>
          {isLive && liveError && <p role="alert">{l.noLive}</p>}
          {isLive && (
            <CheckPanel
              lang={lang}
              live={live}
              draft={draft}
              setDraft={setDraft}
            />
          )}
          {isLive ? (
            liveField && live?.conditions[liveField.properties.field_id] ? (
              <>
                {live.risk?.[liveField.properties.field_id] && (
                  <RiskCard hideSpeech
                    risk={live.risk[liveField.properties.field_id]}
                    lang={lang}
                  />
                )}
                <LiveCard hideSpeech reportWarning={selectedRisk ? speechText(selectedRisk, lang) : undefined} reportIssuedAt={selectedRisk?.date} onSummary={receiveSummary} key={`${selected}-${localRevision}`}
                  cond={live.conditions[liveField.properties.field_id]}
                  crop={liveField.properties.declared_crop}
                  district={liveField.properties.district}
                  lang={lang}
                  wheatP={liveField.properties.wheat_p}
                  forecast={live.forecast?.[liveField.properties.district]}
                  seasonRain={
                    live.season_rain?.[liveField.properties.district]
                  }
                  asOf={live.as_of}
                  board={board}
                  spring={Boolean(live.risk?.[liveField.properties.field_id])}
                  alertUrl={
                    NTFY_URL && live.risk?.[liveField.properties.field_id]
                      ? `${NTFY_URL}/cropews-nrw-${liveField.properties.field_id.toLowerCase()}`
                      : undefined
                  }
                  notice={[offline, stale].filter(Boolean).join(" ") || null}
                  winter={live.winter?.[liveField.properties.field_id]}
                  series={live.season?.fields[liveField.properties.field_id]}
                  peers={live.season?.peers[liveField.properties.district]}
                  peerKind={live.season?.peer_kind}
                  peerSupport={live.season?.peer_support?.[liveField.properties.district]}
                  ring={outerRing(liveField.geometry)}
                  pheno={live.phenology?.[liveField.properties.district]}
                  evidence={live.evidence?.[liveField.properties.field_id]}
                  subfield={live.subfield?.[liveField.properties.field_id]}
                  soil={live.soil?.[liveField.properties.field_id]}
                  fieldId={liveField.properties.field_id}
                  light={worstLevel(
                    live.risk?.[liveField.properties.field_id],
                  )}
                />
              </>
            ) : (
              <p className="hint">
                {selected
                  ? live && !liveField
                    ? l.unknownField
                    : s.noData
                  : s.pickHint}
              </p>
            )
          ) : risk ? (
            <RiskCard hideSpeech risk={risk} lang={lang} />
          ) : (
            <p className="hint">{selected ? s.noData : s.pickHint}</p>
          )}
          {isLive && <MyFields key={localRevision} live={live} selected={selected} onSelect={setSelected} lang={lang} />}
          {isLive && <BackupTools lang={lang} onRestored={() => setLocalRevision((n) => n + 1)} />}
          <OfflineVisits key={`packs-${localRevision}`} live={isLive ? live : null} lang={lang} />
          {import.meta.env.VITE_LOCAL_WORKSPACE === "1" && <WorkspaceSync lang={lang} onRestored={() => setLocalRevision((n) => n + 1)} />}
        </aside>
      </main>

      {offline && (
        <p className="hint" role="status" data-testid="offline">
          <span aria-hidden="true">📵</span> {offline}
        </p>
      )}

      {isLive ? (
        <footer className="bar timeline">
          <p>
            {l.asOf}:{" "}
            <strong data-testid="live-date">
              {live ? formatDate(live.as_of, lang) : "–"}
            </strong>
          </p>
          {stale && (
            <p className="hint" role="status" data-testid="live-stale">
              <span aria-hidden="true">⚠</span> {stale}
            </p>
          )}
          {live?.health &&
            (() => {
              const h = healthLine(live.health, lang);
              return h ? (
                <p className="hint" data-testid="live-health">
                  <span aria-hidden="true">{h.icon}</span> {h.text}
                </p>
              ) : null;
            })()}
        </footer>
      ) : (
        <footer className="bar timeline">
          <button
            type="button"
            className="big-button"
            aria-describedby={!replayFieldSelected ? "replay-field-hint" : undefined}
            onClick={() => {
              if (!replayFieldSelected || dates.length === 0) return;
              if (!playing && dateIdx + 1 >= dates.length) setDateIdx(0);
              setPlaying(!playing);
            }}
            disabled={!replayFieldSelected || dates.length === 0}
          >
            <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>{" "}
            {playing ? s.pause : s.play}
          </button>
          {!replayFieldSelected && <p id="replay-field-hint" className="hint" role="status">{s.chooseToPlay}</p>}
          <div className="date-nav" role="group" aria-label={lang === 'de' ? 'Datum wechseln' : 'Change date'}>
            <button type="button" disabled={dateIdx <= 0 || !dates.length} onClick={() => { setPlaying(false); setDateIdx((i) => Math.max(0, i - 1)); }}>
              {lang === 'de' ? 'Vorheriges Datum' : 'Previous date'}
            </button>
            <button type="button" disabled={dateIdx >= dates.length - 1 || !dates.length} onClick={() => { setPlaying(false); setDateIdx((i) => Math.min(dates.length - 1, i + 1)); }}>
              {lang === 'de' ? 'Nächstes Datum' : 'Next date'}
            </button>
          </div>
          <label className="slider">
            <span>
              {s.day}:{" "}
              <strong data-testid="current-date">
                {date ? formatDate(date, lang) : "–"}
              </strong>
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(dates.length - 1, 0)}
              value={dateIdx}
              onChange={(e) => {
                setPlaying(false);
                setDateIdx(Number(e.target.value));
              }}
              aria-valuetext={date ? formatDate(date, lang) : undefined}
            />
          </label>
        </footer>
      )}
    </div>
  );
}
