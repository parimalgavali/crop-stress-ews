import { formatDate, STRINGS, type Lang } from "../i18n";

interface Props {
  lang: Lang;
  dates: string[];
  dateIdx: number;
  playing: boolean;
  replayFieldSelected: boolean;
  onToggle: () => void;
  onDateChange: (index: number) => void;
}

/** Accessible replay controls; the parent owns playback and selected-field state. */
export function SeasonTimeline({ lang, dates, dateIdx, playing, replayFieldSelected, onToggle, onDateChange }: Props) {
  const s = STRINGS[lang];
  const date = dates[dateIdx];
  return (
    <footer className="bar timeline">
      <button
        type="button"
        className="big-button"
        aria-describedby={!replayFieldSelected ? "replay-field-hint" : undefined}
        onClick={() => {
          if (!replayFieldSelected || dates.length === 0) return;
          onToggle();
        }}
        disabled={!replayFieldSelected || dates.length === 0}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>{" "}
        {playing ? s.pause : s.play}
      </button>
      {!replayFieldSelected && <p id="replay-field-hint" className="hint" role="status">{s.chooseToPlay}</p>}
      <div className="date-nav" role="group" aria-label={lang === 'de' ? 'Datum wechseln' : 'Change date'}>
        <button type="button" disabled={dateIdx <= 0 || !dates.length} onClick={() => { onDateChange(Math.max(0, dateIdx - 1)); }}>
          {lang === 'de' ? 'Vorheriges Datum' : 'Previous date'}
        </button>
        <button type="button" disabled={dateIdx >= dates.length - 1 || !dates.length} onClick={() => { onDateChange(Math.min(dates.length - 1, dateIdx + 1)); }}>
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
            onDateChange(Number(e.target.value));
          }}
          aria-valuetext={date ? formatDate(date, lang) : undefined}
        />
      </label>
    </footer>
  );
}
