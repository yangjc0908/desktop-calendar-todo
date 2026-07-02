import { useState, useMemo } from 'react'
import type { TodoStore } from '../types'
import { gregorianToLunar, getLunarDisplayText } from '../utils/lunar'
import './Calendar.css'

interface CalendarProps {
  selectedDate: string
  onSelectDate: (date: string) => void
  todos: TodoStore
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

/** 格式化日期为 YYYY-MM-DD */
function fmtDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export default function Calendar({
  selectedDate,
  onSelectDate,
  todos,
}: CalendarProps) {
  const today = useMemo(() => {
    const d = new Date()
    return fmtDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
  }, [])

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth()) // 0‑based

  // 生成当月日历网格 — 周一起始，固定 6 行 42 格
  const days = useMemo(() => {
    const jsDay = new Date(viewYear, viewMonth, 1).getDay()       // 0=周日
    const startCol = jsDay === 0 ? 6 : jsDay - 1                  // 周一=0

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate()

    const cells: { date: string; isCurrentMonth: boolean }[] = []

    // 前月尾（填充本月1号之前的格子）
    for (let i = startCol - 1; i >= 0; i--) {
      const m = viewMonth === 0 ? 12 : viewMonth
      const y = viewMonth === 0 ? viewYear - 1 : viewYear
      cells.push({ date: fmtDate(y, m, daysInPrevMonth - i), isCurrentMonth: false })
    }

    // 当月
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: fmtDate(viewYear, viewMonth + 1, d), isCurrentMonth: true })
    }

    // 后月补齐至 42 格（6 行 × 7 列），确保每月界面大小一致
    let nd = 1
    let nm = viewMonth + 2                             // 1‑based
    let ny = viewYear
    if (nm > 12) { nm = 1; ny = viewYear + 1 }

    while (cells.length < 42) {
      cells.push({ date: fmtDate(ny, nm, nd), isCurrentMonth: false })
      nd++
      const max = new Date(ny, nm, 0).getDate()
      if (nd > max) { nd = 1; nm++; if (nm > 12) { nm = 1; ny++ } }
    }

    return cells
  }, [viewYear, viewMonth])

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const hasTodos = (date: string) => {
    const list = todos[date]
    return list && list.length > 0
  }

  return (
    <div className="calendar-card">
      {/* 月份切换 */}
      <div className="calendar-header">
        <button className="month-nav" onClick={prevMonth} aria-label="上个月">
          ◀
        </button>
        <span className="month-title">
          {viewYear}年 {viewMonth + 1}月
        </span>
        <button className="month-nav" onClick={nextMonth} aria-label="下个月">
          ▶
        </button>
      </div>

      {/* 星期 */}
      <div className="weekday-row">
        {WEEKDAYS.map((w) => (
          <div key={w} className="weekday-cell">
            {w}
          </div>
        ))}
      </div>

      {/* 日期网格 */}
      <div className="days-grid">
        {days.map(({ date, isCurrentMonth }) => {
          const parsed = new Date(date + 'T00:00:00')
          const dayNum = parsed.getDate()
          const isSelected = date === selectedDate
          const isToday = date === today
          const marked = hasTodos(date)

          const classNames = [
            'day-cell',
            !isCurrentMonth && 'day-other',
            isSelected && 'day-selected',
            isToday && 'day-today',
          ]
            .filter(Boolean)
            .join(' ')

          const lunar = gregorianToLunar(parsed)
          const lunarText = lunar ? getLunarDisplayText(lunar) : ''

          return (
            <button
              key={date}
              className={classNames}
              onClick={() => onSelectDate(date)}
            >
              <span className="day-num">{dayNum}</span>
              {lunarText && <span className="day-lunar">{lunarText}</span>}
              {marked && <span className="day-dot" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
