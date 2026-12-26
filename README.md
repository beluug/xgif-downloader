# X GIF & Video Downloader

**Save public X media as MP4 or GIF — on the web and Android.**

[Open the web app](https://beluug.GitHub.io/xgif-downloader/) · [简体中文](README.zh-CN.md)

A lightweight, open-source tool for public X (Twitter) posts. The static web app lives in `docs/`; the native Android app lives in `app/`.

## Features

- Download the highest-bitrate MP4 or save a looping GIF with three quality presets.
- Save original images, convert a local MP4 to GIF, and share from X to the Android app.
- Built-in Chinese / English interface switch on both Web and Android (auto-detects browser/system language and remembers your choice).
- GIF conversion runs locally; public metadata services are used to resolve post links.

## Quick start

1. Open the web app and paste a public X post URL (use the top-right `EN` / `中文` button to switch interface language anytime).
2. Choose the media scope and GIF preset, then select **Save as GIF** (`保存为 GIF`) or **Download Video MP4** (`直接下视频 MP4`).
3. For a local video, choose **MP4 to GIF** (`本地 MP4 转 GIF`) and select a file.

## Build Android

Install JDK 17, Android SDK (API 35), and Gradle 8.11+. Set the SDK path in `local.properties`, then run `gradle assembleRelease` from the project root.
The release output is in `app/build/outputs/apk/release/`.

## Deploy your own web app

Push a fork to GitHub. In Settings → Pages, choose Deploy from a branch, `main` and `/docs`, then save. GitHub publishes the site after the build completes.

## License & credits

This project uses the MIT + NO CLAUDE License (MITNC-1.0). See [LICENSE](LICENSE) for the terms.
GIF encoding uses gifsenc on the web and FFmpeg/ffmpeg-kit-min on Android. Metadata sources include FxTwitter, VxTwitter, and X Syndication.

