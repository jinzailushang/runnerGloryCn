import type { RunData } from '~/composables/useOcrMachine'
import { buildPosterCaption, type PosterStyleId } from '~/utils/posterCopy'

export interface PosterRenderOptions {
  canvas: HTMLCanvasElement
  track: number[][]
  runData: RunData
  styleId: PosterStyleId
  hideStats?: boolean
  fullTrack?: number[][]
}

const POSTER_WIDTH = 1080
const POSTER_HEIGHT = 1350

/** 将相对坐标映射到画布包围盒，可基于参考轨迹的边界进行静态缩放，防止视频生成时抖动 */
function mapTrackToCanvas(
  track: number[][],
  padX: number,
  padY: number,
  boxW: number,
  boxH: number,
  refTrack?: number[][],
): { x: number; y: number }[] {
  if (!track.length) return []
  const baseTrack = refTrack && refTrack.length ? refTrack : track
  const xs = baseTrack.map((p) => p[0])
  const ys = baseTrack.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = maxX - minX || 1
  const spanY = maxY - minY || 1
  return track.map(([rx, ry]) => ({
    x: padX + ((rx - minX) / spanX) * boxW,
    y: padY + ((ry - minY) / spanY) * boxH,
  }))
}

/** 绘制圆角矩形辅助函数 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

/** 绘制流体发光渐变轨迹与公里微标 */
function drawTrackGlow(
  ctx: CanvasRenderingContext2D,
  opt: PosterRenderOptions,
  points: { x: number; y: number }[],
  mappedFull: { x: number; y: number }[],
): void {
  if (points.length < 2) return
  const { styleId, runData } = opt

  // 1. 计算渐变起止边界
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  const trackGrad = ctx.createLinearGradient(minX, minY, maxX, maxY)
  if (styleId === 1) {
    // 燃情日落配色
    trackGrad.addColorStop(0, '#FF416C')
    trackGrad.addColorStop(0.5, '#FF4B2B')
    trackGrad.addColorStop(1, '#FFCC00')
  } else {
    // 电竞极光配色
    trackGrad.addColorStop(0, '#00E5FF')
    trackGrad.addColorStop(0.5, '#0088FF')
    trackGrad.addColorStop(1, '#7F00FF')
  }

  // 2. 绘制多层发光霓虹轨迹
  // 第一层：超宽半透明环境投影
  ctx.save()
  ctx.strokeStyle = styleId === 1 ? 'rgba(255, 75, 43, 0.08)' : 'rgba(0, 229, 255, 0.08)'
  ctx.lineWidth = 18
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y)
  }
  ctx.stroke()
  ctx.restore()

  // 第二层：中等宽度强发光霓虹
  ctx.save()
  ctx.strokeStyle = trackGrad
  ctx.lineWidth = 8
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.shadowColor = styleId === 1 ? '#FF4B2B' : '#00E5FF'
  ctx.shadowBlur = 16
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y)
  }
  ctx.stroke()
  ctx.restore()

  // 第三层：高亮内白色核心
  ctx.save()
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y)
  }
  ctx.stroke()
  ctx.restore()

  // 3. 绘制起止点 (START & FINISH)
  // 起点：高燃绿色呼吸灯
  ctx.save()
  ctx.fillStyle = 'rgba(0, 230, 118, 0.25)'
  ctx.beginPath()
  ctx.arc(points[0].x, points[0].y, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(points[0].x, points[0].y, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#00E676'
  ctx.beginPath()
  ctx.arc(points[0].x, points[0].y, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 终点：高亮橘红呼吸灯
  ctx.save()
  ctx.fillStyle = 'rgba(255, 61, 0, 0.25)'
  ctx.beginPath()
  ctx.arc(points[points.length - 1].x, points[points.length - 1].y, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(points[points.length - 1].x, points[points.length - 1].y, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#FF3D00'
  ctx.beginPath()
  ctx.arc(points[points.length - 1].x, points[points.length - 1].y, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 4. 计算并绘制公里数标记 (Kilometer Markers)
  let totalCoordLength = 0
  const segments: number[] = []
  for (let i = 0; i < mappedFull.length - 1; i++) {
    const dx = mappedFull[i + 1].x - mappedFull[i].x
    const dy = mappedFull[i + 1].y - mappedFull[i].y
    const len = Math.sqrt(dx * dx + dy * dy)
    segments.push(len)
    totalCoordLength += len
  }

  if (totalCoordLength > 0 && runData.distance > 0) {
    const coordLengthPerKm = totalCoordLength / runData.distance
    let currentDist = 0
    let segmentIndex = 0
    const kmPoints: { x: number; y: number; km: number; segmentIndex: number }[] = []

    for (let k = 1; k <= Math.floor(runData.distance); k++) {
      const targetDist = k * coordLengthPerKm
      while (segmentIndex < segments.length && currentDist + segments[segmentIndex] < targetDist) {
        currentDist += segments[segmentIndex]
        segmentIndex++
      }
      if (segmentIndex >= segments.length) break

      const segLen = segments[segmentIndex]
      const remaining = targetDist - currentDist
      const ratio = segLen > 0 ? remaining / segLen : 0
      const p1 = mappedFull[segmentIndex]
      const p2 = mappedFull[segmentIndex + 1]
      const kmX = p1.x + (p2.x - p1.x) * ratio
      const kmY = p1.y + (p2.y - p1.y) * ratio
      kmPoints.push({ x: kmX, y: kmY, km: k, segmentIndex })
    }

    // 根据总里程，决定标记密度：马拉松每 5K，半马每 2K，10K以内每 1K
    let step = 1
    if (runData.distance > 21) {
      step = 5
    } else if (runData.distance > 10) {
      step = 2
    }

    kmPoints.forEach(({ x, y, km, segmentIndex }) => {
      if (km % step !== 0) return
      
      // 视频动感展示时逐个弹出：只有当前绘制的轨迹已经到达或超过该公里点所在线段，才绘制
      if (opt.fullTrack && points.length < mappedFull.length && segmentIndex >= points.length - 1) {
        return
      }

      // 避免与起点和终点重叠
      const distToStart = Math.sqrt((x - points[0].x) ** 2 + (y - points[0].y) ** 2)
      const distToEnd = Math.sqrt((x - points[points.length - 1].x) ** 2 + (y - points[points.length - 1].y) ** 2)
      if (distToStart < 28 || distToEnd < 25) return

      ctx.save()
      ctx.fillStyle = '#FFFFFF'
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.arc(x, y, 7.5, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#12141A'
      ctx.beginPath()
      ctx.arc(x, y, 5.5, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      ctx.font = '700 16px system-ui, -apple-system, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${km}`, x, y - 13)
      ctx.restore()
    })
  }
}

/** 绘制顶部装饰字与底部专业数据卡片 */
function drawPosterChrome(
  ctx: CanvasRenderingContext2D,
  opt: PosterRenderOptions,
): void {
  const { runData, styleId, hideStats } = opt
  const accentColor = styleId === 1 ? '#FF4B2B' : '#00E5FF'

  // 1. 顶部城市艺术字与运动风装饰
  ctx.save()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.font = '700 32px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('S H E N Z H E N   B A Y', POSTER_WIDTH / 2, 80)
  
  // 底部双向平衡装饰线
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(POSTER_WIDTH / 2 - 120, 105)
  ctx.lineTo(POSTER_WIDTH / 2 + 120, 105)
  ctx.stroke()
  
  // 中心白点
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(POSTER_WIDTH / 2, 105, 4)
  ctx.fill()
  ctx.restore()

  // 2. 中间艺术文案（优雅换行居中，更具人文仪式感）
  const caption = buildPosterCaption(runData, styleId)
  ctx.save()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '400 32px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  wrapText(ctx, caption, POSTER_WIDTH / 2, 895, POSTER_WIDTH - 160, 44)
  ctx.restore()

  // 3. 底部专业运动数据看板（玻璃拟态高对比度设计，99%跑者最爱）
  if (!hideStats) {
    const cardX = 80
    const cardY = 990
    const cardW = POSTER_WIDTH - 160
    const cardH = 190
    
    ctx.save()
    // 高级微透卡片背景
    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
    cardGrad.addColorStop(0, 'rgba(25, 28, 36, 0.45)')
    cardGrad.addColorStop(1, 'rgba(12, 14, 18, 0.75)')
    ctx.fillStyle = cardGrad
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24)
    ctx.fill()
    
    // 晶莹微光描边
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    
    // 左侧标志性霓虹色系条
    ctx.fillStyle = accentColor
    drawRoundedRect(ctx, cardX + 16, cardY + 35, 5, 120, 2.5)
    ctx.fill()
    ctx.restore()

    const col1X = cardX + 155
    const col2X = POSTER_WIDTH / 2
    const col3X = cardX + 765
    
    const paceMin = Math.floor(runData.paceSec / 60)
    const paceRem = runData.paceSec % 60
    const paceStr = `${paceMin}'${String(paceRem).padStart(2, '0')}"`

    // 分割线 1
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo((col1X + col2X) / 2, cardY + 45)
    ctx.lineTo((col1X + col2X) / 2, cardY + 145)
    ctx.stroke()

    // 分割线 2
    ctx.beginPath()
    ctx.moveTo((col2X + col3X) / 2, cardY + 45)
    ctx.lineTo((col2X + col3X) / 2, cardY + 145)
    ctx.stroke()
    ctx.restore()

    // 里程数据 (Col 1)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 76px system-ui, -apple-system, sans-serif'
    ctx.fillText(runData.distance.toFixed(2), col1X, cardY + 110)
    
    ctx.fillStyle = 'rgba(160, 160, 160, 0.8)'
    ctx.font = '600 18px system-ui, -apple-system, sans-serif'
    ctx.fillText('DISTANCE (KM)', col1X, cardY + 155)
    ctx.restore()

    // 平均配速 (Col 2)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 68px system-ui, -apple-system, sans-serif'
    ctx.fillText(paceStr, col2X, cardY + 110)
    
    ctx.fillStyle = 'rgba(160, 160, 160, 0.8)'
    ctx.font = '600 18px system-ui, -apple-system, sans-serif'
    ctx.fillText('AVG PACE', col2X, cardY + 155)
    ctx.restore()

    // 平均心率 (Col 3)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 68px system-ui, -apple-system, sans-serif'
    ctx.fillText(String(runData.avgHr), col3X, cardY + 110)
    
    ctx.fillStyle = 'rgba(160, 160, 160, 0.8)'
    ctx.font = '600 18px system-ui, -apple-system, sans-serif'
    ctx.fillText('AVG HR (BPM)', col3X, cardY + 155)
    ctx.restore()
  }

  // 4. 最底部小号页脚（日期、标志与版权）
  ctx.save()
  ctx.fillStyle = 'rgba(120, 120, 120, 0.7)'
  ctx.font = '400 18px system-ui, -apple-system, sans-serif'
  const now = new Date()
  const dateLine = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`
  ctx.textAlign = 'left'
  ctx.fillText(dateLine, 80, POSTER_HEIGHT - 56)
  ctx.textAlign = 'right'
  ctx.fillText('RG.CN', POSTER_WIDTH - 80, POSTER_HEIGHT - 56)
  ctx.restore()
}

/** 自动换行绘制文案 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const chars = [...text]
  let line = ''
  let drawY = y
  for (const ch of chars) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, drawY)
      line = ch
      drawY += lineHeight
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, x, drawY)
}

/**
 * 在 4:5 Canvas 上绘制美学海报（纯客户端，零网络图）
 */
export function renderPosterFrame(opt: PosterRenderOptions): void {
  const canvas = opt.canvas
  canvas.width = POSTER_WIDTH
  canvas.height = POSTER_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 1. 渐变背景 (深邃夜幕质感)
  const gradient = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT)
  gradient.addColorStop(0, '#0A0B0E')
  gradient.addColorStop(1, '#030406')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)

  // 2. 炫酷雷达环境光圈 (Radial Backlit Glow)
  ctx.save()
  const radialGlow = ctx.createRadialGradient(540, 500, 0, 540, 500, 600)
  const glowColor = opt.styleId === 1 ? 'rgba(255, 75, 43, 0.08)' : 'rgba(0, 229, 255, 0.08)'
  radialGlow.addColorStop(0, glowColor)
  radialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = radialGlow
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
  ctx.restore()

  // 3. 高科技微光点网格 (Digital Sporty Dot Grid)
  ctx.save()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.015)'
  const gridSize = 36
  for (let gx = 36; gx < POSTER_WIDTH; gx += gridSize) {
    for (let gy = 120; gy < 860; gy += gridSize) {
      ctx.beginPath()
      ctx.arc(gx, gy, 1, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()

  // 4. 坐标计算与绘制轨迹
  const fullTrack = opt.fullTrack || opt.track
  const mapped = mapTrackToCanvas(opt.track, 120, 160, POSTER_WIDTH - 240, 680, fullTrack)
  const mappedFull = mapTrackToCanvas(fullTrack, 120, 160, POSTER_WIDTH - 240, 680, fullTrack)

  drawTrackGlow(ctx, opt, mapped, mappedFull)
  drawPosterChrome(ctx, opt)
}

/** 导出 PNG Blob，供微信长按保存流程使用 */
export async function exportPosterPng(
  canvas: HTMLCanvasElement,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png', 0.92)
  })
}

/**
 * 视频逐帧绘制：按进度揭示轨迹，营造高燃奔跑感
 * @param progress 0–1，对应编码帧序号
 */
export function renderPosterVideoFrame(
  opt: PosterRenderOptions,
  progress: number,
): void {
  const clamped = Math.min(1, Math.max(0, progress))
  const count = Math.max(2, Math.ceil(opt.track.length * clamped))
  renderPosterFrame({
    ...opt,
    track: opt.track.slice(0, count),
    fullTrack: opt.track,
  })
}

export const POSTER_ASPECT = { width: POSTER_WIDTH, height: POSTER_HEIGHT }

/** 短视频编码默认参数（平衡画质与微信端内存） */
export const VIDEO_ENCODE_DEFAULTS = {
  fps: 30,
  durationSec: 6,
} as const
