import type { LocalStore } from './localStore';
export const GROUPS_KEY = 'cropews.groups.v1';
export interface FieldGroup { id: string; name: string; field_ids: string[] }
export function validGroups(value: unknown): value is FieldGroup[] {
  return Array.isArray(value) && value.length <= 50 && value.every((g, i) => g && typeof g === 'object' && typeof g.id === 'string' && g.id.length > 0 && g.id.length <= 200 && typeof g.name === 'string' && g.name.trim().length > 0 && g.name.length <= 80 && Array.isArray(g.field_ids) && g.field_ids.length <= 2000 && g.field_ids.every((id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 200) && new Set(g.field_ids).size === g.field_ids.length && value.findIndex((other) => other.id === g.id || other.name.toLowerCase() === g.name.toLowerCase()) === i);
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
