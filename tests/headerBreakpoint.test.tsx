// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Header from '@/components/layout/Header'

const DESKTOP_QUERY = '(min-width: 768px)'
let desktop = false
let desktopListeners: Set<(event: MediaQueryListEvent) => void>

function emitDesktop(matches: boolean) {
  desktop = matches
  const event = { matches, media: DESKTOP_QUERY } as MediaQueryListEvent
  act(() => desktopListeners.forEach((listener) => listener(event)))
}

beforeEach(() => {
  desktop = false
  desktopListeners = new Set()
  vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
    matches: query === DESKTOP_QUERY ? desktop : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (query === DESKTOP_QUERY && type === 'change') desktopListeners.add(listener)
    }),
    removeEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (query === DESKTOP_QUERY && type === 'change') desktopListeners.delete(listener)
    }),
    dispatchEvent: vi.fn(),
  })))
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
})

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function renderHeader() {
  return render(<MemoryRouter><Header /></MemoryRouter>)
}

describe('移动菜单断点清理', () => {
  it('移动端打开后进入桌面会立即关闭并释放滚动，回到移动端可重新打开', () => {
    renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: '站点导航' })).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')

    emitDesktop(true)
    expect(screen.queryByRole('dialog', { name: '站点导航' })).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).not.toBe(trigger)
    expect(document.querySelector('header')?.className).toContain('opacity-100')

    emitDesktop(false)
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: '站点导航' })).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('跨断点后重新打开，Esc 关闭会在页头过渡结束后归还焦点', () => {
    vi.useFakeTimers()
    renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    fireEvent.click(trigger)
    emitDesktop(true)
    emitDesktop(false)
    fireEvent.click(trigger)

    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => vi.advanceTimersByTime(300))
    expect(screen.queryByRole('dialog', { name: '站点导航' })).toBeNull()
    expect(document.activeElement).not.toBe(trigger)
    act(() => vi.advanceTimersByTime(300))
    expect(document.activeElement).toBe(trigger)
  })
})
