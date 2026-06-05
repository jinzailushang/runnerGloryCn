import type { RunData } from '~/composables/useOcrMachine'

/** 海报文案风格 ID */
export type PosterStyleId = 0 | 1

/** 根据风格与跑步数据生成海报副文案 */
export function buildPosterCaption(data: RunData, styleId: PosterStyleId): string {
  const paceMin = Math.floor(data.paceSec / 60)
  const paceRem = data.paceSec % 60
  const paceStr = `${paceMin}'${String(paceRem).padStart(2, '0')}"`

  if (styleId === 1) {
    return (
      `今日 ${data.distance.toFixed(1)}K，配速 ${paceStr}。` +
      `平均心率 ${data.avgHr}。你赢了昨天的自己。`
    )
  }
  return (
    `晨跑 ${data.distance.toFixed(1)}K。平均心率 ${data.avgHr}。稳定、精准。` +
    `你对身体的绝对掌控，是这个混乱世界里最确定的事。`
  )
}
