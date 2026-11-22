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
})
