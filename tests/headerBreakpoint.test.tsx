// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Header from '@/components/layout/Header'

const DESKTOP_QUERY = '(min-width: 768px)'
let desktop = false
let desktopListeners: Set<(event: MediaQueryListEvent) => void>
let keydownListeners: Set<EventListenerOrEventListenerObject>

function emitDesktop(matches: boolean) {
  desktop = matches
  const event = { matches, media: DESKTOP_QUERY } as MediaQueryListEvent
  act(() => desktopListeners.forEach((listener) => listener(event)))
}

beforeEach(() => {
  vi.useFakeTimers()
  desktop = false
  desktopListeners = new Set()
  keydownListeners = new Set()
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

  const addEventListener = window.addEventListener.bind(window)
  const removeEventListener = window.removeEventListener.bind(window)
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'keydown') keydownListeners.add(listener)
    addEventListener(type, listener, options)
  })
  vi.spyOn(window, 'removeEventListener').mockImplementation((type, listener, options) => {
    if (type === 'keydown') keydownListeners.delete(listener)
    removeEventListener(type, listener, options)
  })
})

afterEach(() => {
  cleanup()
  act(() => vi.runAllTimers())
  document.body.style.overflow = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function renderHeader(strictMode = false) {
  const page = <MemoryRouter><Header /></MemoryRouter>
  return render(strictMode ? <StrictMode>{page}</StrictMode> : page)
}

function expectNoDelayedFocus(focus: ReturnType<typeof vi.spyOn>, baseline: number) {
  // 排除 React 自身的基线任务；页头卸载不得在此基础上新增计时器。
  expect(vi.getTimerCount()).toBe(baseline)
  act(() => vi.runOnlyPendingTimers())
  expect(focus).not.toHaveBeenCalled()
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

  it('菜单打开时卸载，不新增计时器、滚动锁、监听器或延迟焦点', () => {
    const { unmount } = renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()
    expect(keydownListeners.size).toBe(1)
    expect(desktopListeners.size).toBe(1)

    unmount()
    expectNoDelayedFocus(focus, baseline)
    expect(document.body.style.overflow).toBe('')
    expect(keydownListeners.size).toBe(0)
    expect(desktopListeners.size).toBe(0)
  })

  it('关闭动画进行中卸载，不重新安排焦点恢复', () => {
    const { unmount } = renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('dialog', { name: '站点导航' })).toBeTruthy()
    expect(vi.getTimerCount()).toBe(baseline + 1)

    unmount()
    expectNoDelayedFocus(focus, baseline)
    expect(document.body.style.overflow).toBe('')
    expect(keydownListeners.size).toBe(0)
    expect(desktopListeners.size).toBe(0)
  })

  it('等待焦点恢复期间卸载，会取消待处理任务', () => {
    const { unmount } = renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => vi.advanceTimersByTime(300))
    expect(screen.queryByRole('dialog', { name: '站点导航' })).toBeNull()
    expect(vi.getTimerCount()).toBe(baseline + 1)

    unmount()
    expectNoDelayedFocus(focus, baseline)
    expect(document.body.style.overflow).toBe('')
    expect(keydownListeners.size).toBe(0)
    expect(desktopListeners.size).toBe(0)
  })

  it('等待焦点恢复期间重新打开，会取消旧任务', () => {
    const { unmount } = renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => vi.advanceTimersByTime(300))
    expect(vi.getTimerCount()).toBe(baseline + 1)

    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: '站点导航' })).toBeTruthy()
    act(() => vi.runOnlyPendingTimers())
    expect(vi.getTimerCount()).toBe(baseline)
    act(() => vi.advanceTimersByTime(300))
    expect(focus).not.toHaveBeenCalled()

    unmount()
    expectNoDelayedFocus(focus, baseline)
  })

  it('等待焦点恢复期间进入桌面，不聚焦隐藏按钮', () => {
    const { unmount } = renderHeader()
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => vi.advanceTimersByTime(300))
    expect(vi.getTimerCount()).toBe(baseline + 1)

    emitDesktop(true)
    expectNoDelayedFocus(focus, baseline)
    expect(document.querySelector('header')?.className).toContain('opacity-100')
    unmount()
    expect(desktopListeners.size).toBe(0)
  })

  it('StrictMode 的挂载清理与打开后卸载都不产生竞态任务', () => {
    const { unmount } = renderHeader(true)
    expect(vi.getTimerCount()).toBe(0)
    const trigger = screen.getByRole('button', { name: '打开菜单' })
    const focus = vi.spyOn(trigger, 'focus')
    fireEvent.click(trigger)
    act(() => vi.runOnlyPendingTimers())
    const baseline = vi.getTimerCount()

    unmount()
    expectNoDelayedFocus(focus, baseline)
    expect(document.body.style.overflow).toBe('')
    expect(keydownListeners.size).toBe(0)
    expect(desktopListeners.size).toBe(0)
  })
})
