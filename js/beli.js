(function () {
  "use strict";

  const Logic = window.KabisaLogic;

  const elOrderEventName = document.getElementById("orderEventName");
  const elClosedBanner = document.getElementById("closedBanner");
  const elClosedBannerText = document.getElementById("closedBannerText");
  const elPaymentInfoCard = document.getElementById("paymentInfoCard");
  const elExtraInstruction = document.getElementById("extraInstruction");
  const elRekNumber = document.getElementById("rekNumber");
  const elCopyRekBtn = document.getElementById("copyRekBtn");

  const elForm = document.getElementById("orderForm");
  const elNama = document.getElementById("nama");
  const elWhatsapp = document.getElementById("whatsapp");
  const elJumlah = document.getElementById("jumlah");
  const elQtyMinus = document.getElementById("qtyMinus");
  const elQtyPlus = document.getElementById("qtyPlus");
  const elQtyHint = document.getElementById("qtyHint");
  const elNamaPengirim = document.getElementById("namaPengirim");
  const elBuktiFile = document.getElementById("buktiFile");
  const elUploadDropzone = document.getElementById("uploadDropzone");
  const elPreviewWrap = document.getElementById("previewWrap");
  const elBuktiPreview = document.getElementById("buktiPreview");
  const elBuktiFileName = document.getElementById("buktiFileName");
  const elResetFileBtn = document.getElementById("resetFileBtn");

  const elSummaryUnitPrice = document.getElementById("summaryUnitPrice");
  const elSummaryUniqueRow = document.getElementById("summaryUniqueRow");
  const elSummaryTotal = document.getElementById("summaryTotal");

  const elErrNama = document.getElementById("errNama");
  const elErrWhatsapp = document.getElementById("errWhatsapp");
  const elErrJumlah = document.getElementById("errJumlah");
  const elErrNamaPengirim = document.getElementById("errNamaPengirim");
  const elErrBukti = document.getElementById("errBukti");
  const elSubmitErrorBox = document.getElementById("submitErrorBox");
  const elSubmitBtn = document.getElementById("submitBtn");
  const elSubmitBtnText = document.getElementById("submitBtnText");

  const elSuccessCard = document.getElementById("successCard");
  const elResUuid = document.getElementById("resUuid");
  const elResNama = document.getElementById("resNama");
  const elResWa = document.getElementById("resWa");
  const elResJumlah = document.getElementById("resJumlah");
  const elResPengirim = document.getElementById("resPengirim");
  const elResTotal = document.getElementById("resTotal");
  const elOpenTicketLink = document.getElementById("openTicketLink");
  const elCopyTicketLinkBtn = document.getElementById("copyTicketLinkBtn");
  const elWaPanitiaLink = document.getElementById("waPanitiaLink");

  const state = {
    hargaTiket: 0,
    maksPerTransaksi: 5,
    kodeUnikAktif: false,
    buktiBase64: "",
    buktiMime: "",
    buktiName: "",
    isSubmitting: false,
    ticketUrl: ""
  };

  function getSessionId() {
    const key = "kabisa_session_id";
    try {
      let existing = window.sessionStorage.getItem(key);
      if (!existing) {
        existing = "sess_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        window.sessionStorage.setItem(key, existing);
      }
      return existing;
    } catch (_e) {
      return "sess_" + Date.now().toString(36);
    }
  }

  function parseBoolean(val, fallback) {
    if (typeof val === "boolean") return val;
    if (typeof val === "string") {
      const norm = val.trim().toLowerCase();
      if (norm === "true" || norm === "1" || norm === "ya") return true;
      if (norm === "false" || norm === "0" || norm === "tidak") return false;
    }
    return fallback;
  }

  function updateSummary() {
    const qty = Math.max(1, Math.min(state.maksPerTransaksi, Math.floor(Number(elJumlah.value) || 1)));
    const calc = Logic.calculateTotalBayar(state.hargaTiket, qty, false, 0);

    if (elSummaryUnitPrice) {
      elSummaryUnitPrice.textContent = Logic.formatRupiah(state.hargaTiket);
    }

    if (elSummaryUniqueRow) {
      if (state.hargaTiket > 0 && state.kodeUnikAktif) {
        elSummaryUniqueRow.classList.remove("is-hidden");
      } else {
        elSummaryUniqueRow.classList.add("is-hidden");
      }
    }

    if (elSummaryTotal) {
      if (state.hargaTiket > 0 && state.kodeUnikAktif) {
        elSummaryTotal.textContent = Logic.formatRupiah(calc.subtotal) + " + Kode Unik";
      } else {
        elSummaryTotal.textContent = Logic.formatRupiah(calc.totalBayar);
      }
    }
  }

  function clearFieldErrors() {
    elErrNama.textContent = "";
    elErrWhatsapp.textContent = "";
    elErrJumlah.textContent = "";
    elErrNamaPengirim.textContent = "";
    elErrBukti.textContent = "";
    elSubmitErrorBox.textContent = "";
    elSubmitErrorBox.classList.add("is-hidden");
  }

  function showClosed(msg) {
    elForm.classList.add("is-hidden");
    elPaymentInfoCard.classList.add("is-hidden");
    elClosedBanner.classList.remove("is-hidden");
    if (msg) elClosedBannerText.textContent = msg;
  }

  function applyConfig(payload) {
    const s = payload.settings || payload;

    if (s.event_name && elOrderEventName) {
      elOrderEventName.textContent = String(s.event_name).toUpperCase();
    }

    if (s.harga_tiket !== undefined && s.harga_tiket !== "") {
      const parsedPrice = Number(s.harga_tiket);
      if (Number.isFinite(parsedPrice) && parsedPrice >= 0) {
        state.hargaTiket = parsedPrice;
      }
    }

    if (s.maks_per_transaksi !== undefined && s.maks_per_transaksi !== "") {
      const parsedMax = Math.floor(Number(s.maks_per_transaksi));
      if (Number.isFinite(parsedMax) && parsedMax >= 1) {
        state.maksPerTransaksi = parsedMax;
        elJumlah.max = String(parsedMax);
        elQtyHint.textContent = "Maksimal " + parsedMax + " tiket per transaksi.";
      }
    }

    state.kodeUnikAktif = parseBoolean(s.kode_unik_aktif, false);

    if (s.instruksi_bayar && String(s.instruksi_bayar).trim() !== "") {
      elExtraInstruction.textContent = String(s.instruksi_bayar);
      elExtraInstruction.classList.remove("is-hidden");
    }

    if (s.wa_panitia && elWaPanitiaLink) {
      const waDigits = Logic.normalizeWhatsApp(s.wa_panitia);
      if (waDigits) {
        elWaPanitiaLink.href = "https://wa.me/" + waDigits;
        elWaPanitiaLink.classList.remove("is-hidden");
      }
    }

    const isOpen = parseBoolean(s.penjualan_buka, true);
    const closeMs = s.penjualan_tutup_iso ? Date.parse(String(s.penjualan_tutup_iso)) : NaN;
    const isPastClose = Number.isFinite(closeMs) && Date.now() >= closeMs;
    const remaining =
      payload.sisa_kuota !== undefined
        ? Number(payload.sisa_kuota)
        : s.sisa_kuota !== undefined
        ? Number(s.sisa_kuota)
        : null;
    const isSoldOut = remaining !== null && Number.isFinite(remaining) && remaining <= 0;

    if (!isOpen) {
      showClosed("Pendaftaran tiket sedang ditutup oleh panitia.");
    } else if (isPastClose) {
      showClosed("Batas waktu pemesanan tiket telah berakhir.");
    } else if (isSoldOut) {
      showClosed("Kuota tiket sudah terpenuhi.");
    }

    updateSummary();
  }

  async function loadConfig() {
    updateSummary();

    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(function () {
      controller.abort();
    }, 8000);

    try {
      const sep = API_URL.includes("?") ? "&" : "?";
      const res = await fetch(API_URL.trim() + sep + "action=config", {
        method: "GET",
        signal: controller.signal
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) {
        applyConfig(data);
      }
    } catch (_err) {
      // Tetap izinkan form berjalan dengan konfigurasi bawaan jika koneksi lambat
    } finally {
      window.clearTimeout(timer);
    }
  }

  // Kompresi gambar ke JPEG max 1200px agar unggahan cepat & ringan di Apps Script
  function compressImageToBase64(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("File harus berupa gambar (JPG, PNG, atau WEBP)."));
        return;
      }

      if (file.size > 12 * 1024 * 1024) {
        reject(new Error("Ukuran foto maksimal 12 MB."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Gagal membaca file gambar."));
      };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("File gambar tidak valid atau rusak."));
        };
        img.onload = function () {
          const maxDim = 1200;
          let targetW = img.width;
          let targetH = img.height;

          if (targetW > maxDim || targetH > maxDim) {
            if (targetW >= targetH) {
              targetH = Math.round((targetH * maxDim) / targetW);
              targetW = maxDim;
            } else {
              targetW = Math.round((targetW * maxDim) / targetH);
              targetH = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
          const base64 = dataUrl.split(",")[1] || "";

          resolve({
            dataUrl: dataUrl,
            base64: base64,
            mime: "image/jpeg",
            name: (file.name || "bukti").replace(/\.[^.]+$/, "") + ".jpg"
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function resetSelectedFile() {
    state.buktiBase64 = "";
    state.buktiMime = "";
    state.buktiName = "";
    elBuktiFile.value = "";
    elBuktiPreview.removeAttribute("src");
    elPreviewWrap.classList.add("is-hidden");
    elUploadDropzone.classList.remove("is-hidden");
  }

  function copyText(text, btn, defaultLabel) {
    function markCopied() {
      btn.textContent = "TERSALIN ✓";
      window.setTimeout(function () {
        btn.textContent = defaultLabel;
      }, 2000);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        markCopied();
      } finally {
        document.body.removeChild(ta);
      }
    }
  }

  function setSubmitting(loading) {
    state.isSubmitting = loading;
    elSubmitBtn.disabled = loading;
    elSubmitBtnText.textContent = loading
      ? "MENGIRIM DATA & FOTO..."
      : "KIRIM PEMESANAN & BUKTI BAYAR";
  }

  // Event Listeners
  elCopyRekBtn.addEventListener("click", function () {
    copyText(elRekNumber.textContent.trim(), elCopyRekBtn, "SALIN NO. REK");
  });

  elQtyMinus.addEventListener("click", function () {
    const val = Math.max(1, (Math.floor(Number(elJumlah.value)) || 1) - 1);
    elJumlah.value = String(val);
    updateSummary();
  });

  elQtyPlus.addEventListener("click", function () {
    const val = Math.min(state.maksPerTransaksi, (Math.floor(Number(elJumlah.value)) || 1) + 1);
    elJumlah.value = String(val);
    updateSummary();
  });

  elJumlah.addEventListener("input", updateSummary);

  elBuktiFile.addEventListener("change", async function () {
    elErrBukti.textContent = "";
    const file = elBuktiFile.files && elBuktiFile.files[0];
    if (!file) {
      resetSelectedFile();
      return;
    }

    try {
      const result = await compressImageToBase64(file);
      state.buktiBase64 = result.base64;
      state.buktiMime = result.mime;
      state.buktiName = result.name;
      elBuktiPreview.src = result.dataUrl;
      elBuktiFileName.textContent = result.name;
      elPreviewWrap.classList.remove("is-hidden");
      elUploadDropzone.classList.add("is-hidden");
    } catch (err) {
      resetSelectedFile();
      elErrBukti.textContent = err.message || "Gagal memproses foto bukti pembayaran.";
    }
  });

  elResetFileBtn.addEventListener("click", resetSelectedFile);

  elCopyTicketLinkBtn.addEventListener("click", function () {
    if (state.ticketUrl) {
      copyText(state.ticketUrl, elCopyTicketLinkBtn, "SALIN LINK TIKET");
    }
  });

  elForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (state.isSubmitting) return;

    clearFieldErrors();

    const validation = Logic.validateOrderInput(
      {
        nama: elNama.value,
        whatsapp: elWhatsapp.value,
        jumlah: elJumlah.value,
        namaPengirim: elNamaPengirim.value,
        hasBukti: Boolean(state.buktiBase64)
      },
      { maksPerTransaksi: state.maksPerTransaksi }
    );

    if (!validation.valid) {
      if (validation.errors.nama) elErrNama.textContent = validation.errors.nama;
      if (validation.errors.whatsapp) elErrWhatsapp.textContent = validation.errors.whatsapp;
      if (validation.errors.jumlah) elErrJumlah.textContent = validation.errors.jumlah;
      if (validation.errors.namaPengirim) elErrNamaPengirim.textContent = validation.errors.namaPengirim;
      if (validation.errors.bukti) elErrBukti.textContent = validation.errors.bukti;
      return;
    }

    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      elSubmitErrorBox.textContent =
        "API_URL di js/config.js belum diisi. Hubungkan dengan URL Web App Google Apps Script terlebih dahulu.";
      elSubmitErrorBox.classList.remove("is-hidden");
      return;
    }

    setSubmitting(true);

    try {
      const originBase = window.location.origin && window.location.origin !== "null"
        ? window.location.origin
        : "";

      const payload = {
        action: "submit",
        session_id: getSessionId(),
        nama: validation.normalized.nama,
        whatsapp: validation.normalized.whatsapp,
        jumlah: validation.normalized.jumlah,
        nama_pengirim: validation.normalized.namaPengirim,
        buktiBase64: state.buktiBase64,
        buktiMime: state.buktiMime,
        buktiName: state.buktiName,
        siteOrigin: originBase
      };

      const sep = API_URL.includes("?") ? "&" : "?";
      const response = await fetch(API_URL.trim() + sep + "action=submit", {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
      });

      const resJson = await response.json();
      if (!resJson || !resJson.ok) {
        throw new Error((resJson && resJson.error) || "Pemesanan gagal dikirim. Silakan coba lagi.");
      }

      const ticketRel = "tiket.html?id=" + encodeURIComponent(resJson.uuid);
      state.ticketUrl = originBase ? originBase + "/" + ticketRel : ticketRel;

      elResUuid.textContent = resJson.uuid;
      elResNama.textContent = validation.normalized.nama;
      elResWa.textContent = validation.normalized.whatsapp;
      elResJumlah.textContent = validation.normalized.jumlah + " Tiket";
      elResPengirim.textContent = validation.normalized.namaPengirim;
      elResTotal.textContent = Logic.formatRupiah(resJson.totalBayar);
      elOpenTicketLink.href = ticketRel;

      elForm.classList.add("is-hidden");
      elPaymentInfoCard.classList.add("is-hidden");
      elSuccessCard.classList.remove("is-hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      elSubmitErrorBox.textContent =
        err.message || "Terjadi gangguan jaringan saat mengirim data. Periksa koneksi Anda.";
      elSubmitErrorBox.classList.remove("is-hidden");
    } finally {
      setSubmitting(false);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadConfig);
  } else {
    loadConfig();
  }
})();