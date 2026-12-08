(function () {
  "use strict";

  const stage = document.getElementById("earthquakeStage");
  const empFlash = document.getElementById("empFlash");
  const empRadialBlur = document.getElementById("empRadialBlur");
  const empCoreAura = document.getElementById("empCoreAura");
  const empAuraWave1 = document.getElementById("empAuraWave1");
  const empAuraWave2 = document.getElementById("empAuraWave2");
  const empAuraWave3 = document.getElementById("empAuraWave3");
  const empHakiBlurWave = document.getElementById("empHakiBlurWave");
  const heroLogoWrap = document.getElementById("heroLogoWrap");
  const splitR = document.querySelector(".hero__logo-split--r");
  const splitG = document.querySelector(".hero__logo-split--g");
  const heroSubtitle = document.getElementById("eventSubTitle");

  const elStatusBadge = document.getElementById("statusBadge");
  const elStatusBadgeText = document.getElementById("statusBadgeText");
  const elStatusNote = document.getElementById("statusNote");
  const elCtaBuyBtn = document.getElementById("ctaBuyBtn");

  const elInfoDate = document.getElementById("infoDate");
  const elInfoVenue = document.getElementById("infoVenue");
  const elInfoPrice = document.getElementById("infoPrice");
  const elInfoPriceSub = document.getElementById("infoPriceSub");
  const elInfoQuota = document.getElementById("infoQuota");
  const elInfoQuotaSub = document.getElementById("infoQuotaSub");
  const elWaPanitiaLink = document.getElementById("waPanitiaLink");


  function playEmpIntro() {
    if (typeof window.gsap === "undefined" || !stage) return;

    const gsap = window.gsap;
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", function () {
      const heroReveals = document.querySelectorAll(
        ".hero__eyebrow, .hero__subtitle, .hero__divider, .hero__tagline, .ornament-strip, .hero__cta-group"
      );

      // Pastikan seluruh layer intro bersih setelah selesai
      const master = gsap.timeline({
        defaults: { force3D: true },
        onComplete: function () {
          gsap.set([stage, heroLogoWrap, splitR, splitG], { clearProps: "transform,filter" });
          gsap.set([empFlash, empRadialBlur], { display: "none" });
        }
      });

      // 1. Kilatan EMP singkat (bebas cincin biru)
      if (empFlash) {
        master
          .fromTo(
            empFlash,
            { opacity: 0, scale: 0.92 },
            { opacity: 0.78, scale: 1.06, duration: 0.05, ease: "power2.out" },
            0
          )
          .to(
            empFlash,
            { opacity: 0, scale: 1.25, duration: 0.25, ease: "power3.out" },
            0.05
          )
          // Denyut flash tipis saat aftershock
          .to(
            empFlash,
            { opacity: 0.16, scale: 1.05, duration: 0.04, ease: "power1.out" },
            0.86
          )
          .to(
            empFlash,
            { opacity: 0, duration: 0.22, ease: "power2.out" },
            0.90
          );
      }

      // 2. Radial Focus Blur menyapu dari tengah ke luar
      if (empRadialBlur) {
        master
          .fromTo(
            empRadialBlur,
            { opacity: 0.95, scale: 1 },
            { opacity: 0, scale: 3.4, duration: 1.18, ease: "power2.out" },
            0
          )
          // Getar fokus halus saat aftershock
          .fromTo(
            empRadialBlur,
            { opacity: 0.28, scale: 1.25 },
            { opacity: 0, scale: 2.35, duration: 0.48, ease: "power2.out" },
            0.86
          );
      }

      // 3. RGB Split + hentakan skala logo utama
      if (heroLogoWrap) {
        master.fromTo(
          heroLogoWrap,
          { scale: 1.08 },
          { scale: 1, duration: 0.55, ease: "expo.out" },
          0
        );
      }

      if (splitR && splitG) {
        master
          // Hentakan EMP utama
          .set([splitR, splitG], { opacity: 0.85 }, 0)
          .to(splitR, { x: -11, y: 2, skewX: -4, duration: 0.05 }, 0)
          .to(splitG, { x: 11, y: -2, skewX: 4, duration: 0.05 }, 0)
          .to(splitR, { x: 6, y: -1, skewX: 2, duration: 0.06 }, 0.05)
          .to(splitG, { x: -6, y: 1, skewX: -2, duration: 0.06 }, 0.05)
          .to([splitR, splitG], { x: 0, y: 0, skewX: 0, opacity: 0, duration: 0.24, ease: "power3.out" }, 0.11)
          // Twitch RGB Split halus saat aftershock
          .set([splitR, splitG], { opacity: 0.45 }, 0.86)
          .to(splitR, { x: -4.5, skewX: -1.5, duration: 0.045 }, 0.86)
          .to(splitG, { x: 4.5, skewX: 1.5, duration: 0.045 }, 0.86)
          .to([splitR, splitG], { x: 0, skewX: 0, opacity: 0, duration: 0.2, ease: "power2.out" }, 0.905);
      }

      if (heroSubtitle) {
        master
          .to(
            heroSubtitle,
            {
              textShadow: "3px 0 rgba(255,64,96,0.72), -3px 0 rgba(156,224,35,0.85)",
              duration: 0.06
            },
            0
          )
          .to(
            heroSubtitle,
            {
              textShadow: "0px 0 rgba(255,64,96,0), 0px 0 rgba(156,224,35,0)",
              duration: 0.25,
              clearProps: "textShadow"
            },
            0.09
          );
      }

      // 4. Micro-Earthquake / Shockwave (~2.2 detik): Hentakan -> Aftershock -> Ekor Mereda Alami
      const quakeTl = gsap.timeline({ defaults: { ease: "power1.inOut", force3D: true } });

      // Fase A: Hentakan utama (0.00s - 0.70s)
      quakeTl
        .to(stage, { x: -8, y: 5, rotation: -0.65, duration: 0.05 })
        .to(stage, { x: 9, y: -5, rotation: 0.7, duration: 0.05 })
        .to(stage, { x: -7, y: -4, rotation: -0.55, duration: 0.055 })
        .to(stage, { x: 7, y: 4, rotation: 0.5, duration: 0.06 })
        .to(stage, { x: -6, y: 3, rotation: -0.4, duration: 0.065 })
        .to(stage, { x: 5, y: -3, rotation: 0.35, duration: 0.07 })
        .to(stage, { x: -4, y: 2, rotation: -0.25, duration: 0.08 })
        .to(stage, { x: 3, y: -2, rotation: 0.2, duration: 0.085 })
        .to(stage, { x: -2, y: 1, rotation: -0.12, duration: 0.09 })
        .to(stage, { x: 1, y: -1, rotation: 0.06, duration: 0.095 })
        // Jeda tegangan singkat sebelum aftershock (0.70s - 0.86s)
        .to(stage, { x: 0, y: 0, rotation: 0, duration: 0.16, ease: "sine.out" })
        // Fase B: Aftershock halus (0.86s - 1.34s)
        .to(stage, { x: 4.5, y: -2.5, rotation: 0.3, duration: 0.065, ease: "power1.out" })
        .to(stage, { x: -4, y: 2.5, rotation: -0.28, duration: 0.07 })
        .to(stage, { x: 3, y: -1.8, rotation: 0.2, duration: 0.08 })
        .to(stage, { x: -2.2, y: 1.4, rotation: -0.14, duration: 0.085 })
        .to(stage, { x: 1.6, y: -1, rotation: 0.1, duration: 0.09 })
        .to(stage, { x: -1.2, y: 0.8, rotation: -0.07, duration: 0.09 })
        // Fase C: Ekor getaran mereda alami hingga 2.20s (1.34s - 2.20s)
        .to(stage, { x: 0.9, y: -0.5, rotation: 0.05, duration: 0.12, ease: "sine.inOut" })
        .to(stage, { x: -0.7, y: 0.4, rotation: -0.035, duration: 0.14, ease: "sine.inOut" })
        .to(stage, { x: 0.45, y: -0.25, rotation: 0.02, duration: 0.17, ease: "sine.inOut" })
        .to(stage, { x: -0.25, y: 0.15, rotation: -0.01, duration: 0.20, ease: "sine.inOut" })
        .to(stage, { x: 0, y: 0, rotation: 0, duration: 0.23, ease: "power2.out" });

      master.add(quakeTl, 0);

      // 5. Masuk halus komponen hero agar menyatu dengan gelombang EMP
      if (heroReveals.length) {
        master.fromTo(
          heroReveals,
          { y: 12, opacity: 0.15 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.06,
            ease: "power2.out",
            clearProps: "transform,opacity"
          },
          0.16
        );
      }
    });

    // Mode reduced motion: pastikan overlay efek nonaktif & tata letak langsung stabil
    mm.add("(prefers-reduced-motion: reduce)", function () {
      gsap.set([empFlash, empRadialBlur, splitR, splitG], { display: "none" });
    });
  }

  function formatRupiah(nominal) {
    const num = Number(nominal);
    if (!Number.isFinite(num) || num <= 0) return "GRATIS";
    return "Rp " + num.toLocaleString("id-ID");
  }

  function parseBoolean(val, fallback) {
    if (typeof val === "boolean") return val;
    if (typeof val === "string") {
      const normalized = val.trim().toLowerCase();
      if (normalized === "true" || normalized === "1" || normalized === "ya") return true;
      if (normalized === "false" || normalized === "0" || normalized === "tidak") return false;
    }
    return fallback;
  }

  function buildWhatsAppUrl(rawPhone) {
    if (!rawPhone) return "";
    let digits = String(rawPhone).replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) {
      digits = "62" + digits.slice(1);
    }
    return "https://wa.me/" + digits;
  }

  function setClosedState(reasonText) {
    if (elStatusBadge) {
      elStatusBadge.classList.remove("status-pill--open");
      elStatusBadge.classList.add("status-pill--closed");
    }
    if (elStatusBadgeText) {
      elStatusBadgeText.textContent = "PENDAFTARAN DITUTUP";
    }
    if (elCtaBuyBtn) {
      elCtaBuyBtn.classList.add("is-disabled");
      elCtaBuyBtn.setAttribute("aria-disabled", "true");
      elCtaBuyBtn.removeAttribute("href");
    }
    if (elStatusNote && reasonText) {
      elStatusNote.textContent = reasonText;
    }
  }

  function applyConfig(payload) {
    const s = payload.settings || payload;

    if (s.event_name && String(s.event_name).trim() !== "") {
      document.title = String(s.event_name).trim() + " | E-Ticket Resmi";
    }

    if (s.event_subtitle && heroSubtitle) {
      heroSubtitle.textContent = String(s.event_subtitle);
    }

    if (s.event_date && elInfoDate) {
      elInfoDate.textContent = String(s.event_date);
    }

    if (s.venue && elInfoVenue) {
      elInfoVenue.textContent = String(s.venue);
    }

    if (s.harga_tiket !== undefined && s.harga_tiket !== "" && elInfoPrice) {
      const priceNum = Number(s.harga_tiket);
      elInfoPrice.textContent = formatRupiah(priceNum);

      if (elInfoPriceSub) {
        if (!Number.isFinite(priceNum) || priceNum <= 0) {
          elInfoPriceSub.textContent = "Gratis — verifikasi manual panitia";
        } else if (parseBoolean(s.kode_unik_aktif, false)) {
          elInfoPriceSub.textContent = "Transfer manual + kode unik otomatis";
        } else {
          elInfoPriceSub.textContent = "Transfer manual & unggah bukti bayar";
        }
      }
    }

    if (s.kuota_total !== undefined && s.kuota_total !== "" && elInfoQuota) {
      const totalQuota = Number(s.kuota_total);
      if (Number.isFinite(totalQuota) && totalQuota > 0) {
        elInfoQuota.textContent = totalQuota.toLocaleString("id-ID") + " Tiket";
      }
    }

    const remaining =
      payload.sisa_kuota !== undefined
        ? Number(payload.sisa_kuota)
        : s.sisa_kuota !== undefined
        ? Number(s.sisa_kuota)
        : null;

    if (remaining !== null && Number.isFinite(remaining) && elInfoQuotaSub) {
      elInfoQuotaSub.textContent =
        remaining > 0
          ? "Sisa kuota tersedia: " + remaining.toLocaleString("id-ID") + " tiket"
          : "Kuota tiket telah habis";
    }

    const isOpenFlag = parseBoolean(s.penjualan_buka, true);
    let isPastCloseTime = false;

    if (s.penjualan_tutup_iso) {
      const closeMs = Date.parse(String(s.penjualan_tutup_iso));
      if (Number.isFinite(closeMs) && Date.now() >= closeMs) {
        isPastCloseTime = true;
      }
    }

    const isSoldOut = remaining !== null && Number.isFinite(remaining) && remaining <= 0;

    if (!isOpenFlag) {
      setClosedState("Pendaftaran tiket sedang ditutup oleh panitia.");
    } else if (isPastCloseTime) {
      setClosedState("Batas waktu pemesanan tiket telah berakhir.");
    } else if (isSoldOut) {
      setClosedState("Kuota tiket sudah terpenuhi.");
    }

    if (s.wa_panitia && elWaPanitiaLink) {
      const waUrl = buildWhatsAppUrl(s.wa_panitia);
      if (waUrl) {
        elWaPanitiaLink.href = waUrl;
        elWaPanitiaLink.classList.remove("is-hidden");
      }
    }
  }

  async function loadPublicConfig() {
    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(function () {
      controller.abort();
    }, 8000);

    try {
      const separator = API_URL.includes("?") ? "&" : "?";
      const response = await fetch(API_URL.trim() + separator + "action=config", {
        method: "GET",
        signal: controller.signal
      });

      if (!response.ok) return;
      const data = await response.json();
      if (data && data.ok) {
        applyConfig(data);
      }
    } catch (_err) {
      // Fallback halus ke informasi default jika offline atau belum terhubung
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  function init() {
    playEmpIntro();
    loadPublicConfig();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();