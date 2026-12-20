// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import HomePage from '@/routes/HomePage'
import type { Post } from '@/store/postStore'

const posts: Post[] = [
  {
    id: 'front', slug: 'front', title: '前端笔记', excerpt: '界面记录', tags: ['前端'],
    createdAt: '2026-01-02T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
    published: true, wordCount: 100,
    revision: { hash: '', count: 0, historyUrl: '' },
  },
  {
    id: 'dram', slug: 'dram', title: '存储器笔记', excerpt: '计组记录', tags: ['计组'],
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    published: true, wordCount: 100,
    revision: { hash: '', count: 0, historyUrl: '' },
  },
]

vi.mock('@/store/postStore', () => ({
  usePostStore: (selector: (state: { posts: Post[] }) => unknown) => selector({ posts }),
  getPosts: (value: Post[]) => value,
  getAllTags: (value: Post[]) => Array.from(new Set(value.flatMap((post) => post.tags))).map((tag) => ({ tag, count: 1 })),
  getSeriesInfo: () => null,
}))

vi.mock('@/content/posts', () => ({
  loadSearchIndex: vi.fn(() => Promise.resolve({ front: '界面', dram: 'dram 主存储器' })),
  prefetchPost: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function renderHome(entry: string) {
  return render(<MemoryRouter initialEntries={[entry]}><HomePage /><LocationProbe /></MemoryRouter>)
}

afterEach(cleanup)

describe('首页组合筛选', () => {
  it('按 / 聚焦检索框，默认展示文章详情', async () => {
    renderHome('/')
    fireEvent.keyDown(window, { key: '/' })
    expect(document.activeElement).toBe(screen.getByRole('textbox'))
    expect(screen.getByRole('link', { name: '前端' }).getAttribute('href')).toBe('/tags/' + encodeURIComponent('前端'))
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('共 2 篇手稿'))
  })

  it('搜索提示禁止选择，但输入框本身保留文本选择能力', () => {
    renderHome('/')
    const input = screen.getByRole('textbox')
    const classes = input.className.split(/\s+/)

    expect(classes).toContain('placeholder:select-none')
    expect(classes).not.toContain('select-none')
  })

  it('标签与关键词零命中时，统计、衰减和空结果提示一致', async () => {
    renderHome('/?tag=前端')
    const input = screen.getByRole('textbox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'DRAM' } })

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('命中 0 / 2 篇'))
    expect(screen.getByText(/未检索到相符的手稿/)).toBeTruthy()
    expect(screen.getByText('前端笔记').closest('.transition-opacity')?.className).toContain('opacity-30')
    expect(screen.getByText('存储器笔记').closest('.transition-opacity')?.className).toContain('opacity-30')
  })

  it('标签与关键词只保留同时命中的文章计数', async () => {
    renderHome('/?tag=计组')
    const input = screen.getByRole('textbox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'DRAM' } })

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('命中 1 / 2 篇'))
    expect(screen.getByText('前端笔记').closest('.transition-opacity')?.className).toContain('opacity-30')
    expect(screen.getByText('存储器笔记').closest('.transition-opacity')?.className).not.toContain('opacity-30')
  })

  it('Esc 只清空关键词并保留当前标签', async () => {
    renderHome('/?tag=前端&q=DRAM')
    const input = screen.getByRole('textbox')
    fireEvent.keyDown(input, { key: 'Escape' })

    await waitFor(() => {
      const params = new URLSearchParams(screen.getByTestId('location').textContent)
      expect(params.get('q')).toBeNull()
      expect(params.get('tag')).toBe('前端')
    })
    expect(screen.getByRole('button', { name: '前端' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('从首页选择标签并输入后，Esc 保留最新标签和其他参数', async () => {
    renderHome('/?from=share')
    const input = screen.getByRole('textbox')
    fireEvent.click(screen.getByRole('button', { name: '前端' }))
    fireEvent.change(input, { target: { value: 'DRAM' } })
    fireEvent.keyDown(input, { key: 'Escape' })

    await waitFor(() => {
      const params = new URLSearchParams(screen.getByTestId('location').textContent)
      expect(params.get('q')).toBeNull()
      expect(params.get('tag')).toBe('前端')
      expect(params.get('from')).toBe('share')
    })
    expect((input as HTMLInputElement).value).toBe('')
    expect(document.activeElement).not.toBe(input)
  })

  it('切换标签后，Esc 不回退到首次渲染的标签', async () => {
    renderHome('/?tag=前端')
    const input = screen.getByRole('textbox')
    fireEvent.click(screen.getByRole('button', { name: '计组' }))
    fireEvent.change(input, { target: { value: 'DRAM' } })
    fireEvent.keyDown(input, { key: 'Escape' })

    await waitFor(() => {
      const params = new URLSearchParams(screen.getByTestId('location').textContent)
      expect(params.get('q')).toBeNull()
      expect(params.get('tag')).toBe('计组')
    })
    expect(screen.getByRole('button', { name: '计组' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('取消标签后，Esc 不恢复旧标签', async () => {
    renderHome('/?tag=前端')
    const input = screen.getByRole('textbox')
    fireEvent.click(screen.getByRole('button', { name: '前端' }))
    fireEvent.change(input, { target: { value: 'DRAM' } })
    fireEvent.keyDown(input, { key: 'Escape' })

    await waitFor(() => {
      const params = new URLSearchParams(screen.getByTestId('location').textContent)
      expect(params.get('q')).toBeNull()
      expect(params.get('tag')).toBeNull()
    })
    expect(screen.getByRole('button', { name: '全部' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('中文组字期间的 Esc 不清空输入或查询参数', () => {
    renderHome('/?tag=前端&q=主存')
    const input = screen.getByRole('textbox')
    input.focus()
    fireEvent.compositionStart(input)
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true })

    expect((input as HTMLInputElement).value).toBe('主存')
    expect(document.activeElement).toBe(input)
    const params = new URLSearchParams(screen.getByTestId('location').textContent)
    expect(params.get('q')).toBe('主存')
    expect(params.get('tag')).toBe('前端')
  })
})
