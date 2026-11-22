import { describe, expect, it } from 'vitest'
import { staggerDelay } from '../src/lib/stagger'

describe('列表错峰延迟', () => {
  it('保留前几项的 100ms 错峰', () => {
    expect(staggerDelay(0)).toBe('calc(var(--content-delay) + 0ms)')
    expect(staggerDelay(3)).toBe('calc(var(--content-delay) + 300ms)')
  })

  it('长列表和归档分组都不会超过 500ms', () => {
    expect(staggerDelay(20)).toBe('calc(var(--content-delay) + 500ms)')
    expect(staggerDelay(4, 3)).toBe('calc(var(--content-delay) + 500ms)')
  })
})
