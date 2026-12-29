import type { Profile } from './profile';

const KEY = 'profile';

export async function loadProfile(): Promise<Profile | null> {
  const saved = localStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function saveProfile(profile: Profile) {
  localStorage.setItem(KEY, JSON.stringify(profile));
}
