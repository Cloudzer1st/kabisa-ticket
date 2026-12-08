(function () {
  "use strict";

  const Logic = window.KabisaLogic;

  const LS_KEY = "kabisa_scanner_key";
  const LS_PACK = "kabisa_scanner_pack";
  const LS_SCANS = "kabisa_scanner_scans";
  const LS_DEVICE = "kabisa_scanner_device";

  const elSetupSection = document.getElementById("setupSection");
  const elPinSection = document.getElementById("pinSection");
  const elScannerSection = document.getElementById("scannerSection");
  const elLockBtn = document.getElementById("lockBtn");
  const elUnpairBtn = document.getElementById("unpairBtn");

  const elSetupForm = document.getElementById("setupForm");
  const elScannerKeyInput = document.getElementById("scannerKeyInput");
  const elToggleScannerKeyBtn = document.getElementById("toggleScannerKeyBtn");
  const elDeviceNameInput = document.getElementById("deviceNameInput");
  const elSetupError = document.getElementById("setupError");
  const elDownloadPackBtn = document.getElementById("downloadPackBtn");

  const elPinPackSummary = document.getElementById("pinPackSummary");
  const elPinLoginForm = document.getElementById("pinLoginForm");
  const elPinInput = document.getElementById("pinInput");
  const elPinError = document.getElementById("pinError");
  const elRedownloadFromPinBtn = document.getElementById("redownloadFromPinBtn");

  const elGateClockText = document.getElementById("gateClockText");
  const elWindowStatusBadge = document.getElementById("windowStatusBadge");
  const elPackInfoText = document.getElementById("packInfoText");
  const elUnsyncedCountText = document.getElementById("unsyncedCountText");
  const elSyncNowBtn = document.getElementById("syncNowBtn");
  const elSyncBtnCount = document.getElementById("syncBtnCount");
  const elRefreshPackBtn = document.getElementById("refreshPackBtn");
  const elScannerToast = document.getElementById("scannerToast");

  const elCamVideo = document.getElementById("camVideo");
  const elCamCanvas = document.getElementById("camCanvas");
  const elCamPlaceholder = document.getElementById("camPlaceholder");
  const elStartCamBtn = document.getElementById("startCamBtn");
  const elToggleCamBtn = document.getElementById("toggleCamBtn");

  const elScanResultBox = document.getElementById("scanResultBox");
  const elResBadge = document.getElementById("resBadge");
  const elResTitle = document.getElementById("resTitle");
  const elResDesc = document.getElementById("resDesc");
  const elClearResultBtn = document.getElementById("clearResultBtn");
  const elMultiAdmitBox = document.getElementById("multiAdmitBox");
  const elAdmitOneBtn = document.getElementById("admitOneBtn");
  const elAdmitAllBtn = document.getElementById("admitAllBtn");

  const elManualScanForm = document.getElementById("manualScanForm");
  const elManualUuidInput = document.getElementById("manualUuidInput");
  const elDeviceLabelBadge = document.getElementById("deviceLabelBadge");
  const elScanHistoryList = document.getElementById("scanHistoryList");

  const elCapsWarning = document.getElementById("capsWarning");

  const state = {
    scannerKey: "",
    deviceId: "",
    pack: null,
    scans: [],
    unlocked: false,
    stream: null,
    rafId: null,
    clockId: null,
    lastScannedRaw: "",
    lastScannedAt: 0,
    pendingChoice: null,
    toastTimer: null
  };

  function loadStored() {
    try {
      state.scannerKey = window.localStorage.getItem(LS_KEY) || "";
      state.deviceId =
        window.localStorage.getItem(LS_DEVICE) ||
        "GATE-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      window.localStorage.setItem(LS_DEVICE, state.deviceId);

      const rawPack = window.localStorage.getItem(LS_PACK);
      state.pack = rawPack ? JSON.parse(rawPack) : null;

      const rawScans = window.localStorage.getItem(LS_SCANS);
      state.scans = rawScans ? JSON.parse(rawScans) : [];
    } catch (_e) {
      state.pack = null;
      state.scans = [];
    }
  }

  function savePack(pack) {
    state.pack = pack;
    try {
      window.localStorage.setItem(LS_PACK, JSON.stringify(pack));
    } catch (_e) {}
  }

  function saveScans() {
    try {
      window.localStorage.setItem(LS_SCANS, JSON.stringify(state.scans));
    } catch (_e) {}
  }

  function showToast(msg, isError) {
    window.clearTimeout(state.toastTimer);
    elScannerToast.textContent = msg;
    elScannerToast.classList.remove("is-hidden", "is-error");
    if (isError) elScannerToast.classList.add("is-error");
    state.toastTimer = window.setTimeout(function () {
      elScannerToast.classList.add("is-hidden");
    }, 4000);
  }

  function beep(success) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = success ? "sine" : "sawtooth";
      osc.frequency.value = success ? 880 : 210;
      gain.gain.value = 0.14;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (success ? 0.14 : 0.28));
    } catch (_e) {}
  }

  function formatGateClock(ms) {
    const d = new Date(ms);
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function updateGateClock() {
    if (!state.pack) return;
    const nowMs = Logic.getCorrectedNowMs(Date.now(), state.pack.serverOffsetMs);
    elGateClockText.textContent = formatGateClock(nowMs);

    const active = Logic.findActiveWindow(state.pack.windows, nowMs);
    if (active) {
      elWindowStatusBadge.className = "window-pill window-pill--open";
      elWindowStatusBadge.textContent = active.window_id + " · " + active.label + " (TERBUKA)";
    } else {
      const next = Logic.getNextWindow(state.pack.windows, nowMs);
      elWindowStatusBadge.className = "window-pill window-pill--closed";
      elWindowStatusBadge.textContent = next
        ? "TUTUP · Berikutnya: " + next.label
        : "GERBANG TUTUP";
    }
  }

  function updatePackAndSyncStats() {
    const ticketCount = state.pack && Array.isArray(state.pack.tickets) ? state.pack.tickets.length : 0;
    elPackInfoText.textContent = ticketCount + " tiket VALID siap offline";

    let unsynced = 0;
    for (let i = 0; i < state.scans.length; i++) {
      if (!state.scans[i].synced) unsynced++;
    }
    elUnsyncedCountText.textContent = unsynced + " scan belum sinkron";
    elSyncBtnCount.textContent = String(unsynced);
    elSyncNowBtn.disabled = unsynced === 0;
    elDeviceLabelBadge.textContent = state.deviceId;
  }

  function renderHistory() {
    elScanHistoryList.innerHTML = "";
    const recent = state.scans.slice(-12).reverse();
    if (!recent.length) {
      const p = document.createElement("p");
      p.className = "form-hint";
      p.textContent = "Belum ada tiket dipindai pada perangkat ini.";
      elScanHistoryList.appendChild(p);
      return;
    }

    recent.forEach(function (item) {
      const row = document.createElement("div");
      row.className = "history-row";

      const left = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = (item.nama || Logic.formatTicketCode(item.uuid)) + " (" + item.count + " org)";
      const sub = document.createElement("span");
      sub.textContent = item.window_id + " · " + formatGateClock(Date.parse(item.ts) || Date.now());
      left.appendChild(name);
      left.appendChild(sub);

      const tag = document.createElement("span");
      if (item.flag) {
        tag.className = "sync-tag sync-tag--flag";
        tag.textContent = item.flag;
      } else if (item.synced) {
        tag.className = "sync-tag sync-tag--ok";
        tag.textContent = "TERSIMPAN";
      } else {
        tag.className = "sync-tag sync-tag--wait";
        tag.textContent = "LOKAL";
      }

      row.appendChild(left);
      row.appendChild(tag);
      elScanHistoryList.appendChild(row);
    });
  }

  function showView(viewName) {
    elSetupSection.classList.toggle("is-hidden", viewName !== "setup");
    elPinSection.classList.toggle("is-hidden", viewName !== "pin");
    elScannerSection.classList.toggle("is-hidden", viewName !== "scanner");
    elLockBtn.classList.toggle("is-hidden", viewName !== "scanner");
    elUnpairBtn.classList.toggle("is-hidden", viewName === "setup");

    if (viewName !== "scanner") {
      stopCamera();
      window.clearInterval(state.clockId);
      state.clockId = null;
    } else {
      updateGateClock();
      updatePackAndSyncStats();
      renderHistory();
      if (!state.clockId) {
        state.clockId = window.setInterval(updateGateClock, 1000);
      }
    }
  }

  async function downloadPack(key) {
    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      throw new Error("API_URL di js/config.js belum diisi.");
    }

    const sep = API_URL.includes("?") ? "&" : "?";
    const url = API_URL.trim() + sep + "action=pack&key=" + encodeURIComponent(key);
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) throw new Error("Server mengembalikan status " + res.status);

    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error((data && data.error) || "Gagal mengunduh pack scanner.");
    }
    if (!data.pinHash) {
      throw new Error("PIN scanner belum diatur oleh admin (atur di Admin → Kunci & PIN).");
    }

    const clientNow = Date.now();
    const pack = {
      serverOffsetMs: (Number(data.serverTime) || clientNow) - clientNow,
      pinHash: String(data.pinHash),
      windows: Array.isArray(data.windows) ? data.windows : [],
      tickets: Array.isArray(data.tickets) ? data.tickets : [],
      downloadedAt: new Date().toISOString()
    };

    state.scannerKey = key;
    try {
      window.localStorage.setItem(LS_KEY, key);
    } catch (_e) {}
    savePack(pack);
    return pack;
  }

  function recordAdmit(ticket, win, count) {
    const scanId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "sc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);

    const nowMs = Logic.getCorrectedNowMs(Date.now(), state.pack.serverOffsetMs);
    state.scans.push({
      scan_id: scanId,
      ts: new Date(nowMs).toISOString(),
      device_id: state.deviceId,
      uuid: ticket.uuid,
      nama: ticket.nama,
      window_id: win.window_id,
      count: count,
      synced: false,
      flag: ""
    });
    saveScans();
    updatePackAndSyncStats();
    renderHistory();

    const updatedQuota = Logic.getTicketQuotaInWindow(ticket, state.scans, win.window_id);
    showResult({
      type: "ok",
      badge: "MASUK (" + count + " ORANG)",
      title: ticket.nama,
      desc:
        "Tercatat masuk di " +
        win.label +
        ". Terpakai " +
        updatedQuota.used +
        " dari " +
        updatedQuota.total +
        " kuota."
    });
    beep(true);
  }

  function showResult(opts) {
    elScanResultBox.classList.remove("is-hidden", "scan-result--error", "scan-result--choose");
    if (opts.type === "error") elScanResultBox.classList.add("scan-result--error");
    if (opts.type === "choose") elScanResultBox.classList.add("scan-result--choose");

    elResBadge.textContent = opts.badge;
    elResTitle.textContent = opts.title;
    elResDesc.textContent = opts.desc;

    if (opts.type === "choose" && state.pendingChoice) {
      elAdmitAllBtn.textContent = "MASUK SEMUA (" + state.pendingChoice.quota.remaining + ")";
      elMultiAdmitBox.classList.remove("is-hidden");
    } else {
      elMultiAdmitBox.classList.add("is-hidden");
    }
  }

  function processScannedText(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean || !state.pack) return;

    const nowMs = Logic.getCorrectedNowMs(Date.now(), state.pack.serverOffsetMs);
    const evalRes = Logic.evaluateGateScan(clean, state.pack, state.scans, nowMs);
    state.pendingChoice = null;

    if (!evalRes.ok) {
      showResult({
        type: "error",
        badge: "DITOLAK",
        title: evalRes.ticket ? evalRes.ticket.nama : "Tidak Dapat Masuk",
        desc: evalRes.reason
      });
      beep(false);
      return;
    }

    if (evalRes.code === "AUTO_ADMIT") {
      recordAdmit(evalRes.ticket, evalRes.window, 1);
      return;
    }

    state.pendingChoice = evalRes;
    showResult({
      type: "choose",
      badge: "PILIH JUMLAH",
      title: evalRes.ticket.nama,
      desc:
        "Sisa kuota di " +
        evalRes.window.label +
        ": " +
        evalRes.quota.remaining +
        " dari " +
        evalRes.quota.total +
        " tiket."
    });
    beep(true);
  }

  function scanLoop() {
    if (!state.stream) return;

    if (elCamVideo.readyState === elCamVideo.HAVE_ENOUGH_DATA && typeof window.jsQR === "function") {
      const w = elCamVideo.videoWidth;
      const h = elCamVideo.videoHeight;
      if (w > 0 && h > 0) {
        elCamCanvas.width = w;
        elCamCanvas.height = h;
        const ctx = elCamCanvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(elCamVideo, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const code = window.jsQR(imgData.data, w, h, { inversionAttempts: "dontInvert" });

        if (code && code.data) {
          const now = Date.now();
          if (code.data !== state.lastScannedRaw || now - state.lastScannedAt > 2500) {
            state.lastScannedRaw = code.data;
            state.lastScannedAt = now;
            processScannedText(code.data);
          }
        }
      }
    }

    state.rafId = window.requestAnimationFrame(scanLoop);
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Browser tidak mendukung akses kamera. Gunakan input manual UUID.", true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
      state.stream = stream;
      elCamVideo.srcObject = stream;
      await elCamVideo.play();
      elCamPlaceholder.classList.add("is-hidden");
      elToggleCamBtn.textContent = "HENTIKAN KAMERA";
      state.rafId = window.requestAnimationFrame(scanLoop);
    } catch (err) {
      showToast("Gagal membuka kamera: " + (err.message || "Izin ditolak"), true);
    }
  }

  function stopCamera() {
    if (state.rafId) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.stream) {
      state.stream.getTracks().forEach(function (t) {
        t.stop();
      });
      state.stream = null;
    }
    elCamVideo.srcObject = null;
    elCamPlaceholder.classList.remove("is-hidden");
    elToggleCamBtn.textContent = "NYALAKAN KAMERA";
  }

  async function syncScansToServer() {
    const unsynced = state.scans.filter(function (s) {
      return !s.synced;
    });
    if (!unsynced.length) {
      showToast("Semua data scan sudah tersinkronisasi.", false);
      return;
    }
    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      showToast("API_URL belum diisi di js/config.js.", true);
      return;
    }

    elSyncNowBtn.disabled = true;
    try {
      const sep = API_URL.includes("?") ? "&" : "?";
      const res = await fetch(API_URL.trim() + sep + "action=sync", {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "sync",
          key: state.scannerKey,
          device_id: state.deviceId,
          scans: unsynced.map(function (s) {
            return {
              scan_id: s.scan_id,
              ts: s.ts,
              device_id: s.device_id,
              uuid: s.uuid,
              window_id: s.window_id,
              count: s.count
            };
          })
        })
      });

      const data = await res.json();
      if (!data || !data.ok) {
        throw new Error((data && data.error) || "Gagal sinkronisasi.");
      }

      const acceptedSet = new Set(data.accepted || []);
      const flaggedMap = {};
      (data.flagged || []).forEach(function (f) {
        if (f && f.scan_id) flaggedMap[f.scan_id] = f.flag || "FLAGGED";
      });

      state.scans.forEach(function (s) {
        if (acceptedSet.has(s.scan_id)) {
          s.synced = true;
          s.flag = "";
        } else if (flaggedMap[s.scan_id]) {
          s.synced = true;
          s.flag = flaggedMap[s.scan_id];
        }
      });

      saveScans();
      updatePackAndSyncStats();
      renderHistory();
      showToast(
        "Sync selesai: " +
          (data.accepted || []).length +
          " diterima, " +
          (data.flagged || []).length +
          " ditandai.",
        false
      );
    } catch (err) {
      showToast("Gagal sync (mode offline tetap aman): " + err.message, true);
    } finally {
      updatePackAndSyncStats();
    }
  }

  // Event Listeners
  elToggleScannerKeyBtn.addEventListener("click", function () {
    const isPass = elScannerKeyInput.type === "password";
    elScannerKeyInput.type = isPass ? "text" : "password";
    elToggleScannerKeyBtn.textContent = isPass ? "TUTUP" : "LIHAT";
  });

  elSetupForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    elSetupError.classList.add("is-hidden");
    const key = elScannerKeyInput.value.trim();
    if (!key) return;

    const customDev = elDeviceNameInput.value.trim();
    if (customDev) {
      state.deviceId = customDev.toUpperCase();
      try {
        window.localStorage.setItem(LS_DEVICE, state.deviceId);
      } catch (_e) {}
    }

    elDownloadPackBtn.disabled = true;
    try {
      const pack = await downloadPack(key);
      elPinPackSummary.textContent =
        "Tersimpan " + pack.tickets.length + " tiket VALID & " + pack.windows.length + " jendela waktu.";
      showView("pin");
    } catch (err) {
      elSetupError.textContent = err.message;
      elSetupError.classList.remove("is-hidden");
    } finally {
      elDownloadPackBtn.disabled = false;
    }
  });

  elPinLoginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    elPinError.classList.add("is-hidden");
    if (!state.pack) return;

    const enteredHash = Logic.sha256Hex(elPinInput.value.trim());
    if (enteredHash !== state.pack.pinHash) {
      elPinError.textContent = "PIN salah. Coba lagi.";
      elPinError.classList.remove("is-hidden");
      elPinInput.value = "";
      return;
    }

    elPinInput.value = "";
    state.unlocked = true;
    showView("scanner");
  });

  elRedownloadFromPinBtn.addEventListener("click", async function () {
    if (!state.scannerKey) {
      showView("setup");
      return;
    }
    elPinError.classList.add("is-hidden");
    elRedownloadFromPinBtn.disabled = true;
    try {
      const pack = await downloadPack(state.scannerKey);
      elPinPackSummary.textContent =
        "Pack diperbarui: " + pack.tickets.length + " tiket VALID.";
    } catch (err) {
      elPinError.textContent = err.message;
      elPinError.classList.remove("is-hidden");
    } finally {
      elRedownloadFromPinBtn.disabled = false;
    }
  });

  elLockBtn.addEventListener("click", function () {
    state.unlocked = false;
    showView("pin");
  });

  elUnpairBtn.addEventListener("click", function () {
    if (!window.confirm("Keluarkan kunci & hapus pack offline di perangkat ini?")) return;
    stopCamera();
    state.scannerKey = "";
    state.pack = null;
    state.unlocked = false;
    try {
      window.localStorage.removeItem(LS_KEY);
      window.localStorage.removeItem(LS_PACK);
    } catch (_e) {}
    showView("setup");
  });

  elRefreshPackBtn.addEventListener("click", async function () {
    elRefreshPackBtn.disabled = true;
    try {
      const pack = await downloadPack(state.scannerKey);
      updateGateClock();
      updatePackAndSyncStats();
      showToast("Pack diperbarui (" + pack.tickets.length + " tiket VALID).", false);
    } catch (err) {
      showToast("Gagal memperbarui pack: " + err.message, true);
    } finally {
      elRefreshPackBtn.disabled = false;
    }
  });

  elSyncNowBtn.addEventListener("click", syncScansToServer);
  elStartCamBtn.addEventListener("click", startCamera);
  elToggleCamBtn.addEventListener("click", function () {
    if (state.stream) stopCamera();
    else startCamera();
  });

  elClearResultBtn.addEventListener("click", function () {
    state.pendingChoice = null;
    elScanResultBox.classList.add("is-hidden");
  });

  elAdmitOneBtn.addEventListener("click", function () {
    if (!state.pendingChoice) return;
    const choice = state.pendingChoice;
    state.pendingChoice = null;
    recordAdmit(choice.ticket, choice.window, 1);
  });

  elAdmitAllBtn.addEventListener("click", function () {
    if (!state.pendingChoice) return;
    const choice = state.pendingChoice;
    state.pendingChoice = null;
    recordAdmit(choice.ticket, choice.window, choice.quota.remaining);
  });

  elManualScanForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const val = elManualUuidInput.value.trim();
    if (!val) return;
    processScannedText(val);
    elManualUuidInput.value = "";
  });

  function boot() {
    loadStored();
    elDeviceNameInput.value = state.deviceId;
    if (state.pack && state.scannerKey) {
      elPinPackSummary.textContent =
        "Pack offline siap (" +
        (state.pack.tickets ? state.pack.tickets.length : 0) +
        " tiket VALID).";
      showView("pin");
    } else {
      showView("setup");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

// ========================================================================
  // Dukungan 2D Scanner Gun (HID Keyboard Wedge)
  // ========================================================================
  const gunBuffer = { text: "", lastKeyAt: 0, timer: null };

  function resetGunBuffer() {
    gunBuffer.text = "";
    gunBuffer.lastKeyAt = 0;
    if (gunBuffer.timer) {
      window.clearTimeout(gunBuffer.timer);
      gunBuffer.timer = null;
    }
  }

  document.addEventListener("keydown", function (e) {
    if (!state.unlocked) return;

    if (typeof e.getModifierState === "function" && elCapsWarning) {
      elCapsWarning.classList.toggle("is-hidden", !e.getModifierState("CapsLock"));
    }

    if (document.activeElement === elManualUuidInput) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const now = Date.now();
    // Reset jika jeda antar karakter > 200ms agar ketikan biasa tidak tercampur
    if (gunBuffer.lastKeyAt && now - gunBuffer.lastKeyAt > 200) {
      gunBuffer.text = "";
    }

    if (e.key === "Enter" || e.key === "Tab") {
      if (gunBuffer.text.length >= 8) {
        e.preventDefault();
        e.stopPropagation();
        const scanned = gunBuffer.text.trim();
        resetGunBuffer();
        processScannedText(scanned);
      } else {
        resetGunBuffer();
      }
      return;
    }

    if (e.key && e.key.length === 1) {
      gunBuffer.text += e.key;
      gunBuffer.lastKeyAt = now;
      if (gunBuffer.timer) window.clearTimeout(gunBuffer.timer);
      gunBuffer.timer = window.setTimeout(resetGunBuffer, 500);
    }
  });

  // Lepas fokus tombol setelah diklik supaya Enter dari scanner gun tidak menekan ulang tombol
  elScannerSection.addEventListener("click", function (e) {
    if (e.target && e.target.closest("button")) {
      window.setTimeout(function () {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") {
          document.activeElement.blur();
        }
      }, 50);
    }
  });

  // Daftarkan Service Worker agar /scanner/ tetap terbuka offline saat di-host di Vercel
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }

})();