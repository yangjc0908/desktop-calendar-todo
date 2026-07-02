// 手动构建 .deb 安装包（无需 fpm，纯 Node.js）
// .deb = ar 归档文件，内含 debian-binary + control.tar.gz + data.tar.gz

import * as fs from 'fs'
import * as path from 'path'
import { execSync } from 'child_process'

const RELEASE_DIR = path.resolve('release')
const UNPACKED_DIR = path.join(RELEASE_DIR, 'linux-unpacked')
const APP_NAME = 'desktop-calendar-todo'
const VERSION = '3.0.0'
const PACKAGE_NAME = '桌面日历待办'
const MAINTAINER = '有风来兮 <yangjc0908@gmail.com>'
const DESCRIPTION = '桌面日历待办软件 v3 - 月历视图 + 农历显示 + 每日待办管理 + 历史上的今天'
const HOMEPAGE = 'https://github.com/yangjc0908/desktop-calendar-todo'

// Windows tar 需要 Unix 风格路径 (如 /d/path/to/dir)
function toUnixPath(winPath) {
  let p = winPath.replace(/\\/g, '/')
  // D:/path -> /d/path
  p = p.replace(/^([A-Za-z]):/i, (_, drive) => '/' + drive.toLowerCase())
  return p
}

// ar 归档格式
function padRight(str, len) {
  return str.substring(0, len).padEnd(len, ' ')
}

function buildArEntry(name, data) {
  const header = Buffer.alloc(60)
  header.write(padRight(name, 16), 0, 16, 'ascii')
  header.write(padRight('0', 12), 16, 12, 'ascii')
  header.write(padRight('0', 6), 28, 6, 'ascii')
  header.write(padRight('0', 6), 34, 6, 'ascii')
  header.write(padRight('100644', 8), 40, 8, 'ascii')
  header.write(padRight(String(data.length), 10), 48, 10, 'ascii')
  header.write('`\n', 58, 2, 'ascii')

  const pad = data.length % 2 === 0 ? 0 : 1
  const padding = Buffer.alloc(pad, 0x0a)

  return Buffer.concat([header, data, padding])
}

// 构建 control.tar.gz
function buildControlArchive() {
  const tmpDir = path.join(RELEASE_DIR, '.deb-tmp')
  const controlDir = path.join(tmpDir, 'control')

  fs.rmSync(tmpDir, { recursive: true, force: true })
  fs.mkdirSync(controlDir, { recursive: true })

  const controlContent = [
    `Package: ${APP_NAME}`,
    `Version: ${VERSION}`,
    `Section: office`,
    `Priority: optional`,
    `Architecture: amd64`,
    `Maintainer: ${MAINTAINER}`,
    `Description: ${PACKAGE_NAME}`,
    ` ${DESCRIPTION}`,
    `Homepage: ${HOMEPAGE}`,
    '',
  ].join('\n')

  fs.writeFileSync(path.join(controlDir, 'control'), controlContent)

  // postinst
  const postinst = [
    '#!/bin/sh',
    'set -e',
    `cat > /usr/share/applications/${APP_NAME}.desktop << 'DESKTOPEOF'`,
    '[Desktop Entry]',
    `Name=${PACKAGE_NAME}`,
    `Comment=${DESCRIPTION}`,
    `Exec=/opt/${PACKAGE_NAME}/desktop-calendar-todo`,
    'Terminal=false',
    'Type=Application',
    'Categories=Office;Utility;',
    'DESKTOPEOF',
    'update-desktop-database 2>/dev/null || true',
    'echo "桌面日历待办 v3.0 安装完成!"',
    '',
  ].join('\n')
  fs.writeFileSync(path.join(controlDir, 'postinst'), postinst)
  fs.chmodSync(path.join(controlDir, 'postinst'), 0o755)

  // prerm
  const prerm = [
    '#!/bin/sh',
    'set -e',
    `rm -f /usr/share/applications/${APP_NAME}.desktop`,
    'update-desktop-database 2>/dev/null || true',
    '',
  ].join('\n')
  fs.writeFileSync(path.join(controlDir, 'prerm'), prerm)
  fs.chmodSync(path.join(controlDir, 'prerm'), 0o755)

  const tarPath = path.join(tmpDir, 'control.tar.gz')
  const unixControl = toUnixPath(controlDir)
  const unixTar = toUnixPath(tarPath)
  execSync(`tar czf "${unixTar}" -C "${unixControl}" .`, { stdio: 'pipe' })

  const buf = fs.readFileSync(tarPath)
  fs.rmSync(tmpDir, { recursive: true, force: true })
  return buf
}

// 递归复制
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src)) {
    const srcPath = path.join(src, entry)
    const destPath = path.join(dest, entry)
    const stat = fs.statSync(srcPath)
    if (stat.isDirectory()) {
      copyDir(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

// 构建 data.tar.gz
function buildDataArchive(label) {
  const tmpDir = path.join(RELEASE_DIR, '.deb-data-tmp')
  fs.rmSync(tmpDir, { recursive: true, force: true })
  fs.mkdirSync(tmpDir, { recursive: true })

  const installDir = path.join(tmpDir, 'opt', PACKAGE_NAME)
  fs.mkdirSync(installDir, { recursive: true })

  copyDir(UNPACKED_DIR, installDir)

  // 创建 /usr/bin 启动器
  const binDir = path.join(tmpDir, 'usr', 'bin')
  fs.mkdirSync(binDir, { recursive: true })

  const launcherScript = [
    '#!/bin/sh',
    `exec /opt/${PACKAGE_NAME}/desktop-calendar-todo "$@"`,
    '',
  ].join('\n')
  fs.writeFileSync(path.join(binDir, APP_NAME), launcherScript)
  fs.chmodSync(path.join(binDir, APP_NAME), 0o755)

  // .desktop 文件
  const appsDir = path.join(tmpDir, 'usr', 'share', 'applications')
  fs.mkdirSync(appsDir, { recursive: true })
  const desktopFile = [
    '[Desktop Entry]',
    `Name=${PACKAGE_NAME}`,
    `Comment=${DESCRIPTION}`,
    `Exec=/opt/${PACKAGE_NAME}/desktop-calendar-todo`,
    'Terminal=false',
    'Type=Application',
    'Categories=Office;Utility;',
    'StartupNotify=true',
    '',
  ].join('\n')
  fs.writeFileSync(path.join(appsDir, `${APP_NAME}.desktop`), desktopFile)

  const tarPath = path.join(RELEASE_DIR, `.deb-data-${label}.tar.gz`)
  const unixTmp = toUnixPath(tmpDir)
  const unixTar = toUnixPath(tarPath)
  execSync(`tar czf "${unixTar}" -C "${unixTmp}" .`, { stdio: 'pipe' })

  const buf = fs.readFileSync(tarPath)
  fs.unlinkSync(tarPath)
  fs.rmSync(tmpDir, { recursive: true, force: true })
  return buf
}

// 构建完整 .deb
function buildDeb(outputName, label) {
  console.log(`\n📦 构建 ${outputName}...`)

  const debianBinary = Buffer.from('2.0\n', 'ascii')
  const controlTar = buildControlArchive()
  const dataTar = buildDataArchive(label)

  const arContent = Buffer.concat([
    Buffer.from('!<arch>\n', 'ascii'),
    buildArEntry('debian-binary', debianBinary),
    buildArEntry('control.tar.gz', controlTar),
    buildArEntry('data.tar.gz', dataTar),
  ])

  const outputPath = path.join(RELEASE_DIR, outputName)
  fs.writeFileSync(outputPath, arContent)
  const sizeMB = (arContent.length / (1024 * 1024)).toFixed(1)
  console.log(`✅ ${outputName} (${sizeMB} MB)`)
}

// 主程序
console.log('🔧 开始构建 .deb 安装包...\n')

if (!fs.existsSync(UNPACKED_DIR)) {
  console.error('❌ 未找到 release/linux-unpacked 目录，请先运行 npm run pack:linux')
  process.exit(1)
}

buildDeb('desktop-calendar-todo_3.0.0_amd64.deb', 'linux')
buildDeb('desktop-calendar-todo_3.0.0_uos_amd64.deb', 'uos')
buildDeb('desktop-calendar-todo_3.0.0_kylin_amd64.deb', 'kylin')

console.log('\n🎉 所有 .deb 安装包构建完成!')
