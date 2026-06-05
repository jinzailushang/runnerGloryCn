/** 默认演示轨迹（相对坐标 0–1000），OCR 阶段无 GPS 时使用 */
export function createDefaultTrack(): number[][] {
  const points: number[][] = []
  for (let i = 0; i <= 200; i++) {
    const t = i / 200
    const x = Math.round(200 + t * 600 + Math.sin(t * Math.PI * 3) * 80)
    const y = Math.round(150 + Math.sin(t * Math.PI * 2) * 350 + t * 200)
    points.push([x, y])
  }
  return points
}
