import { describe, expect, it } from 'vitest'
import { getLocalImageDimensions } from '../build/imageDimensions'
import { renderMarkdown } from '../build/markdown'
import { loadPosts } from '../build/posts'

const relative = '../post-assets/computer-organization-memory-review/01-dram-cell.webp'

describe('构建期图片尺寸', () => {
  it('读取 public 中文章相对 WebP 的真实尺寸', () => {
    expect(getLocalImageDimensions(relative)).toEqual({ width: 858, height: 551 })
  })

  it('支持根相对资源，拒绝远程、缺失与越界路径', () => {
    expect(getLocalImageDimensions('/post-assets/computer-organization-memory-review/01-dram-cell.webp')).toEqual({ width: 858, height: 551 })
    expect(getLocalImageDimensions('https://example.com/a.webp')).toBeNull()
    expect(getLocalImageDimensions('../post-assets/missing.webp')).toBeNull()
    expect(getLocalImageDimensions('/../../package.json')).toBeNull()
  })

  it('Markdown 输出尺寸但保留原始 src、懒加载与远程图片', () => {
    const local = renderMarkdown(`![DRAM](${relative})`).html
    expect(local).toContain(`src="${relative}"`)
    expect(local).toContain('width="858"')
    expect(local).toContain('height="551"')
    expect(local).toContain('loading="lazy"')
    expect(local).toContain('decoding="async"')

    const remote = renderMarkdown('![远程](https://example.com/a.webp)').html
    expect(remote).not.toContain('width=')
    expect(remote).not.toContain('height=')
  })

  it('当前主存储器文章的 14 张图片全部具有尺寸', () => {
    const post = loadPosts().find((item) => item.slug === 'computer-organization-memory-review')
    const images = post?.html.match(/<img\b[^>]*>/g) ?? []
    expect(images).toHaveLength(14)
    for (const image of images) {
      expect(image).toMatch(/\swidth="\d+"/)
      expect(image).toMatch(/\sheight="\d+"/)
    }
  })
})
