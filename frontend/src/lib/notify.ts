import { createStore } from './createStore'

export interface Notice {
  id: number
  message: string
  failed: boolean
}

export const noticeStore = createStore<Notice | null>(null)

let count = 0

export const notify = (message: string, failed = false) => noticeStore.set({ id: ++count, message, failed })
