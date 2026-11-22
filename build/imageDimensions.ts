import { readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { imageSize } from 'image-size'

export interface ImageDimensions {
  width: number
  height: number
}

/** 读取 public 中本地图片的尺寸；远程、缺失或越界资源不猜测尺寸。 */
export function getLocalImageDimensions(src: string): ImageDimensions | null {
  try {
    const url = new URL(src, 'https://local.invalid/posts/article')
    if (url.origin !== 'https://local.invalid') return null

    const publicRoot = resolve(process.cwd(), 'public')
    const filePath = resolve(publicRoot, `.${decodeURIComponent(url.pathname)}`)
    if (filePath !== publicRoot && !filePath.startsWith(`${publicRoot}${sep}`)) return null

    const { width, height } = imageSize(readFileSync(filePath))
    if (!width || !height) return null
    return { width, height }
  } catch {
    return null
  }
}
