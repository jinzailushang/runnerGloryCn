/** 从文件名推断 OCR 模拟结果（便于本地联调） */
export function resolveMockSuccess(filename: string, mode: string): boolean {
  if (mode === 'success') return true
  if (mode === 'fail') return false
  const lower = filename.toLowerCase()
  if (lower.includes('fail') || lower.includes('bad')) return false
  if (lower.includes('ok') || lower.includes('success')) return true
  return Math.random() > 0.35
}
