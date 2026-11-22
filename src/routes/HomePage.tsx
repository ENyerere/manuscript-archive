import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePostStore, getPosts, getAllTags } from '@/store/postStore'
import type { Post } from '@/store/postStore'
import { loadSearchIndex } from '@/content/posts'
import PostList from '@/components/post/PostList'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

/** 标题、摘要、标签的小写拼接;正文文本由检索索引按需补充 */
function metaText(post: Post): string {
  return [post.title, post.excerpt, ...post.tags].join('\n').toLowerCase()
}

export default function HomePage() {
  useDocumentTitle()
  const posts = usePostStore((state) => state.posts)
  const sortedPosts = useMemo(() => getPosts(posts), [posts])
  const tags = useMemo(() => getAllTags(posts), [posts])
  // 检索词与标签存在 URL(?q=&tag=):返回首页时保留,也可直接分享过滤结果
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const tagParam = searchParams.get('tag')
  // URL 里的标签已不存在时视为「全部」
  const activeTag = tagParam && tags.some((t) => t.tag === tagParam) ? tagParam : null
  const updateParams = (key: 'q' | 'tag', value: string | null) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      // 替换当前记录:不为每次按键新增历史;不触发 ScrollRestoration 回顶
      { replace: true, preventScrollReset: true },
    )
  }
  const setQuery = (value: string) => updateParams('q', value)
  const setActiveTag = (tag: string | null) => updateParams('tag', tag)
  // 检索框本地值:IME 组字期间只更新本地,不上屏提交 URL——
  // 受控值经路由往返会异步覆盖输入框,打断中文输入法组字
  const [inputValue, setInputValue] = useState(query)
  const composingRef = useRef(false)
  const commitQuery = (value: string) => {
    if (value !== query) setQuery(value)
  }
  // 外部导航(后退、分享链接)改动 ?q= 时同步回输入框;组字期间不打扰
  useEffect(() => {
    if (!composingRef.current) setInputValue(query)
  }, [query])
  const searchRef = useRef<HTMLInputElement>(null)
  // 正文检索索引:首次聚焦或输入时才下载;就绪前只检索标题/摘要/标签
  const [bodyIndex, setBodyIndex] = useState<Record<string, string> | null>(null)
  const indexRequested = useRef(false)
  const requestIndex = () => {
    if (indexRequested.current) return
    indexRequested.current = true
    // 加载失败允许下次聚焦/输入时重试(成功前标题/摘要/标签检索一直可用)
    void loadSearchIndex()
      .then(setBodyIndex)
      .catch(() => {
        indexRequested.current = false
      })
  }

  const trimmedQuery = query.trim()
  const searching = trimmedQuery.length > 0
  // 经链接带着 ?q= 进站时也要补上正文检索
  useEffect(() => {
    if (searching) requestIndex()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching])

  const haystacks = useMemo(
    () => new Map(sortedPosts.map((p) => [p.slug, `${metaText(p)}\n${bodyIndex?.[p.slug] ?? ''}`])),
    [sortedPosts, bodyIndex],
  )
  const matchedSlugs = useMemo(() => {
    if (!searching && !activeTag) return null
    const q = trimmedQuery.toLowerCase()
    return new Set(
      sortedPosts
        .filter((p) => (!activeTag || p.tags.includes(activeTag)) && (!searching || haystacks.get(p.slug)?.includes(q)))
        .map((p) => p.slug),
    )
  }, [sortedPosts, haystacks, searching, trimmedQuery, activeTag])
  const hitCount = matchedSlugs?.size ?? sortedPosts.length

  // 「/」聚焦检索条;Esc 清空并失焦
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
      if (e.key === '/' && !typing) {
        e.preventDefault()
        searchRef.current?.focus()
      }
      // 组字期间的 Esc 留给输入法取消候选,不要清空输入框
      if (e.key === 'Escape' && target === searchRef.current && !e.isComposing) {
        setInputValue('')
        setQuery('')
        searchRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 统计、空态与条目衰减共用同一组组合过滤结果
  const isDimmed = (post: Post): boolean => matchedSlugs?.has(post.slug) === false

  return (
    <div className="pb-8">
      {/* 3px 粗规则线:页头与内容区之间的全站签名分隔(索引页专用) */}
      <div className="h-[3px] bg-foreground" aria-hidden="true" />

      <div className="pt-10 md:pt-16">
        {/* 检索条:hairline 底线输入,「/」快捷聚焦 */}
        <div className="flex items-baseline gap-3 mb-8">
          <label
            htmlFor="post-search"
            className="font-mono text-xs text-muted-foreground tracking-[0.08em] shrink-0"
          >
            检索
          </label>
          <input
            id="post-search"
            ref={searchRef}
            type="text"
            value={inputValue}
            onFocus={requestIndex}
            onChange={(e) => {
              const value = e.target.value
              setInputValue(value)
              // 上屏(change 发生于组字结束后)才提交 URL;Chrome 组字末段
              // compositionend 先于最后一个 input 事件,两路都提交以保证覆盖
              if (!(e.nativeEvent as InputEvent).isComposing) commitQuery(value)
            }}
            onCompositionStart={() => {
              composingRef.current = true
            }}
            onCompositionEnd={(e) => {
              composingRef.current = false
              commitQuery(e.currentTarget.value)
            }}
            placeholder="标题 / 摘要 / 标签 / 正文"
            autoComplete="off"
            className="w-full max-w-sm bg-transparent font-mono text-sm text-foreground placeholder:text-muted-foreground border-b border-border focus:border-foreground outline-none transition-colors pb-1"
          />
          <kbd className="hidden md:inline font-mono text-[10px] text-muted-foreground border border-border px-1.5 py-0.5 shrink-0">
            /
          </kbd>
        </div>

        {/* 档案统计行:检索时切换为命中统计;aria-live 让读屏播报过滤结果变化 */}
        <p role="status" aria-live="polite" className="font-mono text-xs text-muted-foreground tracking-[0.08em] mb-8">
          {searching
            ? `检索「${trimmedQuery}」· 命中 ${hitCount} / ${sortedPosts.length} 篇`
            : `共 ${sortedPosts.length} 篇手稿 · ${tags.length} 个标签`}
        </p>

        {/* 标签过滤器:bracket 约定,激活态用 > < 包裹 */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-10" role="group" aria-label="按标签过滤">
          <button
            type="button"
            aria-pressed={activeTag === null}
            onClick={() => setActiveTag(null)}
            className={`font-mono text-sm transition-colors ${
              activeTag === null
                ? 'bracket-active text-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            全部
          </button>
          {tags.map(({ tag }) => (
            <button
              key={tag}
              type="button"
              aria-pressed={activeTag === tag}
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={`font-mono text-sm transition-colors ${
                activeTag === tag
                  ? 'bracket-active text-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* 文章条目:未命中条目衰减为 0.3 透明度,不移除不重排 */}
        <PostList posts={sortedPosts} isDimmed={isDimmed} />

        {/* 组合过滤无命中的明示 */}
        {(searching || activeTag) && hitCount === 0 && (
          <p className="font-mono text-sm text-muted-foreground pt-8">
            未检索到相符的手稿——换个关键词试试。
          </p>
        )}
      </div>
    </div>
  )
}
