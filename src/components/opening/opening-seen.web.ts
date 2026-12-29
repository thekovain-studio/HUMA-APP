import Constants from 'expo-constants';

const KEY = 'opening.seenInstall';
const version = Constants.expoConfig?.version ?? '';

export async function shouldShowOpening() {
  return localStorage.getItem(KEY) !== version;
}

export async function markOpeningSeen() {
  localStorage.setItem(KEY, version);
}
