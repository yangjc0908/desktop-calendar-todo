import { useState, useRef } from 'react'
import type { TodoItem } from '../types'
import './TodoList.css'

interface TodoListProps {
  date: string
  todos: TodoItem[]
  onAdd: (date: string, text: string) => void
  onToggle: (date: string, id: string) => void
  onDelete: (date: string, id: string) => void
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
  onDelete,
}: TodoListProps) {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const pending = todos.filter((t) => !t.completed)
  const completed = todos.filter((t) => t.completed)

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
      <h2 className="todo-date-heading">{formatDate(date)}</h2>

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

      {/* 空状态 */}
      {pending.length === 0 && completed.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon">📋</span>
          <span>暂无待办事项</span>
          <span className="empty-sub">输入内容后按回车或点击 ＋ 添加</span>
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
              onToggle={onToggle}
              onDelete={onDelete}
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
                onToggle={onToggle}
                onDelete={onDelete}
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
  onToggle: (date: string, id: string) => void
  onDelete: (date: string, id: string) => void
}

function TodoRow({ todo, date, onToggle, onDelete }: TodoRowProps) {
  return (
    <li className={`todo-item ${todo.completed ? 'is-completed' : ''}`}>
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

      {/* 文字 */}
      <span className="todo-text">{todo.text}</span>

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
