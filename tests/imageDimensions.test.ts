import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getLocalImageDimensions } from '../build/imageDimensions'
import { renderMarkdown } from '../build/markdown'

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL9WQAAAABJRU5ErkJggg==',
  'base64',
)

let tempRoot: string
let publicRoot: string

beforeEach(() => {
  tempRoot = mkdtempSync(join(tmpdir(), 'easy-web-images-'))
  publicRoot = join(tempRoot, 'public')
  mkdirSync(join(publicRoot, 'post-assets'), { recursive: true })
  mkdirSync(join(publicRoot, 'posts'), { recursive: true })
  writeFileSync(join(publicRoot, 'post-assets', 'pixel.png'), pixel)
  writeFileSync(join(publicRoot, 'post-assets', '尺寸 一.png'), pixel)
  writeFileSync(join(publicRoot, 'posts', 'relative.png'), pixel)
  writeFileSync(join(publicRoot, 'broken.png'), 'not an image')
  // 越界目标必须真实存在且图片有效，才能证明测试命中的是目录边界检查。
  writeFileSync(join(tempRoot, 'outside.png'), pixel)
  vi.spyOn(process, 'cwd').mockReturnValue(tempRoot)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  rmSync(tempRoot, { recursive: true, force: true })
})

describe('构建期图片尺寸（隔离文件系统）', () => {
  it('读取根相对、文章相对及带 query/hash 的本地图片', () => {
    expect(getLocalImageDimensions('/post-assets/pixel.png')).toEqual({ width: 1, height: 1 })
    expect(getLocalImageDimensions('../post-assets/pixel.png')).toEqual({ width: 1, height: 1 })
    expect(getLocalImageDimensions('relative.png')).toEqual({ width: 1, height: 1 })
    expect(getLocalImageDimensions('/post-assets/pixel.png?v=2#preview')).toEqual({ width: 1, height: 1 })
  })

  it('解码编码空格与中文文件名', () => {
    const src = `../post-assets/${encodeURIComponent('尺寸 一.png')}`
    expect(getLocalImageDimensions(src)).toEqual({ width: 1, height: 1 })
  })

  it('拒绝 https、协议相对、缺失与损坏图片', () => {
    expect(getLocalImageDimensions('https://example.com/a.png')).toBeNull()
    expect(getLocalImageDimensions('//example.com/a.png')).toBeNull()
    expect(getLocalImageDimensions('../post-assets/missing.png')).toBeNull()
    expect(getLocalImageDimensions('/broken.png')).toBeNull()
  })

  it('解码后越界时即使外部 PNG 真实有效也返回空值', () => {
    expect(existsSync(join(tempRoot, 'outside.png'))).toBe(true)
    expect(getLocalImageDimensions('/%2e%2e%2foutside.png')).toBeNull()
    expect(getLocalImageDimensions('/%2e%2e%5coutside.png')).toBeNull()
  })

  it('Markdown 保留原始 src，写入数值尺寸、懒加载和异步解码', () => {
    const src = '../post-assets/pixel.png?v=2#preview'
    const { html } = renderMarkdown(`![像素](${src})`)
    expect(html).toContain(`src="${src}"`)
    expect(html).toContain('width="1"')
    expect(html).toContain('height="1"')
    expect(html).toContain('loading="lazy"')
    expect(html).toContain('decoding="async"')
  })

  it('子路径部署不重写有效的文章相对 src', () => {
    const src = 'relative.png'
    const { html } = renderMarkdown(`![相对](${src})`)
    expect(html).toContain(`src="${src}"`)
    expect(html).toContain('width="1"')
    expect(html).toContain('height="1"')
  })

  it('远程图片不写尺寸且构建期不发请求', () => {
    const request = vi.fn()
    vi.stubGlobal('fetch', request)
    const { html } = renderMarkdown('![远程](https://example.com/a.png)\n\n![协议相对](//example.com/b.png)')
    expect(html).not.toContain('width=')
    expect(html).not.toContain('height=')
    expect(request).not.toHaveBeenCalled()
  })
})
