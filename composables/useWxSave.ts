/** 微信长按保存交付：ObjectURL + 媒体类型 */
export interface WxSavePresentation {
  url: string
  isVideo: boolean
}

/**
 * 将 Blob 转为可嵌入 <video>/<img> 的 URL，供磨砂遮罩引导长按保存。
 * iOS 微信仅对 MP4 视频支持「存储到相册」。
 */
export function presentForLongPress(blob: Blob): WxSavePresentation {
  return {
    url: URL.createObjectURL(blob),
    isVideo: blob.type.startsWith('video/'),
  }
}

/** 释放 presentForLongPress 创建的 URL，防止内存泄漏 */
export function revokeWxSaveUrl(url: string): void {
  if (url) URL.revokeObjectURL(url)
}
