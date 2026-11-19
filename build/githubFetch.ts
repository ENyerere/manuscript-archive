export function githubRequestHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'easy-web-build',
    Accept: 'application/vnd.github+json',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}
