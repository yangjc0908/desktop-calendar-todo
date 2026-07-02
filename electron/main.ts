import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  Tray,
  nativeImage,
  dialog,
} from 'electron'
import path from 'node:path'
import fs from 'node:fs'

// ── 全局引用（防止 GC 回收）─────────────────────────────────
let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

// ── 数据文件路径 ──────────────────────────────────────────
function getDataPath(): string {
  return path.join(app.getPath('userData'), 'todos.json')
}

// ── 从 JSON 文件加载待办数据 ──────────────────────────────
function loadTodos(): Record<string, unknown> {
  try {
    const dataPath = getDataPath()
    if (fs.existsSync(dataPath)) {
      const raw = fs.readFileSync(dataPath, 'utf-8')
      return JSON.parse(raw)
    }
  } catch (err) {
    console.error('加载待办数据失败:', err)
  }
  return {}
}

// ── 保存待办数据到 JSON 文件 ──────────────────────────────
function saveTodos(data: Record<string, unknown>): boolean {
  try {
    const dataPath = getDataPath()
    const dir = path.dirname(dataPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8')
    return true
  } catch (err) {
    console.error('保存待办数据失败:', err)
    return false
  }
}

// ── 创建托盘图标（编程生成 16×16 日历图标）─────────────────
function createTrayIcon(): nativeImage {
  // 32×32 RGBA 像素 —— 橙色日历图标
  const size = 32
  const buf = Buffer.alloc(size * size * 4)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      // 圆角矩形主体（留 2px 边距）
      const inBody =
        x >= 3 && x < size - 3 && y >= 3 && y < size - 3
      // 顶部红色横条
      const inHeader =
        x >= 3 && x < size - 3 && y >= 3 && y < 10

      if (inHeader) {
        buf[i] = 231   // R
        buf[i + 1] = 76  // G
        buf[i + 2] = 60   // B
        buf[i + 3] = 255  // A
      } else if (inBody) {
        buf[i] = 255
        buf[i + 1] = 255
        buf[i + 2] = 255
        buf[i + 3] = 255
      } else {
        buf[i] = 0
        buf[i + 1] = 0
        buf[i + 2] = 0
        buf[i + 3] = 0
      }
    }
  }

  return nativeImage.createFromBuffer(buf, {
    width: size,
    height: size,
  })
}

// ── 中文菜单栏 ──────────────────────────────────────────────
function buildMenu(): Menu {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: '文件',
      submenu: [
        { label: '退出', role: 'quit' },
      ],
    },
    {
      label: '编辑',
      submenu: [
        {
          label: '背景透明度',
          submenu: [
            { label: '100%', click: () => mainWindow?.setOpacity(1.0) },
            { label: '90%',  click: () => mainWindow?.setOpacity(0.9) },
            { label: '80%',  click: () => mainWindow?.setOpacity(0.8) },
            { label: '70%',  click: () => mainWindow?.setOpacity(0.7) },
            { label: '60%',  click: () => mainWindow?.setOpacity(0.6) },
            { label: '50%',  click: () => mainWindow?.setOpacity(0.5) },
          ],
        },
        { type: 'separator' },
        {
          label: '编辑待办事项',
          click: () => mainWindow?.webContents.send('menu-edit-todo'),
        },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '重新加载', role: 'reload' },
        { label: '强制刷新', role: 'forceReload' },
        { type: 'separator' },
        { label: '放大', role: 'zoomIn' },
        { label: '缩小', role: 'zoomOut' },
        { label: '实际大小', role: 'resetZoom' },
      ],
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            dialog.showMessageBox(mainWindow!, {
              type: 'info',
              title: '关于 桌面日历待办',
              message: '桌面日历待办',
              detail:
                '版本 3.0.0\n\n' +
                '一款简洁的桌面日历待办管理工具。\n' +
                '月历视图 + 农历显示 + 每日待办 + 历史上的今天，数据本地存储。\n\n' +
                '制作者：有风来兮',
            })
          },
        },
      ],
    },
  ]
  return Menu.buildFromTemplate(template)
}

// ── 创建主窗口 ────────────────────────────────────────────
function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    title: '桌面日历待办',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // 开发模式：加载 Vite 开发服务器
  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    // 生产模式：加载打包后的 HTML
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  return win
}

// ── 创建系统托盘 ──────────────────────────────────────────
function createTray(): void {
  const icon = createTrayIcon()
  tray = new Tray(icon)
  tray.setToolTip('桌面日历待办')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.exit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)

  // 点击托盘图标切换窗口显隐
  tray.on('click', () => {
    if (!mainWindow) return
    if (mainWindow.isVisible()) {
      mainWindow.hide()
    } else {
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

// ── 应用启动 ──────────────────────────────────────────────
app.whenReady().then(() => {
  // 设置中文菜单（含关于 -> 有风来兮）
  Menu.setApplicationMenu(buildMenu())

  // 注册 IPC 通信通道
  ipcMain.handle('load-todos', () => loadTodos())
  ipcMain.handle('save-todos', (_event, data) => saveTodos(data))

  // 创建窗口 & 托盘
  mainWindow = createWindow()
  createTray()

  // 窗口关闭 → 隐藏到托盘而非退出
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  // macOS: 点击 Dock 图标恢复窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
    } else {
      mainWindow?.show()
    }
  })
})

// ── 真正退出前标记（菜单"退出" / 托盘"退出"调用）──────────
app.on('before-quit', () => {
  ;(app as any).isQuitting = true
})

// 所有窗口关闭时不再自动退出（由托盘控制生命周期）
app.on('window-all-closed', () => {
  // 不执行 quit —— 托盘图标仍在运行
})
