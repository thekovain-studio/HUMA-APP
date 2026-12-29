import * as Application from 'expo-application';
import Storage from 'expo-sqlite/kv-store';

const KEY = 'body.seenInstall';

/** The install time survives updates but not a reinstall, so this story plays once per install. */
async function currentInstall() {
  return String((await Application.getInstallationTimeAsync()).getTime());
}

export async function shouldShowBody() {
  return (await Storage.getItem(KEY)) !== (await currentInstall());
}

export async function markBodySeen() {
  await Storage.setItem(KEY, await currentInstall());
}
