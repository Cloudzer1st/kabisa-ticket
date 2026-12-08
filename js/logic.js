(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.KabisaLogic = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function formatRupiah(nominal) {
    const num = Number(nominal);
    if (!Number.isFinite(num) || num <= 0) return "GRATIS";
    const rounded = Math.round(num);
    return "Rp " + String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function normalizeWhatsApp(raw) {
    if (raw === null || raw === undefined) return "";
    let digits = String(raw).replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) {
      digits = "62" + digits.slice(1);
    } else if (digits.startsWith("8")) {
      digits = "62" + digits;
    }
    return digits;
  }

  function isValidWhatsApp(raw) {
    const normalized = normalizeWhatsApp(raw);
    return /^628\d{7,12}$/.test(normalized);
  }

  function generateKodeUnik(rng) {
    const rand = typeof rng === "function" ? rng() : Math.random();
    return 100 + Math.floor(rand * 900);
  }

  function calculateTotalBayar(hargaTiket, jumlah, kodeUnikAktif, kodeUnikValue) {
    const price = Number(hargaTiket);
    const qty = Math.floor(Number(jumlah));

    if (!Number.isFinite(qty) || qty < 1) {
      return { subtotal: 0, kodeUnik: 0, totalBayar: 0 };
    }
    if (!Number.isFinite(price) || price <= 0) {
      return { subtotal: 0, kodeUnik: 0, totalBayar: 0 };
    }

    const subtotal = Math.round(price) * qty;
    const unique =
      kodeUnikAktif && Number.isFinite(Number(kodeUnikValue)) && Number(kodeUnikValue) > 0
        ? Math.floor(Number(kodeUnikValue))
        : 0;

    return {
      subtotal: subtotal,
      kodeUnik: unique,
      totalBayar: subtotal + unique
    };
  }

  function validateOrderInput(input, limits) {
    const data = input || {};
    const cfg = limits || {};
    const maxPerTx = Math.max(1, Math.floor(Number(cfg.maksPerTransaksi) || 5));

    const nama = String(data.nama || "").trim();
    const whatsapp = normalizeWhatsApp(data.whatsapp || "");
    const jumlah = Number(data.jumlah);
    const namaPengirim = String(data.namaPengirim || "").trim();
    const hasBukti = Boolean(data.hasBukti);

    const errors = {};

    if (nama.length < 2) {
      errors.nama = "Nama lengkap wajib diisi (minimal 2 karakter).";
    }

    if (!isValidWhatsApp(whatsapp)) {
      errors.whatsapp = "Nomor WhatsApp tidak valid (contoh: 081234567890).";
    }

    if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > maxPerTx) {
      errors.jumlah = "Jumlah tiket harus antara 1 sampai " + maxPerTx + ".";
    }

    if (namaPengirim.length < 2) {
      errors.namaPengirim = "Nama pemilik rekening pengirim wajib diisi.";
    }

    if (!hasBukti) {
      errors.bukti = "Foto bukti pembayaran wajib diunggah.";
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      normalized: {
        nama: nama,
        whatsapp: whatsapp,
        jumlah: Number.isInteger(jumlah) ? jumlah : 0,
        namaPengirim: namaPengirim
      }
    };
  }

  function extractTicketId(raw) {
    if (!raw) return "";
    const text = String(raw).trim();
    if (!text) return "";

    const queryMatch = text.match(/[?&]id=([0-9a-f-]{36})/i);
    if (queryMatch && queryMatch[1]) {
      return queryMatch[1].toLowerCase();
    }

    const uuidMatch = text.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    if (uuidMatch && uuidMatch[1]) {
      return uuidMatch[1].toLowerCase();
    }

    return text.toLowerCase();
  }

  function isValidUuid(raw) {
    const id = String(raw || "").trim().toLowerCase();
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
  }

  function formatTicketCode(uuid) {
    const clean = String(uuid || "").trim();
    return clean ? clean.slice(0, 8).toUpperCase() : "--------";
  }

  function shouldShowTicketQr(status) {
    return String(status || "").trim().toUpperCase() === "VALID";
  }

  function filterOrders(orders, statusFilter, query) {
    const list = Array.isArray(orders) ? orders : [];
    const targetStatus = String(statusFilter || "ALL").trim().toUpperCase();
    const q = String(query || "").trim().toLowerCase();

    return list.filter(function (item) {
      const st = String((item && item.status) || "PENDING").trim().toUpperCase();
      if (targetStatus !== "ALL" && st !== targetStatus) return false;
      if (!q) return true;

      const haystack = [item.nama, item.whatsapp, item.nama_pengirim, item.uuid]
        .map(function (v) {
          return String(v || "").toLowerCase();
        })
        .join(" ");

      return haystack.indexOf(q) !== -1;
    });
  }

  function computeAdminStats(pembelianRows, scansRows, kuotaTotal) {
    const orders = Array.isArray(pembelianRows) ? pembelianRows : [];
    const scans = Array.isArray(scansRows) ? scansRows : [];
    const quota = Math.max(0, Math.floor(Number(kuotaTotal) || 700));

    let countPending = 0;
    let countValid = 0;
    let countRejected = 0;
    let tiketPending = 0;
    let tiketValid = 0;
    let tiketRejected = 0;
    let estimasiPemasukanValid = 0;

    for (let i = 0; i < orders.length; i++) {
      const o = orders[i] || {};
      const st = String(o.status || "PENDING").trim().toUpperCase();
      const qty = Math.max(0, Math.floor(Number(o.jumlah) || 0));
      const bayar = Math.max(0, Number(o.total_bayar) || 0);

      if (st === "VALID") {
        countValid++;
        tiketValid += qty;
        estimasiPemasukanValid += bayar;
      } else if (st === "REJECTED") {
        countRejected++;
        tiketRejected += qty;
      } else {
        countPending++;
        tiketPending += qty;
      }
    }

    let totalPengunjungMasuk = 0;
    let flaggedScans = 0;
    const scansPerWindow = {};

    for (let j = 0; j < scans.length; j++) {
      const sc = scans[j] || {};
      const count = Math.max(0, Math.floor(Number(sc.count) || 0));
      const flag = String(sc.flag || "").trim();
      const wid = String(sc.window_id || "UNKNOWN").trim() || "UNKNOWN";

      if (flag && flag.toUpperCase() !== "OK") {
        flaggedScans++;
      } else {
        totalPengunjungMasuk += count;
        scansPerWindow[wid] = (scansPerWindow[wid] || 0) + count;
      }
    }

    const kuotaTerpakai = tiketPending + tiketValid;
    return {
      totalTransaksi: orders.length,
      countPending: countPending,
      countValid: countValid,
      countRejected: countRejected,
      tiketPending: tiketPending,
      tiketValid: tiketValid,
      tiketRejected: tiketRejected,
      kuotaTotal: quota,
      kuotaTerpakai: kuotaTerpakai,
      sisaKuota: Math.max(0, quota - kuotaTerpakai),
      estimasiPemasukanValid: estimasiPemasukanValid,
      totalScanEvents: scans.length,
      totalPengunjungMasuk: totalPengunjungMasuk,
      flaggedScans: flaggedScans,
      scansPerWindow: scansPerWindow
    };
  }

  function validatePinFormat(pin) {
    return /^\d{4,8}$/.test(String(pin || "").trim());
  }

  function validateGateWindow(win) {
    const w = win || {};
    const id = String(w.window_id || "").trim();
    const label = String(w.label || "").trim();
    const startIso = String(w.start_iso || "").trim();
    const endIso = String(w.end_iso || "").trim();

    if (!id) return { valid: false, error: "ID jendela wajib diisi." };
    if (!label) return { valid: false, error: "Label jendela wajib diisi." };

    const startMs = Date.parse(startIso);
    const endMs = Date.parse(endIso);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      return { valid: false, error: "Format waktu ISO tidak valid." };
    }
    if (startMs >= endMs) {
      return { valid: false, error: "Waktu mulai harus lebih awal daripada waktu akhir." };
    }
    return { valid: true, error: "" };
  }

  function buildPanitiaWaUrl(whatsapp, nama, status, linkTiket, catatan) {
    const wa = normalizeWhatsApp(whatsapp);
    if (!wa) return "";

    const st = String(status || "PENDING").trim().toUpperCase();
    const buyerName = String(nama || "").trim() || "Kak";
    let text = "";

    if (st === "VALID") {
      text =
        "Halo " +
        buyerName +
        ", tiket UNJUK KABISA VOL 2 Anda sudah VALID. Buka tiket QR Anda di: " +
        String(linkTiket || "");
    } else if (st === "REJECTED") {
      text =
        "Halo " +
        buyerName +
        ", mohon maaf verifikasi tiket UNJUK KABISA VOL 2 Anda belum disetujui." +
        (catatan ? " Catatan: " + catatan : "");
    } else {
      text =
        "Halo " +
        buyerName +
        ", pesanan tiket UNJUK KABISA VOL 2 Anda sedang kami proses. Cek statusnya di: " +
        String(linkTiket || "");
    }

    return "https://wa.me/" + wa + "?text=" + encodeURIComponent(text);
  }

  // SHA-256 murni untuk verifikasi PIN offline di semua browser & Node.js
  function toUtf8Bytes(str) {
    const s = String(str || "");
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(s);
    }
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function sha256Hex(str) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];

    const bytes = Array.from(toUtf8Bytes(str));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);

    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff);
    bytes.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);

    const w = new Array(64);
    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] =
          ((bytes[offset + i * 4] << 24) |
            (bytes[offset + i * 4 + 1] << 16) |
            (bytes[offset + i * 4 + 2] << 8) |
            bytes[offset + i * 4 + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = H[0], b = H[1], c = H[2], d = H[3];
      let e = H[4], f = H[5], g = H[6], h = H[7];

      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    return H.map(function (val) {
      return ("00000000" + val.toString(16)).slice(-8);
    }).join("");
  }

  function getCorrectedNowMs(clientNowMs, serverOffsetMs) {
    return Number(clientNowMs) + (Number(serverOffsetMs) || 0);
  }

  // Terbuka hanya di dalam jendela: awal termasuk (<=), akhir tidak (<)
  function findActiveWindow(windows, nowMs) {
    const list = Array.isArray(windows) ? windows : [];
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (!w) continue;
      const startMs = Date.parse(w.start_iso);
      const endMs = Date.parse(w.end_iso);
      if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
        if (startMs <= nowMs && nowMs < endMs) {
          return w;
        }
      }
    }
    return null;
  }

  function getNextWindow(windows, nowMs) {
    const list = Array.isArray(windows) ? windows : [];
    let best = null;
    let bestStart = Infinity;
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (!w) continue;
      const startMs = Date.parse(w.start_iso);
      if (Number.isFinite(startMs) && startMs > nowMs && startMs < bestStart) {
        bestStart = startMs;
        best = w;
      }
    }
    return best;
  }

  // Kuota tiap tiket dihitung per jendela, mulai dari nol di jendela berikutnya
  function getTicketQuotaInWindow(ticket, scans, windowId) {
    const total = Math.max(0, Math.floor(Number(ticket && ticket.jumlah) || 0));
    const list = Array.isArray(scans) ? scans : [];
    const uuid = String((ticket && ticket.uuid) || "").toLowerCase();
    let used = 0;

    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s) continue;
      if (String(s.uuid || "").toLowerCase() === uuid && String(s.window_id || "") === String(windowId || "")) {
        used += Math.max(0, Math.floor(Number(s.count) || 0));
      }
    }

    return {
      total: total,
      used: used,
      remaining: Math.max(0, total - used)
    };
  }

  function evaluateGateScan(rawQr, pack, localScans, nowMs) {
    const clean = String(rawQr || "").trim();
    if (!isValidUuid(clean) || clean !== clean.toLowerCase()) {
      return {
        ok: false,
        code: "INVALID_QR",
        reason: "QR tidak valid (harus berisi UUID polos huruf kecil)."
      };
    }

    const p = pack || {};
    const activeWin = findActiveWindow(p.windows, nowMs);
    if (!activeWin) {
      return {
        ok: false,
        code: "GATE_CLOSED",
        reason: "Gerbang sedang tutup di luar jendela waktu masuk."
      };
    }

    const tickets = Array.isArray(p.tickets) ? p.tickets : [];
    let matched = null;
    for (let i = 0; i < tickets.length; i++) {
      if (String((tickets[i] && tickets[i].uuid) || "").toLowerCase() === clean) {
        matched = tickets[i];
        break;
      }
    }

    if (!matched) {
      return {
        ok: false,
        code: "NOT_VALID_TICKET",
        reason: "Tiket tidak terdaftar atau belum berstatus VALID."
      };
    }

    const quota = getTicketQuotaInWindow(matched, localScans, activeWin.window_id);
    if (quota.remaining <= 0) {
      return {
        ok: false,
        code: "QUOTA_EXHAUSTED",
        reason: "Kuota tiket ini sudah habis di jendela " + activeWin.label + ".",
        ticket: matched,
        window: activeWin,
        quota: quota
      };
    }

    return {
      ok: true,
      code: quota.remaining === 1 ? "AUTO_ADMIT" : "SELECT_COUNT",
      ticket: matched,
      window: activeWin,
      quota: quota
    };
  }

  return {
    formatRupiah: formatRupiah,
    normalizeWhatsApp: normalizeWhatsApp,
    isValidWhatsApp: isValidWhatsApp,
    generateKodeUnik: generateKodeUnik,
    calculateTotalBayar: calculateTotalBayar,
    validateOrderInput: validateOrderInput,
    extractTicketId: extractTicketId,
    isValidUuid: isValidUuid,
    formatTicketCode: formatTicketCode,
    shouldShowTicketQr: shouldShowTicketQr,
    filterOrders: filterOrders,
    computeAdminStats: computeAdminStats,
    validatePinFormat: validatePinFormat,
    validateGateWindow: validateGateWindow,
    buildPanitiaWaUrl: buildPanitiaWaUrl,
    sha256Hex: sha256Hex,
    getCorrectedNowMs: getCorrectedNowMs,
    findActiveWindow: findActiveWindow,
    getNextWindow: getNextWindow,
    getTicketQuotaInWindow: getTicketQuotaInWindow,
    evaluateGateScan: evaluateGateScan
  };
});