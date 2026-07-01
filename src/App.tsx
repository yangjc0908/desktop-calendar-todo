import { useState, useEffect, useCallback } from 'react'
import Calendar from './components/Calendar'
import TodoList from './components/TodoList'
import type { TodoStore } from './types'

// ── 生成唯一 ID ────────────────────────────────────────────
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

// ── 获取今天的日期字符串 ────────────────────────────────────
function getTodayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayStr)
  const [todos, setTodos] = useState<TodoStore>({})
  const [loading, setLoading] = useState(true)
  const [editHint, setEditHint] = useState(false)

  // 启动时从本地文件加载数据
  useEffect(() => {
    window.electronAPI
      .loadTodos()
      .then((data) => setTodos(data || {}))
      .catch((err) => console.error('加载待办失败:', err))
      .finally(() => setLoading(false))
  }, [])

  // 监听菜单「编辑待办事项」信号
  useEffect(() => {
    window.electronAPI.onMenuEdit(() => {
      setEditHint(true)
      setTimeout(() => setEditHint(false), 3000)
    })
  }, [])

  // 更新 todos 并持久化到文件
  const persistTodos = useCallback(async (newTodos: TodoStore) => {
    setTodos(newTodos)
    window.electronAPI.saveTodos(newTodos).catch((err) =>
      console.error('保存待办失败:', err),
    )
  }, [])

  // 添加待办
  const addTodo = useCallback(
    (date: string, text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      const newTodos = { ...todos }
      const item = { id: generateId(), text: trimmed, completed: false }
      newTodos[date] = [...(newTodos[date] || []), item]
      persistTodos(newTodos)
    },
    [todos, persistTodos],
  )

  // 切换完成状态
  const toggleTodo = useCallback(
    (date: string, id: string) => {
      const newTodos = { ...todos }
      const list = newTodos[date]
      if (!list) return
      newTodos[date] = list.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t,
      )
      persistTodos(newTodos)
    },
    [todos, persistTodos],
  )

  // 编辑待办文字
  const editTodo = useCallback(
    (date: string, id: string, text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      const newTodos = { ...todos }
      const list = newTodos[date]
      if (!list) return
      newTodos[date] = list.map((t) =>
        t.id === id ? { ...t, text: trimmed } : t,
      )
      persistTodos(newTodos)
    },
    [todos, persistTodos],
  )

  // 删除待办
  const deleteTodo = useCallback(
    (date: string, id: string) => {
      const newTodos = { ...todos }
      const list = newTodos[date]
      if (!list) return
      const filtered = list.filter((t) => t.id !== id)
      if (filtered.length === 0) {
        delete newTodos[date]
      } else {
        newTodos[date] = filtered
      }
      persistTodos(newTodos)
    },
    [todos, persistTodos],
  )

  if (loading) {
    return (
      <div className="loading-screen">
        <span>加载中...</span>
      </div>
    )
  }

  return (
    <div className="app-container">
      <Calendar
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        todos={todos}
      />
      <TodoList
        date={selectedDate}
        todos={todos[selectedDate] || []}
        onAdd={addTodo}
        onToggle={toggleTodo}
        onEdit={editTodo}
        onDelete={deleteTodo}
        editHint={editHint}
      />
    </div>
  )
}
