/** 列表入场最多错峰 500ms，避免长列表后段长时间不可见。 */
export function staggerDelay(index: number, groupIndex = 0): string {
  const delay = Math.min(groupIndex * 2 + index, 5) * 100
  return `calc(var(--content-delay) + ${delay}ms)`
}
