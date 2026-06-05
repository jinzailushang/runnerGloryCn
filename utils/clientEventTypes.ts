/** 客户端/服务端统一上报的失败事件类型（企微日报监控口径） */
export const CLIENT_FAIL_EVENT_TYPES = [
  'OCR_FAIL',
  'ENCODE_FAIL',
  'RECOVER_FAIL',
  'PAYMENT_CALLBACK_FAIL',
] as const

export type ClientFailEventType = (typeof CLIENT_FAIL_EVENT_TYPES)[number]

/** 判断是否为允许上报的失败事件 */
export function isClientFailEventType(type: string): type is ClientFailEventType {
  return (CLIENT_FAIL_EVENT_TYPES as readonly string[]).includes(type)
}
