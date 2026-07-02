import { useState, useRef, useEffect, useMemo } from 'react'
import type { TodoItem } from '../types'
import { getTodayEvent } from '../utils/history'
import { gregorianToLunar, getLunarFullText } from '../utils/lunar'
import './TodoList.css'

interface TodoListProps {
  date: string
  todos: TodoItem[]
  onAdd: (date: string, text: string) => void
  onToggle: (date: string, id: string) => void
  onEdit: (date: string, id: string, text: string) => void
  onDelete: (date: string, id: string) => void
  editHint: boolean
}

/** 格式化日期显示 */
function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m, 10)}月${parseInt(d, 10)}日`
}

export default function TodoList({
  date,
  todos,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
  editHint,
}: TodoListProps) {
  const [input, setInput] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const pending = todos.filter((t) => !t.completed)
  const completed = todos.filter((t) => t.completed)

  // 当日无待办时，获取历史上今天事件
  const todayEvent = useMemo(() => {
    if (pending.length === 0 && completed.length === 0) {
      return getTodayEvent(date)
    }
    return null
  }, [date, pending.length, completed.length])

  // 计算选中日期的农历
  const lunarText = useMemo(() => {
    const [y, m, d] = date.split('-')
    const parsed = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10))
    const lunar = gregorianToLunar(parsed)
    return lunar ? getLunarFullText(lunar) : ''
  }, [date])

  const handleAdd = () => {
    const text = input.trim()
    if (!text) return
    onAdd(date, text)
    setInput('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAdd()
    }
  }

  return (
    <div className="todo-card">
      {/* 日期标题 */}
      <h2 className="todo-date-heading">
        {formatDate(date)}
        {lunarText && <span className="todo-date-lunar">（{lunarText}）</span>}
      </h2>

      {/* 输入行 */}
      <div className="todo-input-row">
        <input
          ref={inputRef}
          className="todo-input"
          type="text"
          placeholder="添加待办事项..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="add-btn" onClick={handleAdd}>
          ＋
        </button>
      </div>

      {/* 编辑提示 */}
      {editHint && (
        <div className="edit-hint">
          💡 点击待办右侧 <span className="edit-hint-icon">✎</span> 按钮即可编辑
        </div>
      )}

      {/* 空状态 / 历史上的今天 */}
      {pending.length === 0 && completed.length === 0 && (
        <div className="empty-state">
          {todayEvent ? (
            <>
              <span className="empty-icon">📜</span>
              <span className="history-label">历史上的今天</span>
              <span className="history-event">{todayEvent}</span>
              <span className="empty-sub">输入内容后按回车或点击 ＋ 添加待办</span>
            </>
          ) : (
            <>
              <span className="empty-icon">📋</span>
              <span>暂无待办事项</span>
              <span className="empty-sub">输入内容后按回车或点击 ＋ 添加</span>
            </>
          )}
        </div>
      )}

      {/* 未完成待办 */}
      {pending.length > 0 && (
        <ul className="todo-items">
          {pending.map((todo) => (
            <TodoRow
              key={todo.id}
              todo={todo}
              date={date}
              editing={editingId === todo.id}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
              onStartEdit={() => setEditingId(todo.id)}
              onCancelEdit={() => setEditingId(null)}
            />
          ))}
        </ul>
      )}

      {/* 已完成分区 */}
      {completed.length > 0 && (
        <>
          <h3 className="section-title">已完成 · {completed.length}</h3>
          <ul className="todo-items">
            {completed.map((todo) => (
              <TodoRow
                key={todo.id}
                todo={todo}
                date={date}
                editing={editingId === todo.id}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
                onStartEdit={() => setEditingId(todo.id)}
                onCancelEdit={() => setEditingId(null)}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

// ── 单条待办行 ────────────────────────────────────────────

interface TodoRowProps {
  todo: TodoItem
  date: string
  editing: boolean
  onToggle: (date: string, id: string) => void
  onEdit: (date: string, id: string, text: string) => void
  onDelete: (date: string, id: string) => void
  onStartEdit: () => void
  onCancelEdit: () => void
}

function TodoRow({
  todo,
  date,
  editing,
  onToggle,
  onEdit,
  onDelete,
  onStartEdit,
  onCancelEdit,
}: TodoRowProps) {
  const [editText, setEditText] = useState(todo.text)
  const editRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setEditText(todo.text)
      // 等 DOM 更新后聚焦
      requestAnimationFrame(() => editRef.current?.focus())
    }
  }, [editing, todo.text])

  const handleSave = () => {
    const trimmed = editText.trim()
    if (trimmed && trimmed !== todo.text) {
      onEdit(date, todo.id, trimmed)
    }
    onCancelEdit()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave()
    if (e.key === 'Escape') onCancelEdit()
  }

  return (
    <li className={`todo-item ${todo.completed ? 'is-completed' : ''} ${editing ? 'is-editing' : ''}`}>
      {/* 勾选框 */}
      <button
        className={`check-circle ${todo.completed ? 'checked' : ''}`}
        onClick={() => onToggle(date, todo.id)}
        aria-label={todo.completed ? '取消完成' : '标记完成'}
      >
        {todo.completed && (
          <svg viewBox="0 0 24 24" fill="none" className="check-icon">
            <path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* 文字 / 编辑框 */}
      {editing ? (
        <input
          ref={editRef}
          className="edit-input"
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
        />
      ) : (
        <span className="todo-text">{todo.text}</span>
      )}

      {/* 编辑按钮 */}
      {!editing && (
        <button
          className="edit-btn"
          onClick={onStartEdit}
          aria-label="编辑"
          title="编辑"
        >
          <svg viewBox="0 0 24 24" fill="none" className="edit-icon">
            <path
              d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* 删除 */}
      <button
        className="delete-btn"
        onClick={() => onDelete(date, todo.id)}
        aria-label="删除"
        title="删除"
      >
        <svg viewBox="0 0 24 24" fill="none" className="delete-icon">
          <path
            d="M18 6L6 18M6 6l12 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </li>
  )
}
