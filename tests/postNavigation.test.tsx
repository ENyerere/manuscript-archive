// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider, useSearchParams } from 'react-router-dom'
import PostPage from '@/routes/PostPage'
import PostLink from '@/components/post/PostLink'
import type { Post } from '@/store/postStore'

const post: Post = {
  id: 'a', slug: 'a', title: '文章标题', excerpt: '摘要', tags: ['前端'],
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  published: true, wordCount: 100,
  revision: { hash: '', count: 0, historyUrl: '' },
}

vi.mock('@/store/postStore', () => ({
  usePostStore: (selector: (state: { posts: Post[] }) => unknown) => selector({ posts: [post] }),
  getPostBySlug: (posts: Post[], slug: string) => posts.find((item) => item.slug === slug),
  getPosts: (posts: Post[]) => posts,
  getSeriesPosts: () => [],
  getSeriesInfo: () => null,
}))

vi.mock('@/content/posts', () => ({ prefetchPost: vi.fn() }))
vi.mock('@/components/post/PostContent', () => ({
  default: ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: html }} />,
}))
vi.mock('@/components/ui/BlurFade', () => ({ default: ({ children }: { children: React.ReactNode }) => children }))

function SourcePage() {
  const [params] = useSearchParams()
  return <PostLink slug="a" query={params.get('q') ?? undefined}>打开文章</PostLink>
}

function makeRouter(entry: string) {
  return createMemoryRouter([
    { path: '/', element: <SourcePage /> },
    { path: '/archives', element: <SourcePage /> },
    { path: '/series/:name', element: <SourcePage /> },
    {
      path: '/posts/:slug',
      element: <PostPage />,
      hydrateFallbackElement: <div />,
      loader: () => ({ html: '<p>正文</p>', headings: [] }),
    },
  ], { initialEntries: [entry] })
}

beforeEach(() => {
  // Node 24 的 undici Request 与 jsdom AbortSignal 品牌不同；路由测试只消费 GET URL/ signal。
  class ClientRequest {
    url: string
    signal: AbortSignal
    method = 'GET'
    constructor(input: string | URL, init: { signal: AbortSignal }) {
      this.url = String(input)
      this.signal = init.signal
    }
  }
  vi.stubGlobal('Request', ClientRequest)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('文章来源返回', () => {
  it.each([
    ['/?q=DRAM&tag=前端', '/', '?q=DRAM&tag=前端'],
    ['/archives', '/archives', ''],
    ['/series/博客改造日志', '/series/博客改造日志', ''],
  ])('从 %s 进入后恢复来源', async (entry, pathname, search) => {
    const router = makeRouter(entry)
    render(<RouterProvider router={router} />)
    fireEvent.click(screen.getByRole('link', { name: '打开文章' }))
    await screen.findByRole('heading', { name: '文章标题' })

    fireEvent.click(screen.getByRole('link', { name: '返回' }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(pathname)
      expect(router.state.location.search).toBe(search)
    })
  })

  it('直接打开文章时安全返回首页', async () => {
    const router = makeRouter('/posts/a')
    render(<RouterProvider router={router} />)
    await screen.findByRole('heading', { name: '文章标题' })
    const back = screen.getByRole('link', { name: '返回' })
    expect(back.getAttribute('href')).toBe('/')

    fireEvent.click(back)
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
