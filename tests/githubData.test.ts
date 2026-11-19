import { describe, expect, it } from 'vitest'

const validHtml = `
  <td data-date="2026-11-01" id="day-a" data-level="1"></td>
  <tool-tip for="day-a">3 contributions on November 1st.</tool-tip>
`

describe('GitHub build data safeguards', () => {
  it('rejects a CI build when contribution data is unavailable', async () => {
    const { resolveContributions } = await import('../build/githubContributions')

    expect(() => resolveContributions(null, true)).toThrow('贡献数据不可用')
    expect(() => resolveContributions('<html>rate limited</html>', true)).toThrow('贡献数据不可用')
  })

  it('keeps the local offline fallback and resolves valid contribution HTML', async () => {
    const { resolveContributions } = await import('../build/githubContributions')

    expect(resolveContributions(null, false)).toBeNull()
    expect(resolveContributions(validHtml, true)).toEqual({
      total: 3,
      days: [{ date: '2026-11-01', count: 3, level: 1 }],
    })
  })

  it('adds a bearer token to build-time GitHub requests when provided', async () => {
    const { githubRequestHeaders } = await import('../build/githubFetch').catch(() => ({}))

    expect(githubRequestHeaders('ci-token')).toMatchObject({
      Authorization: 'Bearer ci-token',
      'User-Agent': 'easy-web-build',
    })
    expect(githubRequestHeaders()).not.toHaveProperty('Authorization')
  })
})
