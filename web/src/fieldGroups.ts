import type { LocalStore } from './localStore';
export const GROUPS_KEY = 'cropews.groups.v1';
export interface FieldGroup { id: string; name: string; field_ids: string[] }
const MAX_GROUPS = 50;
const MAX_FIELDS_PER_GROUP = 2000;
const MAX_ID_LENGTH = 200;
const MAX_NAME_LENGTH = 80;

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID_LENGTH;
}

function validGroup(value: unknown): value is FieldGroup {
  if (!value || typeof value !== 'object') return false;
  const group = value as Record<string, unknown>;
  return validId(group.id) &&
    typeof group.name === 'string' && group.name.trim().length > 0 &&
    group.name.length <= MAX_NAME_LENGTH && Array.isArray(group.field_ids) &&
    group.field_ids.length <= MAX_FIELDS_PER_GROUP && group.field_ids.every(validId) &&
    new Set(group.field_ids).size === group.field_ids.length;
}

export function validGroups(value: unknown): value is FieldGroup[] {
  if (!Array.isArray(value) || value.length > MAX_GROUPS) return false;
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const group of value) {
    if (!validGroup(group)) return false;
    const name = group.name.toLowerCase();
    if (ids.has(group.id) || names.has(name)) return false;
    ids.add(group.id);
    names.add(name);
  }
  return true;
}
export function readGroups(store: LocalStore | null): FieldGroup[] {
  if (!store) throw Error('Storage unavailable');
  const value: unknown = JSON.parse(store.getItem(GROUPS_KEY) ?? '[]');
  if (!validGroups(value)) throw Error('Unreadable groups');
  return value;
}
export function writeGroups(store: LocalStore | null, groups: FieldGroup[]) {
  if (!store || !validGroups(groups)) throw Error('Invalid groups');
  store.setItem(GROUPS_KEY, JSON.stringify(groups));
}
export const GROUP_TEXT = {
  en: { title: 'Field groups', filter: 'Filter My fields by group', all: 'All saved fields', name: 'New group name', create: 'Create group', rename: 'Rename group', remove: 'Remove group', members: 'Fields in this group', privacy: 'Groups organise this device only. They do not share fields or grant anyone access. Groups are included in backup.', saved: 'Group saved on this device.', removed: 'Group removed. Fields and visit records are kept.', error: 'Could not save groups. Check for duplicate or empty names, storage limits, or changed data. Nothing was overwritten.', unreadable: 'Groups could not be read. Existing group data was kept.' },
  de: { title: 'Feldgruppen', filter: 'Meine Felder nach Gruppe filtern', all: 'Alle gespeicherten Felder', name: 'Name der neuen Gruppe', create: 'Gruppe erstellen', rename: 'Gruppe umbenennen', remove: 'Gruppe entfernen', members: 'Felder in dieser Gruppe', privacy: 'Gruppen ordnen nur dieses Gerät. Sie teilen keine Felder und gewähren niemandem Zugriff. Gruppen sind in der Sicherung enthalten.', saved: 'Gruppe auf diesem Gerät gespeichert.', removed: 'Gruppe entfernt. Felder und Besuchseinträge bleiben erhalten.', error: 'Gruppen konnten nicht gespeichert werden. Prüfen Sie leere/doppelte Namen, Speichergrenzen oder geänderte Daten. Nichts wurde überschrieben.', unreadable: 'Gruppen konnten nicht gelesen werden. Bisherige Gruppendaten bleiben erhalten.' },
};
