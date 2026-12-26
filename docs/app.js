import { GIFEncoder, quantize, applyPalette } from "./vendor/gifenc.esm.js";

const PRESETS = {
  high: { label: "高画质", maxWidth: 0, fps: 20 },
  balanced: { label: "均衡推荐", maxWidth: 480, fps: 15 },
  compact: { label: "轻量表情", maxWidth: 320, fps: 12 },
};

const state = {
  scope: "follow",
  preset: "balanced",
  busy: false,
  abortController: null,
  objectUrls: [],
};

const el = {
  urlInput: document.getElementById("urlInput"),
  clearBtn: document.getElementById("clearBtn"),
  pasteBtn: document.getElementById("pasteBtn"),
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

  throw new Error(
    `解析失败：未找到公开媒体或网络不可达。请确认帖子为公开状态，且当前网络可访问 X / 海外接口。\n(${errors.join(" | ")})`
  );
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

  const rawItems = Array.isArray(mediaObj.all) && mediaObj.all.length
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

    const url =
      type === "photo"
        ? m.url
        : pickBestMp4(m.formats) || m.url;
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
  if (!resp.ok) throw new Error(`媒体下载失败 (HTTP ${resp.status})`);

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
      video.onerror = () => reject(new Error("浏览器无法解码该视频文件"));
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

    // Safety guard for very long videos in browser memory (cap at 30s)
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
        throw new DOMException("已取消", "AbortError");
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

      // Yield to keep progress bar & cancel button responsive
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
      reject(new Error("视频逐帧定位失败"));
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
  dlBtn.textContent = mimeType === "image/gif" ? "保存 GIF" : mimeType.startsWith("video/") ? "保存 MP4" : "保存原图";
  dlBtn.addEventListener("click", () => triggerDownload(blob, fileName));
  actions.appendChild(dlBtn);

  if (allowConvertToGif && mimeType.startsWith("video/")) {
    const convBtn = document.createElement("button");
    convBtn.type = "button";
    convBtn.className = "btn btn-secondary";
    convBtn.textContent = "顺手转为 GIF";
    convBtn.addEventListener("click", () => runLocalVideoConvert(blob, fileName.replace(/\.mp4$/i, "")));
    actions.appendChild(convBtn);
  }

  info.appendChild(actions);
  card.appendChild(info);
  el.resultsList.prepend(card);
}

// ---------------- Main Flows ----------------
async function runTweetFlow(mode) {
  const raw = el.urlInput.value.trim();
  if (!raw) {
    showError("请先粘贴 X / Twitter 帖子链接");
    return;
  }

  const parsed = parseTweetLink(raw);
  if (!parsed) {
    showError("无法识别有效的 X / Twitter 帖子链接，请确认链接中包含 status/数字ID");
    return;
  }

  clearResults();
  showError("");
  const controller = new AbortController();
  state.abortController = controller;
  setBusy(true);

  try {
    showProgress(`正在解析帖子 #${parsed.tweetId}...`, 0.05);
    const tweet = await resolveTweet(parsed.tweetId, controller.signal);
    el.tweetMeta.textContent = `@${tweet.authorHandle || tweet.authorName} · 来源 ${tweet.source}`;

    const targets =
      state.scope === "follow" && parsed.mediaIndex != null
        ? [tweet.media[Math.max(0, Math.min(tweet.media.length - 1, parsed.mediaIndex - 1))]]
        : tweet.media;

    const keepMp4 = el.keepMp4Toggle.checked;
    const presetInfo = PRESETS[state.preset] || PRESETS.balanced;

    for (let i = 0; i < targets.length; i++) {
      const m = targets[i];
      const prefix = targets.length > 1 ? `[${i + 1}/${targets.length}] ` : "";
      const stamp = Date.now();
      const baseName = `xgif_${tweet.tweetId}_${m.index}_${stamp}`;

      if (m.type === "photo") {
        showProgress(`${prefix}正在下载原图...`, 0.2);
        const blob = await fetchBlobWithProgress(m.url, controller.signal, (p) =>
          showProgress(`${prefix}正在下载原图...`, p)
        );
        const ext = blob.type.includes("png") ? "png" : "jpg";
        const fileName = `${baseName}.${ext}`;
        triggerDownload(blob, fileName);
        appendResultCard({
          title: `@${tweet.authorHandle || tweet.authorName} · 原图`,
          fileName,
          blob,
          mimeType: blob.type || "image/jpeg",
        });
        continue;
      }

      const shouldConvertGif = mode === "gif";
      const shouldSaveMp4 = !shouldConvertGif || keepMp4;
      const dlWeight = shouldConvertGif ? 0.35 : 0.98;

      showProgress(`${prefix}正在下载高清原始 MP4...`, 0.08);
      const mp4Blob = await fetchBlobWithProgress(m.url, controller.signal, (p) =>
        showProgress(`${prefix}正在下载高清原始 MP4...`, p * dlWeight)
      );

      if (shouldSaveMp4) {
        const mp4Name = `${baseName}.mp4`;
        triggerDownload(mp4Blob, mp4Name);
        appendResultCard({
          title: `@${tweet.authorHandle || tweet.authorName} · ${m.type === "gif" ? "动图原视频 MP4" : "高清视频 MP4"}`,
          fileName: mp4Name,
          blob: mp4Blob,
          mimeType: "video/mp4",
          allowConvertToGif: !shouldConvertGif,
        });
      }

      if (shouldConvertGif) {
        showProgress(`${prefix}正在浏览器本地转码 GIF（${presetInfo.label}）...`, 0.35);
        const gifBlob = await convertVideoBlobToGif(
          mp4Blob,
          state.preset,
          controller.signal,
          (p) => showProgress(`${prefix}正在浏览器本地转码 GIF（${presetInfo.label}）...`, 0.35 + p * 0.65)
        );
        const gifName = `${baseName}.gif`;
        triggerDownload(gifBlob, gifName);
        appendResultCard({
          title: `@${tweet.authorHandle || tweet.authorName} · GIF (${presetInfo.label})`,
          fileName: gifName,
          blob: gifBlob,
          mimeType: "image/gif",
        });
      }
    }

    showProgress("完成！文件已触发浏览器下载，也可以在下方预览或再次保存。", 1);
  } catch (err) {
    if (err.name === "AbortError") {
      showProgress("已取消当前任务", 0);
    } else {
      showError(err.message || "处理失败，请重试");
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

  const presetInfo = PRESETS[state.preset] || PRESETS.balanced;
  try {
    showProgress(`正在本地转码 GIF（${presetInfo.label}）...`, 0.02);
    const gifBlob = await convertVideoBlobToGif(
      fileOrBlob,
      state.preset,
      controller.signal,
      (p) => showProgress(`正在本地转码 GIF（${presetInfo.label}）...`, p)
    );
    const fileName = `${baseLabel}_${Date.now()}.gif`;
    triggerDownload(gifBlob, fileName);
    appendResultCard({
      title: `本地视频转 GIF (${presetInfo.label})`,
      fileName,
      blob: gifBlob,
      mimeType: "image/gif",
    });
    showProgress("本地视频转换完成！已触发下载。", 1);
  } catch (err) {
    if (err.name === "AbortError") {
      showProgress("已取消当前任务", 0);
    } else {
      showError(err.message || "本地视频转码失败");
      el.progressBox.hidden = true;
    }
  } finally {
    setBusy(false);
    state.abortController = null;
  }
}

// ---------------- Event Bindings ----------------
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
    showError("浏览器未授予剪贴板读取权限，请直接在输入框长按/Ctrl+V 粘贴。");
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
