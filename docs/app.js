import { GIFEncoder, quantize, applyPalette } from "./vendor/gifenc.esm.js";

const I18N = {
  zh: {
    pageTitle: "X GIF & 视频下载器 · 纯本地浏览器工具",
    appTitle: "X GIF & 视频下载器",
    appSubtitle: "100% 浏览器本地处理 · 零服务器中转",
    localMp4Btn: "本地 MP4 转 GIF",
    langSwitchText: "EN",
    langSwitchTitle: "Switch to English",
    inputLabel: "粘贴 X / Twitter 公开帖子链接",
    pasteBtn: "粘贴剪贴板",
    clearTitle: "清空",
    btnSaveGif: "保存为 GIF",
    btnDownloadVideo: "直接下视频 MP4",
    btnCancel: "取消当前任务",
    heroHint:
      "「直接下视频 MP4」秒存最高码率原视频，不转码；「保存为 GIF」在你的浏览器本地将视频转成循环 .gif 动图（原图帖子会自动保存原图）。",
    scopeLabel: "下载范围",
    scopeFollow: "跟随链接",
    scopeAll: "全部媒体",
    presetLabel: "GIF 画质档位",
    presetHigh: "高画质 · 原宽 20fps",
    presetBalanced: "均衡推荐 · 480p 15fps",
    presetCompact: "轻量表情 · 320p 12fps",
    presetHighShort: "高画质",
    presetBalancedShort: "均衡推荐",
    presetCompactShort: "轻量表情",
    keepMp4Title: "转 GIF 时同时保存原始 MP4",
    keepMp4Desc: "开启后点击「保存为 GIF」会同时下载原视频与 GIF",
    resultsTitle: "处理结果与预览",
    footerMain:
      "本工具为开源非官方第三方工具，与 X Corp. 无任何关联；所有下载与 GIF 转码均在你的浏览器本地完成，不会上传任何文件。",
    footerSub:
      "仅限用于个人学习与保存公开内容，请尊重原作者版权并遵守平台服务条款 · GIF 编码基于 MIT 开源库 gifenc",
    localModalTitle: "本地 MP4 / 视频转 GIF",
    localModalDesc:
      "选择或拖入手机/电脑里的视频文件，使用当前画质档位在浏览器本地离线转成 GIF（不会上传到任何服务器）。",
    dropzoneText: "点击选择视频文件，或拖拽到此处",
    dropzoneSub: "支持 MP4 / WebM / MOV（建议 30 秒内短视频）",
    errEmptyUrl: "请先粘贴 X / Twitter 帖子链接",
    errInvalidUrl: "无法识别有效的 X / Twitter 帖子链接，请确认链接中包含 status/数字ID",
    errClipboard: "浏览器未授予剪贴板读取权限，请直接在输入框长按 / Ctrl+V 粘贴。",
    errResolve: (detail) =>
      `解析失败：未找到公开媒体或网络不可达。请确认帖子为公开状态，且当前网络可访问 X / 海外接口。\n(${detail})`,
    errMediaDownload: (code) => `媒体下载失败 (HTTP ${code})`,
    errDecodeVideo: "浏览器无法解码该视频文件",
    errSeekVideo: "视频逐帧定位失败",
    errGeneric: "处理失败，请重试",
    errLocalFailed: "本地视频转码失败",
    statusParsing: (id) => `正在解析帖子 #${id}...`,
    statusDownloadingPhoto: (prefix) => `${prefix}正在下载原图...`,
    statusDownloadingMp4: (prefix) => `${prefix}正在下载高清原始 MP4...`,
    statusEncodingGif: (prefix, preset) => `${prefix}正在浏览器本地转码 GIF（${preset}）...`,
    statusLocalEncoding: (preset) => `正在本地转码 GIF（${preset}）...`,
    statusDone: "完成！文件已触发浏览器下载，也可以在下方预览或再次保存。",
    statusLocalDone: "本地视频转换完成！已触发下载。",
    statusCanceled: "已取消当前任务",
    metaSource: (author, source) => `@${author} · 来源 ${source}`,
    tagPhoto: "原图",
    tagGifSourceMp4: "动图原视频 MP4",
    tagVideoMp4: "高清视频 MP4",
    tagLocalGif: (preset) => `本地视频转 GIF (${preset})`,
    btnResaveGif: "保存 GIF",
    btnResaveMp4: "保存 MP4",
    btnResavePhoto: "保存原图",
    btnConvertThisToGif: "顺手转为 GIF",
  },
  en: {
    pageTitle: "X GIF & Video Downloader · 100% Local Browser Tool",
    appTitle: "X GIF & Video Downloader",
    appSubtitle: "100% In-Browser Processing · Zero Server Relay",
    localMp4Btn: "MP4 to GIF",
    langSwitchText: "中文",
    langSwitchTitle: "切换到中文",
    inputLabel: "Paste a public X / Twitter post link",
    pasteBtn: "Paste",
    clearTitle: "Clear",
    btnSaveGif: "Save as GIF",
    btnDownloadVideo: "Download Video MP4",
    btnCancel: "Cancel Task",
    heroHint:
      '"Download Video MP4" saves the highest-bitrate original MP4 directly without transcoding; "Save as GIF" converts videos into looping .gif locally in your browser (photo posts save original images).',
    scopeLabel: "Download Scope",
    scopeFollow: "Follow Link",
    scopeAll: "All Media",
    presetLabel: "GIF Quality Preset",
    presetHigh: "High · Orig 20fps",
    presetBalanced: "Balanced · 480p 15fps",
    presetCompact: "Compact · 320p 12fps",
    presetHighShort: "High",
    presetBalancedShort: "Balanced",
    presetCompactShort: "Compact",
    keepMp4Title: "Also keep original MP4 when saving GIF",
    keepMp4Desc: 'Downloads both the raw MP4 and converted GIF when clicking "Save as GIF"',
    resultsTitle: "Results & Preview",
    footerMain:
      "Unofficial open-source third-party tool, not affiliated with X Corp. All downloads and GIF conversions run locally in your browser with zero uploads.",
    footerSub:
      "For personal and lawful use with publicly accessible posts only. Respect creators' rights and platform terms · Powered by MIT-licensed gifenc",
    localModalTitle: "Local MP4 / Video to GIF",
    localModalDesc:
      "Pick or drop a local video from your device to convert it into a GIF offline in your browser using the current quality preset.",
    dropzoneText: "Click to choose a video file, or drag & drop here",
    dropzoneSub: "Supports MP4 / WebM / MOV (clips under 30s recommended)",
    errEmptyUrl: "Please paste an X / Twitter post link first",
    errInvalidUrl: "Could not recognize a valid X / Twitter post URL (missing status/<id>)",
    errClipboard: "Clipboard permission denied. Please paste manually with Ctrl+V or long-press.",
    errResolve: (detail) =>
      `Failed to resolve post: no public media found or network unreachable. Make sure the post is public and accessible.\n(${detail})`,
    errMediaDownload: (code) => `Media download failed (HTTP ${code})`,
    errDecodeVideo: "Browser could not decode this video file",
    errSeekVideo: "Failed while seeking video frames",
    errGeneric: "Processing failed. Please try again.",
    errLocalFailed: "Local video conversion failed",
    statusParsing: (id) => `Resolving post #${id}...`,
    statusDownloadingPhoto: (prefix) => `${prefix}Downloading original image...`,
    statusDownloadingMp4: (prefix) => `${prefix}Downloading HD MP4...`,
    statusEncodingGif: (prefix, preset) => `${prefix}Encoding GIF locally (${preset})...`,
    statusLocalEncoding: (preset) => `Encoding GIF locally (${preset})...`,
    statusDone: "Done! Download started. You can preview or re-download below.",
    statusLocalDone: "Local video converted! Download started.",
    statusCanceled: "Task canceled",
    metaSource: (author, source) => `@${author} · via ${source}`,
    tagPhoto: "Original Image",
    tagGifSourceMp4: "GIF Source MP4",
    tagVideoMp4: "HD Video MP4",
    tagLocalGif: (preset) => `Local Video to GIF (${preset})`,
    btnResaveGif: "Save GIF",
    btnResaveMp4: "Save MP4",
    btnResavePhoto: "Save Image",
    btnConvertThisToGif: "Convert to GIF",
  },
};

const PRESETS = {
  high: { nameKey: "presetHighShort", maxWidth: 0, fps: 20 },
  balanced: { nameKey: "presetBalancedShort", maxWidth: 480, fps: 15 },
  compact: { nameKey: "presetCompactShort", maxWidth: 320, fps: 12 },
};

function detectInitialLang() {
  const saved = localStorage.getItem("xgif_lang");
  if (saved === "zh" || saved === "en") return saved;
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

const state = {
  lang: detectInitialLang(),
  scope: "follow",
  preset: "balanced",
  busy: false,
  abortController: null,
  objectUrls: [],
};

function t() {
  return I18N[state.lang] || I18N.zh;
}

const el = {
  urlInput: document.getElementById("urlInput"),
  clearBtn: document.getElementById("clearBtn"),
  pasteBtn: document.getElementById("pasteBtn"),
  langToggleBtn: document.getElementById("langToggleBtn"),
  btnDownloadGif: document.getElementById("btnDownloadGif"),
  btnDownloadVideo: document.getElementById("btnDownloadVideo"),
  actionRow: document.getElementById("actionRow"),
  btnCancel: document.getElementById("btnCancel"),
  progressBox: document.getElementById("progressBox"),
  statusText: document.getElementById("statusText"),
  percentText: document.getElementById("percentText"),
  progressFill: document.getElementById("progressFill"),
  errorBox: document.getElementById("errorBox"),
  scopeChips: document.getElementById("scopeChips"),
  presetChips: document.getElementById("presetChips"),
  keepMp4Toggle: document.getElementById("keepMp4Toggle"),
  resultsSection: document.getElementById("resultsSection"),
  tweetMeta: document.getElementById("tweetMeta"),
  resultsList: document.getElementById("resultsList"),
  openLocalBtn: document.getElementById("openLocalBtn"),
  closeLocalBtn: document.getElementById("closeLocalBtn"),
  localDialog: document.getElementById("localDialog"),
  dropzone: document.getElementById("dropzone"),
  localFileInput: document.getElementById("localFileInput"),
};

function applyLanguage() {
  const dict = t();
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.title = dict.pageTitle;
  el.langToggleBtn.textContent = dict.langSwitchText;
  el.langToggleBtn.title = dict.langSwitchTitle;
  el.clearBtn.title = dict.clearTitle;

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    if (key && typeof dict[key] === "string") {
      node.textContent = dict[key];
    }
  });
}

// ---------------- Link Parsing ----------------
const STATUS_REGEX =
  /https?:\/\/(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com|fixvx\.com)\/(?:[^/\s]+\/status|i\/status|i\/web\/status)\/(\d+)(?:\/(?:photo|video)\/(\d+))?/i;

function parseTweetLink(raw) {
  const text = (raw || "").trim();
  const match = text.match(STATUS_REGEX);
  if (match) {
    return {
      tweetId: match[1],
      mediaIndex: match[2] ? parseInt(match[2], 10) : null,
    };
  }
  if (/^\d{10,22}$/.test(text)) {
    return { tweetId: text, mediaIndex: null };
  }
  return null;
}

// ---------------- Tweet Media Resolution (Dual Provider) ----------------
async function resolveTweet(tweetId, signal) {
  const errors = [];

  try {
    const res = await fetchFromFxTwitter(tweetId, signal);
    if (res) return res;
  } catch (err) {
    if (err.name === "AbortError") throw err;
    errors.push(`FxTwitter: ${err.message}`);
  }

  try {
    const res = await fetchFromVxTwitter(tweetId, signal);
    if (res) return res;
  } catch (err) {
    if (err.name === "AbortError") throw err;
    errors.push(`VxTwitter: ${err.message}`);
  }

  throw new Error(t().errResolve(errors.join(" | ")));
}

function pickBestMp4(formats) {
  if (!Array.isArray(formats)) return null;
  let bestUrl = null;
  let bestBitrate = -1;
  for (const f of formats) {
    const url = f?.url || "";
    const container = (f?.container || "").toLowerCase();
    if (!url) continue;
    if (container === "m3u8" || url.toLowerCase().includes(".m3u8")) continue;
    if (container !== "mp4" && !url.toLowerCase().includes(".mp4")) continue;
    const bitrate = Number(f?.bitrate || 0);
    if (bitrate >= bestBitrate) {
      bestBitrate = bitrate;
      bestUrl = url;
    }
  }
  return bestUrl;
}

async function fetchFromFxTwitter(tweetId, signal) {
  const r = await fetch(`https://api.fxtwitter.com/i/status/${tweetId}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  const tweet = data?.tweet;
  if (!tweet) return null;

  const mediaObj = tweet.media || tweet.quote?.media;
  if (!mediaObj) return null;

  const rawItems =
    Array.isArray(mediaObj.all) && mediaObj.all.length
      ? mediaObj.all
      : [...(mediaObj.videos || []), ...(mediaObj.photos || [])];

  const media = [];
  for (const m of rawItems) {
    const rawType = (m.type || "").toLowerCase();
    const type =
      rawType === "gif" || rawType === "animated_gif"
        ? "gif"
        : rawType === "video"
        ? "video"
        : rawType === "photo" || rawType === "image"
        ? "photo"
        : null;
    if (!type) continue;

    const url = type === "photo" ? m.url : pickBestMp4(m.formats) || m.url;
    if (!url) continue;

    media.push({
      index: media.length + 1,
      type,
      url,
      thumbnailUrl: m.thumbnail_url || (type === "photo" ? url : null),
      width: m.width || 0,
      height: m.height || 0,
      duration: m.duration || null,
    });
  }

  if (!media.length) return null;
  return {
    tweetId,
    authorName: tweet.author?.name || "X User",
    authorHandle: tweet.author?.screen_name || "",
    text: tweet.text || "",
    media,
    source: "FxTwitter",
  };
}

async function fetchFromVxTwitter(tweetId, signal) {
  const r = await fetch(`https://api.vxtwitter.com/i/status/${tweetId}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  const ext = data?.media_extended;
  if (!Array.isArray(ext) || !ext.length) return null;

  const media = [];
  for (const m of ext) {
    const rawType = (m.type || "").toLowerCase();
    const type =
      rawType === "gif" || rawType === "animated_gif"
        ? "gif"
        : rawType === "video"
        ? "video"
        : rawType === "image" || rawType === "photo"
        ? "photo"
        : null;
    if (!type || !m.url) continue;

    media.push({
      index: media.length + 1,
      type,
      url: m.url,
      thumbnailUrl: m.thumbnail_url || (type === "photo" ? m.url : null),
      width: m.size?.width || 0,
      height: m.size?.height || 0,
      duration: m.duration_millis ? m.duration_millis / 1000 : null,
    });
  }

  if (!media.length) return null;
  return {
    tweetId,
    authorName: data.user_name || "X User",
    authorHandle: data.user_screen_name || "",
    text: data.text || "",
    media,
    source: "VxTwitter",
  };
}

// ---------------- Streaming Fetch with Progress ----------------
async function fetchBlobWithProgress(url, signal, onProgress) {
  const resp = await fetch(url, { signal, mode: "cors" });
  if (!resp.ok) throw new Error(t().errMediaDownload(resp.status));

  const total = Number(resp.headers.get("content-length") || 0);
  if (!resp.body || !resp.body.getReader) {
    const blob = await resp.blob();
    onProgress(1);
    return blob;
  }

  const reader = resp.body.getReader();
  const chunks = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    if (total > 0) {
      onProgress(Math.min(1, loaded / total));
    }
  }
  onProgress(1);
  return new Blob(chunks, {
    type: resp.headers.get("content-type") || "application/octet-stream",
  });
}

// ---------------- Browser Local MP4 -> GIF Encoder (gifenc) ----------------
async function convertVideoBlobToGif(videoBlob, presetKey, signal, onProgress) {
  const preset = PRESETS[presetKey] || PRESETS.balanced;
  const videoUrl = URL.createObjectURL(videoBlob);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = videoUrl;

  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error(t().errDecodeVideo));
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 3;
    const srcW = video.videoWidth || 480;
    const srcH = video.videoHeight || 270;

    let outW = srcW;
    let outH = srcH;
    if (preset.maxWidth > 0 && srcW > preset.maxWidth) {
      outW = preset.maxWidth;
      outH = Math.max(2, Math.round((srcH * outW) / srcW));
    }

    const maxSec = Math.min(duration, 30);
    const fps = preset.fps;
    const frameInterval = 1 / fps;
    const delayMs = Math.round(1000 / fps);
    const totalFrames = Math.max(1, Math.floor(maxSec * fps));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const gif = GIFEncoder();

    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }

      const targetTime = Math.min(maxSec - 0.001, i * frameInterval);
      await seekVideo(video, targetTime);

      ctx.drawImage(video, 0, 0, outW, outH);
      const { data } = ctx.getImageData(0, 0, outW, outH);
      const palette = quantize(data, 256, { format: "rgb565" });
      const index = applyPalette(data, palette, "rgb565");

      gif.writeFrame(index, outW, outH, {
        palette,
        delay: delayMs,
        repeat: 0,
      });

      onProgress((i + 1) / totalFrames);

      if (i % 2 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    gif.finish();
    return new Blob([gif.bytesView()], { type: "image/gif" });
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(videoUrl);
  }
}

function seekVideo(video, timeSec) {
  return new Promise((resolve, reject) => {
    if (Math.abs(video.currentTime - timeSec) < 0.001 && video.readyState >= 2) {
      requestAnimationFrame(() => resolve());
      return;
    }
    const onSeeked = () => {
      cleanup();
      requestAnimationFrame(() => resolve());
    };
    const onError = () => {
      cleanup();
      reject(new Error(t().errSeekVideo));
    };
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = timeSec;
  });
}

// ---------------- UI Helpers ----------------
function setBusy(busy) {
  state.busy = busy;
  el.btnDownloadGif.disabled = busy;
  el.btnDownloadVideo.disabled = busy;
  el.pasteBtn.disabled = busy;
  el.openLocalBtn.disabled = busy;
  el.actionRow.hidden = busy;
  el.btnCancel.hidden = !busy;
}

function showProgress(text, ratio) {
  el.progressBox.hidden = false;
  el.statusText.textContent = text;
  const pct = Math.max(0, Math.min(100, Math.round((ratio || 0) * 100)));
  el.percentText.textContent = `${pct}%`;
  el.progressFill.style.width = `${pct}%`;
}

function showError(msg) {
  if (!msg) {
    el.errorBox.hidden = true;
    el.errorBox.textContent = "";
    return;
  }
  el.errorBox.hidden = false;
  el.errorBox.textContent = msg;
}

function clearResults() {
  for (const u of state.objectUrls) URL.revokeObjectURL(u);
  state.objectUrls = [];
  el.resultsList.innerHTML = "";
  el.resultsSection.hidden = true;
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function formatSize(bytes) {
  if (!bytes) return "0 B";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function appendResultCard({ title, fileName, blob, mimeType, allowConvertToGif = false }) {
  const dict = t();
  el.resultsSection.hidden = false;
  const objectUrl = URL.createObjectURL(blob);
  state.objectUrls.push(objectUrl);

  const card = document.createElement("div");
  card.className = "result-card";

  if (mimeType.startsWith("video/")) {
    const vid = document.createElement("video");
    vid.className = "media-preview";
    vid.src = objectUrl;
    vid.controls = true;
    vid.loop = true;
    vid.playsInline = true;
    card.appendChild(vid);
  } else {
    const img = document.createElement("img");
    img.className = "media-preview";
    img.src = objectUrl;
    img.alt = fileName;
    card.appendChild(img);
  }

  const info = document.createElement("div");
  info.className = "result-info";
  info.innerHTML = `
    <div>
      <div class="result-title"></div>
      <div class="result-sub"></div>
    </div>
  `;
  info.querySelector(".result-title").textContent = title;
  info.querySelector(".result-sub").textContent = `${fileName} · ${formatSize(blob.size)}`;

  const actions = document.createElement("div");
  actions.className = "result-actions";

  const dlBtn = document.createElement("button");
  dlBtn.type = "button";
  dlBtn.className = "btn btn-primary";
  const dlKey =
    mimeType === "image/gif"
      ? "btnResaveGif"
      : mimeType.startsWith("video/")
      ? "btnResaveMp4"
      : "btnResavePhoto";
  dlBtn.setAttribute("data-i18n", dlKey);
  dlBtn.textContent = dict[dlKey];
  dlBtn.addEventListener("click", () => triggerDownload(blob, fileName));
  actions.appendChild(dlBtn);

  if (allowConvertToGif && mimeType.startsWith("video/")) {
    const convBtn = document.createElement("button");
    convBtn.type = "button";
    convBtn.className = "btn btn-secondary";
    convBtn.setAttribute("data-i18n", "btnConvertThisToGif");
    convBtn.textContent = dict.btnConvertThisToGif;
    convBtn.addEventListener("click", () =>
      runLocalVideoConvert(blob, fileName.replace(/\.mp4$/i, ""))
    );
    actions.appendChild(convBtn);
  }

  info.appendChild(actions);
  card.appendChild(info);
  el.resultsList.prepend(card);
}

// ---------------- Main Flows ----------------
async function runTweetFlow(mode) {
  const dict = t();
  const raw = el.urlInput.value.trim();
  if (!raw) {
    showError(dict.errEmptyUrl);
    return;
  }

  const parsed = parseTweetLink(raw);
  if (!parsed) {
    showError(dict.errInvalidUrl);
    return;
  }

  clearResults();
  showError("");
  const controller = new AbortController();
  state.abortController = controller;
  setBusy(true);

  try {
    showProgress(t().statusParsing(parsed.tweetId), 0.05);
    const tweet = await resolveTweet(parsed.tweetId, controller.signal);
    const authorLabel = tweet.authorHandle || tweet.authorName;
    el.tweetMeta.textContent = t().metaSource(authorLabel, tweet.source);

    const targets =
      state.scope === "follow" && parsed.mediaIndex != null
        ? [tweet.media[Math.max(0, Math.min(tweet.media.length - 1, parsed.mediaIndex - 1))]]
        : tweet.media;

    const keepMp4 = el.keepMp4Toggle.checked;
    const presetMeta = PRESETS[state.preset] || PRESETS.balanced;

    for (let i = 0; i < targets.length; i++) {
      const m = targets[i];
      const prefix = targets.length > 1 ? `[${i + 1}/${targets.length}] ` : "";
      const stamp = Date.now();
      const baseName = `xgif_${tweet.tweetId}_${m.index}_${stamp}`;

      if (m.type === "photo") {
        showProgress(t().statusDownloadingPhoto(prefix), 0.2);
        const blob = await fetchBlobWithProgress(m.url, controller.signal, (p) =>
          showProgress(t().statusDownloadingPhoto(prefix), p)
        );
        const ext = blob.type.includes("png") ? "png" : "jpg";
        const fileName = `${baseName}.${ext}`;
        triggerDownload(blob, fileName);
        appendResultCard({
          title: `@${authorLabel} · ${t().tagPhoto}`,
          fileName,
          blob,
          mimeType: blob.type || "image/jpeg",
        });
        continue;
      }

      const shouldConvertGif = mode === "gif";
      const shouldSaveMp4 = !shouldConvertGif || keepMp4;
      const dlWeight = shouldConvertGif ? 0.35 : 0.98;

      showProgress(t().statusDownloadingMp4(prefix), 0.08);
      const mp4Blob = await fetchBlobWithProgress(m.url, controller.signal, (p) =>
        showProgress(t().statusDownloadingMp4(prefix), p * dlWeight)
      );

      if (shouldSaveMp4) {
        const mp4Name = `${baseName}.mp4`;
        triggerDownload(mp4Blob, mp4Name);
        appendResultCard({
          title: `@${authorLabel} · ${m.type === "gif" ? t().tagGifSourceMp4 : t().tagVideoMp4}`,
          fileName: mp4Name,
          blob: mp4Blob,
          mimeType: "video/mp4",
          allowConvertToGif: !shouldConvertGif,
        });
      }

      if (shouldConvertGif) {
        const presetLabel = t()[presetMeta.nameKey];
        showProgress(t().statusEncodingGif(prefix, presetLabel), 0.35);
        const gifBlob = await convertVideoBlobToGif(
          mp4Blob,
          state.preset,
          controller.signal,
          (p) => showProgress(t().statusEncodingGif(prefix, presetLabel), 0.35 + p * 0.65)
        );
        const gifName = `${baseName}.gif`;
        triggerDownload(gifBlob, gifName);
        appendResultCard({
          title: `@${authorLabel} · GIF (${presetLabel})`,
          fileName: gifName,
          blob: gifBlob,
          mimeType: "image/gif",
        });
      }
    }

    showProgress(t().statusDone, 1);
  } catch (err) {
    if (err.name === "AbortError") {
      showProgress(t().statusCanceled, 0);
    } else {
      showError(err.message || t().errGeneric);
      el.progressBox.hidden = true;
    }
  } finally {
    setBusy(false);
    state.abortController = null;
  }
}

async function runLocalVideoConvert(fileOrBlob, baseLabel = "local_xgif") {
  if (state.busy) return;
  showError("");
  const controller = new AbortController();
  state.abortController = controller;
  setBusy(true);

  const presetMeta = PRESETS[state.preset] || PRESETS.balanced;
  const presetLabel = t()[presetMeta.nameKey];
  try {
    showProgress(t().statusLocalEncoding(presetLabel), 0.02);
    const gifBlob = await convertVideoBlobToGif(
      fileOrBlob,
      state.preset,
      controller.signal,
      (p) => showProgress(t().statusLocalEncoding(presetLabel), p)
    );
    const fileName = `${baseLabel}_${Date.now()}.gif`;
    triggerDownload(gifBlob, fileName);
    appendResultCard({
      title: t().tagLocalGif(presetLabel),
      fileName,
      blob: gifBlob,
      mimeType: "image/gif",
    });
    showProgress(t().statusLocalDone, 1);
  } catch (err) {
    if (err.name === "AbortError") {
      showProgress(t().statusCanceled, 0);
    } else {
      showError(err.message || t().errLocalFailed);
      el.progressBox.hidden = true;
    }
  } finally {
    setBusy(false);
    state.abortController = null;
  }
}

// ---------------- Event Bindings ----------------
el.langToggleBtn.addEventListener("click", () => {
  state.lang = state.lang === "zh" ? "en" : "zh";
  localStorage.setItem("xgif_lang", state.lang);
  applyLanguage();
});

el.urlInput.addEventListener("input", () => {
  el.clearBtn.hidden = !el.urlInput.value;
  showError("");
});

el.urlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !state.busy) {
    e.preventDefault();
    runTweetFlow("gif");
  }
});

el.clearBtn.addEventListener("click", () => {
  el.urlInput.value = "";
  el.clearBtn.hidden = true;
  el.urlInput.focus();
  showError("");
});

el.pasteBtn.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      el.urlInput.value = text.trim();
      el.clearBtn.hidden = false;
      showError("");
    }
  } catch {
    showError(t().errClipboard);
  }
});

el.btnDownloadGif.addEventListener("click", () => runTweetFlow("gif"));
el.btnDownloadVideo.addEventListener("click", () => runTweetFlow("video"));
el.btnCancel.addEventListener("click", () => state.abortController?.abort());

el.scopeChips.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-scope]");
  if (!btn || state.busy) return;
  state.scope = btn.dataset.scope;
  el.scopeChips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
});

el.presetChips.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-preset]");
  if (!btn || state.busy) return;
  state.preset = btn.dataset.preset;
  el.presetChips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
});

// Local MP4 modal
el.openLocalBtn.addEventListener("click", () => el.localDialog.showModal());
el.closeLocalBtn.addEventListener("click", () => el.localDialog.close());
el.localDialog.addEventListener("click", (e) => {
  if (e.target === el.localDialog) el.localDialog.close();
});

el.localFileInput.addEventListener("change", () => {
  const file = el.localFileInput.files?.[0];
  el.localFileInput.value = "";
  if (file) {
    el.localDialog.close();
    runLocalVideoConvert(file, file.name.replace(/\.[^.]+$/, ""));
  }
});

["dragenter", "dragover"].forEach((evt) => {
  el.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((evt) => {
  el.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.dropzone.classList.remove("dragover");
  });
});

el.dropzone.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) {
    el.localDialog.close();
    runLocalVideoConvert(file, file.name.replace(/\.[^.]+$/, ""));
  }
});

// Initialize language on load
applyLanguage();
