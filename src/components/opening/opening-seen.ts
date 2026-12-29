import * as Application from 'expo-application';
import Constants from 'expo-constants';
import Storage from 'expo-sqlite/kv-store';

const KEY = 'opening.seenInstall';

/**
 * Identifies this copy of the app. The version part changes on every update. The install time
 * changes on a reinstall, which matters because Android can restore old app data afterwards.
 */
async function currentInstall() {
  const installedAt = await Application.getInstallationTimeAsync();
  const version = Constants.expoConfig?.version;
  return `${version}+${Application.nativeBuildVersion}@${installedAt.getTime()}`;
}

export async function shouldShowOpening() {
  return (await Storage.getItem(KEY)) !== (await currentInstall());
}

export async function markOpeningSeen() {
  await Storage.setItem(KEY, await currentInstall());
}
