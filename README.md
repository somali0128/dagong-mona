# 打工Mona桌宠

小猫 Mona 坐在屏幕角落的键盘后面陪你打工（Clack-Clack 画风）：你敲键盘，她就伸出前爪一下一下按她的小键盘；你动鼠标，就伸出爪子按住鼠标跟着动；对着麦克风说话，她也会跟着张嘴。

## 下载安装

到 [Releases](https://github.com/somali0128/dagong-mona/releases/latest) 下载 `DagongMona-*-Windows-x64-setup.exe`，双击安装（Windows 10 / 11，64 位）。

## 发布新版本

改好 `package.json` 里的 `version` 并推送，然后任选一种方式触发 GitHub Actions，它会在 Windows 上打包并发布到 Releases（tag 自动按版本号创建）：

- 网页：Actions → Build & Release (Windows) → Run workflow
- 命令行：`gh workflow run release.yml`，或推一个 `v版本号` 的 tag

## 本地开发

需要 [Node.js](https://nodejs.org/) 20+：

```powershell
npm install
npm start        # 直接运行
npm run dist     # 本地打包，安装包在 dist\
```

## 功能

- 键盘同步：左右手按键位轮流敲击，按下的键会下沉，并冒出键名气泡
- 鼠标同步：身体左倾，左手握住鼠标跟着光标移动；点击时鼠标按键会按下；眼睛会看向光标
- 待机：呼吸起伏、尾巴摆动、头顶呆毛晃动、眨眼、耳朵偶尔抖一下；眼睛和整张脸会跟着光标转，打字时低头看键盘
- 隐私模式：只显示双手轻拍，不显示键名和键位
- 右键桌宠或点托盘图标：显示/隐藏、设置、暂停/恢复、隐私模式、完全穿透、退出
- 设置：语言、大小、现实镜像、减少动态、显示桌宠、工作/视频模式、始终置顶、鼠标穿透、直播背景、找回桌宠、键盘布局、按键气泡、键帽刻字、茶轴键盘音、鼠标点击音、开机自启、检查更新
- 按住桌宠可以拖动位置；透明区域的点击会穿透到后面的窗口

## 目录

```
src/main.js          主进程：窗口、托盘、菜单、全局键鼠监听、拖动、设置
src/winwatch.js      工作/视频模式：用 PowerShell 检测前台全屏应用
src/store.js         设置读写（%APPDATA%\打工Mona桌宠\settings.json）
src/config.js        GitHub 仓库地址（关于页链接、检查更新都用它）
src/pet/loader.js    加载形象与动画引擎
src/pet/cat/rig.js   Mona 的 SVG 形象
src/pet/cat/pet.js   动画引擎
src/pet/keyboard.js  迷你键盘布局与键码映射
src/pet/sound.js     茶轴 / 鼠标点击音效（实时合成，无音频文件）
src/settings/        设置窗口
src/shared/i18n.js   中英文文案
tools/               预览截图、生成图标的脚本（开发用）
```

## 检查更新

设置里的「检查更新」读取本仓库 Releases 的最新版本（`src/config.js` 里的 `GITHUB_REPO`），仓库需要是公开的。

## 已知限制

- 安装包没有代码签名，首次运行 Windows 可能提示“未知发布者”，点「更多信息 → 仍要运行」。
- 游戏独占全屏时桌宠无法显示在游戏上方（窗口化 / 无边框全屏不受影响）。
- 以管理员身份运行的程序在前台时，Windows 不允许普通程序监听它的键鼠输入，桌宠会暂时不动；设置里开启「管理员模式」即可。
