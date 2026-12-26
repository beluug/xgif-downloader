[English](README.md) | **简体中文**

[在线使用 Web 版](https://beluug.github.io/xgif-downloader/)

# X GIF & 视频下载器（Web 网页版 + Android 安卓版）

一个开源、轻量、**零服务器中转**的 X（Twitter）公开媒体保存工具，同时包含：

- **纯静态网页版（`docs/`）**：可直接免费托管到 **GitHub Pages**，免下载免安装，手机和电脑浏览器打开即用。
- **原生安卓版（`app/`）**：Kotlin + Jetpack Compose + 内置 FFmpeg 调色板转码，支持在 X App 内 **“分享 → X GIF”** 直达保存相册。

## 主要功能

- **一键「直接下视频 MP4」**：跳过转码，直接拉取最高码率原始 `.mp4`（支持普通视频与引用推文中的视频）。
- **一键「保存为 GIF」**：在设备本地（网页端使用 `gifenc`，安卓端使用 FFmpeg `palettegen + paletteuse`）将动图或视频转为循环 `.gif`，提供三档画质预设（高画质 / 均衡推荐 / 轻量表情）。
- **原图保存**：自动识别图片帖并保存原图。
- **本地 MP4 转 GIF**：无需联网上传，直接选择手机/电脑里的本地视频文件离线转为 GIF。
- **中英文界面一键切换**：网页版与安卓版均支持右上角 `EN` / `中文` 即时切换（自动跟随系统/浏览器语言并记住偏好）。
- **双源/三源容错解析**：依次尝试公开元数据接口（FxTwitter / VxTwitter / X Syndication），无需自建后端。

---

## 3 步免费发布到 GitHub Pages（获得免费 `github.io` 域名）

1. 在 GitHub 上新建一个**公开（Public）仓库**（例如 `xgif-downloader`），将本项目推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "Initial release: Web + Android X GIF & Video Downloader"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
2. 打开仓库页面的 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择：
   - **选项 A（最简单）**：选择 **Deploy from a branch** → Branch 选 **`main`**，目录选 **`/docs`** → 点 **Save**。
   - **选项 B（GitHub Actions 自动部署）**：选择 **GitHub Actions**，仓库内已内置 `.github/workflows/pages.yml`，每次推送自动上线。
4. 等待约 1 分钟，即可免费通过以下网址访问（无需购买域名或服务器）：
   ```text
   https://<你的用户名>.github.io/<你的仓库名>/
   ```

---

## 本地编译 Android APK

需要 JDK 17、Android SDK（API 35）和 Gradle 8.11+：

```bash
# 在项目根目录生成 local.properties 指定你的 Android SDK 路径后执行：
gradle assembleRelease
```

产物位于 `app/build/outputs/apk/release/app-release.apk`。

---

## 许可证与开源致谢

- **项目许可证**：本项目采用 **MIT + NO CLAUDE License (`MITNC-1.0`)**（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`），详见 [LICENSE](./LICENSE)（源自 [the-shop/mitnc](https://github.com/the-shop/mitnc)）。
- **非官方声明**：本项目为独立第三方工具，与 X Corp.（Twitter）无任何官方关联或背书。
- **合法使用**：本工具仅处理公开可访问链接，所有转码均在用户本地设备完成。请仅用于个人学习与合法用途，尊重原作者版权并遵守平台服务条款。
- **第三方开源组件**：
  - 网页版 GIF 编码：[gifenc](https://github.com/mattdesl/gifenc)（MIT License）
  - 安卓版音视频转码：[dev.ffmpegkit-maintained:ffmpeg-kit-min](https://repo1.maven.org/maven2/dev/ffmpegkit-maintained/ffmpeg-kit-min/) / [FFmpeg](https://ffmpeg.org/)（LGPL v3.0，以动态库形式链接）
  - 公开推文元数据接口致谢：[FixTweet (FxTwitter)](https://github.com/FixTweet/FxTwitter) 与 [BetterTwitFix (VxTwitter)](https://github.com/dylanpdx/BetterTwitFix)
