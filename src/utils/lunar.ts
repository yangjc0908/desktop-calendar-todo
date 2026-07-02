// ── 农历计算模块 ──────────────────────────────────────────
// 公历转农历，基于 1900-2100 年农历数据

export interface LunarDate {
  year: number       // 农历年（公历年份）
  month: number      // 农历月 (1-12)
  day: number        // 农历日 (1-30)
  isLeap: boolean    // 是否为闰月
}

// ── 农历年数据编码（1900-2100，共 201 年）────────────────
// 每个数值为一个 24-bit 编码：
//   bits 0-3:   闰月月份 (0=无闰月, 1-12=闰几月)
//   bits 4-15:  每月大小标志，bit 4=正月，...，bit 15=腊月
//               1=大月(30天), 0=小月(29天)
//   bit 16:     闰月大小 (1=大月30天, 0=小月29天)，仅闰月非0时有效
// 基准日期：1900年1月31日 = 农历庚子年正月初一
const LUNAR_INFO: number[] = [
  // 1900-1909
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  // 1910-1919
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  // 1920-1929
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  // 1930-1939
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  // 1940-1949
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  // 1950-1959
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  // 1960-1969
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  // 1970-1979
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  // 1980-1989
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  // 1990-1999
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  // 2000-2009
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  // 2010-2019
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  // 2020-2029
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x06b20, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  // 2030-2039
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  // 2040-2049
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  // 2050-2059
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
  // 2060-2069
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  // 2070-2079
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  // 2080-2089
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  // 2090-2100
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a4d0, 0x0d150, 0x0f252, 0x0d520,
]

const BASE_YEAR = 1900
// 农历 1900 年正月初一 = 公历 1900 年 1 月 31 日
// 使用 UTC 时间戳避免历史时区偏移问题
const BASE_UTC = Date.UTC(1900, 0, 31)

// ── 农历月份中文名 ────────────────────────────────────────
const LUNAR_MONTH_NAMES = [
  '', '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '冬月', '腊月',
]

// ── 农历日期中文名 ────────────────────────────────────────
const LUNAR_DAY_NAMES = [
  '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
]

// ── 计算农历年总天数 ──────────────────────────────────────
function daysInLunarYear(index: number): number {
  const info = LUNAR_INFO[index]
  let days = 0
  // 累加 12 个月的日数（bit 4-15），1=大月(30天), 0=小月(29天)
  for (let m = 0; m < 12; m++) {
    days += (info >> (m + 4)) & 1 ? 30 : 29
  }
  // 加上闰月，bit 16: 1=大月(30天), 0=小月(29天)
  const leapMonth = info & 0xf
  if (leapMonth > 0) {
    days += (info >> 16) & 1 ? 30 : 29
  }
  return days
}

// ── 公历转农历 ────────────────────────────────────────────
export function gregorianToLunar(date: Date): LunarDate | null {
  // 使用 UTC 日期计算，避免历史时区变化导致的偏差
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = Math.round((utc - BASE_UTC) / 86400000)

  if (offset < 0) return null // 早于 1900 年不支持

  // 定位农历年
  let yearIndex = 0
  let days = offset
  let yearDays = daysInLunarYear(yearIndex)

  while (days >= yearDays) {
    days -= yearDays
    yearIndex++
    if (yearIndex >= LUNAR_INFO.length) return null // 超出数据范围
    yearDays = daysInLunarYear(yearIndex)
  }

  const info = LUNAR_INFO[yearIndex]
  const leapMonth = info & 0xf          // bits 0-3: 闰月
  const leapMonthBig = (info >> 16) & 1  // bit 16: 闰月大小

  // 定位农历月和日
  let month = 0
  let isLeap = false

  for (let m = 1; m <= 12; m++) {
    const monthDays = (info >> (m + 3)) & 1 ? 30 : 29 // 1=大月(30d), 0=小月(29d)

    if (days < monthDays) {
      month = m
      break
    }
    days -= monthDays

    // 检查闰月
    if (m === leapMonth) {
      const leapDays = leapMonthBig ? 30 : 29 // 1=大月(30d), 0=小月(29d)
      if (days < leapDays) {
        month = m
        isLeap = true
        break
      }
      days -= leapDays
    }
  }

  return {
    year: BASE_YEAR + yearIndex,
    month,
    day: days + 1,
    isLeap,
  }
}

// ── 获取农历日显示文本（用于日历格子内显示）───────────────
// 若为每月初一，返回月份名（如"正月"）；否则返回日名（如"十五"）
export function getLunarDisplayText(lunar: LunarDate): string {
  if (lunar.day === 1) {
    return LUNAR_MONTH_NAMES[lunar.month]
  }
  return LUNAR_DAY_NAMES[lunar.day]
}

// ── 获取完整农历日期文本（用于详情展示）───────────────────
export function getLunarFullText(lunar: LunarDate): string {
  const monthName = LUNAR_MONTH_NAMES[lunar.month]
  const dayName = LUNAR_DAY_NAMES[lunar.day]
  const leapPrefix = lunar.isLeap ? '闰' : ''
  return `${leapPrefix}${monthName}${dayName}`
}
