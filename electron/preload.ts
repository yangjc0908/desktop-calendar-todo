import { contextBridge, ipcRenderer } from 'electron'

/**
 * 通过 contextBridge 安全地向渲染进程暴露 API。
 * 渲染进程通过 window.electronAPI 调用这些方法。
 */
contextBridge.exposeInMainWorld('electronAPI', {
  /** 加载所有待办数据 */
  loadTodos: (): Promise<Record<string, unknown>> =>
    ipcRenderer.invoke('load-todos'),

  /** 保存所有待办数据 */
  saveTodos: (data: Record<string, unknown>): Promise<boolean> =>
    ipcRenderer.invoke('save-todos', data),

  /** 监听菜单「编辑待办事项」 */
  onMenuEdit: (callback: () => void): void => {
    ipcRenderer.on('menu-edit-todo', () => callback())
  },
})
