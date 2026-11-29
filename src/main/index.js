import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { promises as fs, existsSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

// 本地 JSON 数据文件路径（存放于系统的用户数据目录）
const shujuWenjianLujing = join(app.getPath('userData'), 'usy-data.json')

// 初始预置数据（首次启动时写入本地文件）
const chushiXiangmuShuju = []

// 注册系统底层IPC处理函数
function zhuceXitongIpc() {
  // 1. 调用windows原生文件夹选中窗口
  ipcMain.handle('dialog:selectFolder', async () => {
    console.log('-------------------1111111')
    const jieguo = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: '选择本地实训项目所在文件夹'
    })
    if (jieguo.canceled || !jieguo.filePaths.length) {
      console.log('+++++++++', '用户取消了文件夹选择')
      return
    }
    const xuanzhongLujing = jieguo.filePaths[0]
    console.log('---------', '用户选中文件夹路径：', xuanzhongLujing)
    return xuanzhongLujing
  })

  // 2. 唤起windows资源管理器打开指定目录
  ipcMain.handle('shell:openFolder', async (_, mubiaoLujing) => {
    // shell.openPath(mubiaoLujing)
    console.log('*-*-*-*-*', '主进程接收到唤起文件夹请求：', mubiaoLujing)
    if (!mubiaoLujing || mubiaoLujing === '待关联本地文件夹') {
      return { success: false, message: '尚未关联有效的本地项目文件夹路径！' }
    }
    try {
      const cuowuXinxi = await shell.openPath(mubiaoLujing)
      if (cuowuXinxi) {
        console.log('++++', '唤起文件夹失败：', cuowuXinxi)
        return { success: false, message: cuowuXinxi }
      }
      console.log('/-*-*-*-', '已成功在windows资源管理器中打开', mubiaoLujing)
      return { success: true }
    } catch (error) {
      console.log('++++', error)
      return { success: false, message: error.message }
    }
  })

  // 3. 从本地磁盘读取项目与JSON数据
  ipcMain.handle('data:load', async () => {
    console.log('++++++++++++++', shujuWenjianLujing)
    try {
      // 若本地文件不存在，自动创建并写入初始预置数据
      if (!existsSync(shujuWenjianLujing)) {
        console.log('-----', '本地数据文件尚不存在，创建并写入初始数据')
        const chushiJson = JSON.stringify(chushiXiangmuShuju, null, 2)
        await fs.writeFile(shujuWenjianLujing, chushiJson, 'utf-8')
        return chushiXiangmuShuju
      }
      // 文件已存在，读取并解析本地数据
      const neirong = await fs.readFile(shujuWenjianLujing, 'utf-8')
      return JSON.parse(neirong)
    } catch (error) {
      console.log('++++', error)
      return chushiXiangmuShuju
    }
  })

  // 4. 将最新的项目与任务数据保存到电脑上
  ipcMain.handle('data:save', async (_, xiangmuLiebiao) => {
    console.log('+++++++++++++++', shujuWenjianLujing)
    try {
      const shujuWb = JSON.stringify(xiangmuLiebiao, null, 2)
      await fs.writeFile(shujuWenjianLujing, shujuWb, 'utf-8')
      return { success: true }
    } catch (error) {
      console.log('++++', error)
      return { success: false, message: error.message }
    }
  })

  // 5. 无边框窗口的自定义标题栏控制（最小化 / 最大化切换 / 关闭 / 查询状态）
  const quChuangkou = (event) => BrowserWindow.fromWebContents(event.sender)

  ipcMain.handle('window:minimize', (event) => {
    quChuangkou(event)?.minimize()
  })

  ipcMain.handle('window:toggleMaximize', (event) => {
    const chuangku = quChuangkou(event)
    if (!chuangku) return false
    if (chuangku.isMaximized()) {
      chuangku.unmaximize()
      return false
    }
    chuangku.maximize()
    return true
  })

  ipcMain.handle('window:close', (event) => {
    quChuangkou(event)?.close()
  })

  ipcMain.handle('window:isMaximized', (event) => {
    return quChuangkou(event)?.isMaximized() ?? false
  })
}

function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    minWidth: 860,
    minHeight: 560,
    center: true,
    show: false,
    // 无边框窗口：系统标题栏去掉，由渲染进程自绘
    frame: false,
    // 不加 transparent：保持系统标准窗口，圆角/阴影/窗口动画都由 Windows 负责
    backgroundColor: '#f5f5f5',
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // 最大化状态变化时通知渲染进程，用于切换标题栏按钮图标
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window:maximized-change', true)
  })
  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window:maximized-change', false)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  zhuceXitongIpc()

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
