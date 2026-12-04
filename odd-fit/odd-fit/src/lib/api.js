// Calls to the site's own server functions (/api). Returns the JSON body or throws a readable error.
export async function post(path, body) {
  let res;
  try {
    res = await fetch('/api/' + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  } catch {
    throw new Error('We couldn’t reach the server. Check your connection.');
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
  return j;
}
