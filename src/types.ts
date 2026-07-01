// ── 待办事项 ──────────────────────────────────────────────
export interface TodoItem {
  id: string
  text: string
  completed: boolean
}

// ── 以日期为键的待办存储（键格式: YYYY-MM-DD）─────────────
export interface TodoStore {
  [date: string]: TodoItem[]
}

// ── Electron 预加载脚本暴露的 API ──────────────────────────
export interface ElectronAPI {
  loadTodos: () => Promise<TodoStore>
  saveTodos: (data: TodoStore) => Promise<boolean>
  onMenuEdit: (callback: () => void) => void
}

// ── 扩展 Window 类型声明 ───────────────────────────────────
declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
