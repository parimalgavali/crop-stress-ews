import { validPhoto, type Attachments } from "./visitAttachments";
/** Structured scouting observation records (spec 8.3), kept only in this browser —
 * same privacy model as fieldChecks (ADR 0032): nothing is sent anywhere.
 * A record captures what a person saw on a visit; it is never auto-derived from
 * thumbs up/down and never shown to retrospective annotators with future outcomes.
 */
export const OBS_SCHEMA_VERSION = 1;
export const OBS_STORAGE_KEY = "cropews.observations.v1";

export const SYMPTOMS = [
  "none_seen",
  "patchy_growth",
  "yellowing",
  "wilting",
  "standing_water",
  "bare_soil",
  "lodging",
  "other",
] as const;
export type Symptom = (typeof SYMPTOMS)[number];

export const SEVERITIES = ["mild", "moderate", "severe"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const CAUSES = [
  "unknown",
  "water",
  "frost",
  "heat",
  "pest_disease",
  "nutrition",
  "mechanical",
  "not_stress",
] as const;
export type Cause = (typeof CAUSES)[number];

export const OBSERVER_TYPES = ["farmer", "agronomist", "developer", "other"] as const;
export type ObserverType = (typeof OBSERVER_TYPES)[number];

export interface Observation extends Attachments {
  schema_version: typeof OBS_SCHEMA_VERSION;
  field_id: string;
  /** ISO timestamp the visit happened (user-supplied), not the save time. */
  observed_at: string;
  observer_type: ObserverType;
  symptom: Symptom;
  severity: Severity | null;
  suspected_cause: Cause;
  note?: string;
  photo_ref?: string;
  review_status: "unreviewed" | "reviewed";
}

export const MAX_NOTE_LENGTH = 10000;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max = MAX_NOTE_LENGTH): v is string => typeof v === 'string' && v.length <= max;
const optionalText = (v: unknown) => v === undefined || text(v);
function timestamp(v: unknown): v is string {
  if (!text(v, 50) || !/^\d{4}-\d{2}-\d{2}($|T)/.test(v) || !Number.isFinite(Date.parse(v))) return false;
  const day = v.slice(0, 10);
  return Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
/** One record contract for local writes and backup restoration. */
export function validObservation(v: unknown): v is Observation {
  if (!object(v)) return false;
  const location = v.location;
  return v.schema_version === OBS_SCHEMA_VERSION && text(v.field_id, 200) && v.field_id.length > 0 &&
    timestamp(v.observed_at) && (OBSERVER_TYPES as readonly unknown[]).includes(v.observer_type) &&
    (SYMPTOMS as readonly unknown[]).includes(v.symptom) && [null, ...SEVERITIES].includes(v.severity as Severity | null) &&
    (CAUSES as readonly unknown[]).includes(v.suspected_cause) && ['unreviewed', 'reviewed'].includes(String(v.review_status)) &&
    optionalText(v.note) && optionalText(v.photo_ref) && (v.photo_data === undefined || validPhoto(v.photo_data)) &&
    (location === undefined || (object(location) && typeof location.latitude === 'number' && Number.isFinite(location.latitude) && Math.abs(location.latitude) <= 90 &&
      typeof location.longitude === 'number' && Number.isFinite(location.longitude) && Math.abs(location.longitude) <= 180 &&
      typeof location.accuracy_m === 'number' && Number.isFinite(location.accuracy_m) && location.accuracy_m >= 0 && timestamp(location.recorded_at)));
}

type Store = Pick<Storage, "getItem" | "setItem">;

export function loadObservations(store: Store): Observation[] {
  try {
    const v = JSON.parse(store.getItem(OBS_STORAGE_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function addObservation(store: Store, obs: Observation): Observation[] {
  if (!validObservation(obs)) throw Error("Invalid visit record");
  const current: unknown = JSON.parse(store.getItem(OBS_STORAGE_KEY) ?? "[]");
  if (!Array.isArray(current) || !current.every(validObservation)) throw Error("Unreadable visits");
  const all = [...current, obs];
  const text = JSON.stringify(all);
  if (new TextEncoder().encode(text).length > 3 * 1024 * 1024) throw Error("Visit storage limit");
  store.setItem(OBS_STORAGE_KEY, text);
  return all;
}

/** Versioned export envelope; the schema_version lets future readers migrate. */
export function exportEnvelope(records: Observation[]) {
  return {
    schema_version: OBS_SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    records,
  };
}
