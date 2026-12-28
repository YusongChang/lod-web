/**
 * 延遲工具函式
 * @param ms 延遲的毫秒數
 * @returns Promise
 */
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
