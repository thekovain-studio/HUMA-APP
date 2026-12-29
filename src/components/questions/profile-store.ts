import Storage from 'expo-sqlite/kv-store';

import type { Profile } from './profile';

const KEY = 'profile';

export async function loadProfile(): Promise<Profile | null> {
  const saved = await Storage.getItem(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function saveProfile(profile: Profile) {
  await Storage.setItem(KEY, JSON.stringify(profile));
}
