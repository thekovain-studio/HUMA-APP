const KEY = 'body.seenInstall';

export async function shouldShowBody() {
  return localStorage.getItem(KEY) === null;
}

export async function markBodySeen() {
  localStorage.setItem(KEY, 'yes');
}
