import { expect, it } from 'vitest';
import { GROUPS_KEY, readGroups, writeGroups } from './fieldGroups';
import { createBackup } from './backup';
import { parseBackup, restoreBackup } from './restore';
import { localDataStore, SNAPSHOT_KEY } from './localStore';
const memory = () => { const data = new Map<string,string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string,v: string) => { data.set(k,v); } }; };
it('keeps names and memberships through backup and merges same-name groups without losing members', () => {
  const store = memory(); writeGroups(store, [{ id: 'g', name: 'North', field_ids: ['a'] }]);
  const backup = parseBackup(JSON.stringify(createBackup(store)));
  const target = memory(); writeGroups(target, [{ id: 'other', name: 'North', field_ids: ['b'] }]);
  restoreBackup(target, backup, 'merge');
  expect(readGroups(localDataStore(target))).toEqual([{ id: 'other', name: 'North', field_ids: ['b','a'] }]);
  expect(() => writeGroups(store, [{ id: 'g', name: 'North', field_ids: [] }, { id: 'duplicate', name: 'north', field_ids: [] }])).toThrow();
});
it('reads old atomic snapshots and replaces old backups with no groups atomically', () => {
  const store = memory(); store.setItem(SNAPSHOT_KEY, JSON.stringify({ 'cropews.saved-fields.v1': '[]', 'cropews.checks.v1': '{}', 'cropews.observations.v1': '[]' }));
  const wrapped = localDataStore(store); expect(readGroups(wrapped)).toEqual([]);
  writeGroups(wrapped, [{ id: 'g', name: 'North', field_ids: [] }]);
  expect(readGroups(localDataStore(store))).toHaveLength(1);
  const backup = createBackup(wrapped); delete backup.groups;
  restoreBackup(store, backup, 'replace'); expect(readGroups(localDataStore(store))).toEqual([]);
  store.setItem(GROUPS_KEY, 'broken');
  expect(readGroups(localDataStore(store))).toEqual([]); // atomic snapshot wins
});
