/** 将配速秒数格式化为 m'ss" 展示文案 */
export function formatPace(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}'${String(s).padStart(2, '0')}"`
}
