(function () {
  "use strict";

  const Logic = window.KabisaLogic;
  const SESSION_KEY = "kabisa_admin_key";

  const elLoginSection = document.getElementById("loginSection");
  const elDashboardSection = document.getElementById("dashboardSection");
  const elLoginForm = document.getElementById("loginForm");
  const elAdminKeyInput = document.getElementById("adminKeyInput");
  const elToggleKeyBtn = document.getElementById("toggleKeyBtn");
  const elRememberSession = document.getElementById("rememberSession");
  const elLoginError = document.getElementById("loginError");
  const elLoginSubmitBtn = document.getElementById("loginSubmitBtn");

  const elRefreshAllBtn = document.getElementById("refreshAllBtn");
  const elLogoutBtn = document.getElementById("logoutBtn");
  const elGlobalToast = document.getElementById("globalToast");

  const tabBtns = document.querySelectorAll(".admin-tab");
  const tabPanels = {
    orders: document.getElementById("tab-orders"),
    stats: document.getElementById("tab-stats"),
    settings: document.getElementById("tab-settings"),
    security: document.getElementById("tab-security")
  };

  const elOrderSearch = document.getElementById("orderSearch");
  const filterChipBtns = document.querySelectorAll(".filter-chip");
  const elOrdersCountInfo = document.getElementById("ordersCountInfo");
  const elOrdersList = document.getElementById("ordersList");

  const elBulkActionBar = document.getElementById("bulkActionBar");
  const elSelectAllOrders = document.getElementById("selectAllOrders");
  const elSelectedCount = document.getElementById("selectedCount");
  const elClearSelectionBtn = document.getElementById("clearSelectionBtn");
  const elBulkValidBtn = document.getElementById("bulkValidBtn");
  const elBulkDeleteBtn = document.getElementById("bulkDeleteBtn");

  const elRefreshStatsBtn = document.getElementById("refreshStatsBtn");
  const elStatsGrid = document.getElementById("statsGrid");
  const elWindowStatsList = document.getElementById("windowStatsList");

  const elSettingsForm = document.getElementById("settingsForm");
  const elSaveSettingsBtn = document.getElementById("saveSettingsBtn");
  const elWindowsList = document.getElementById("windowsList");
  const elAddWindowBtn = document.getElementById("addWindowBtn");
  const elSaveWindowsBtn = document.getElementById("saveWindowsBtn");

  const elPinStatusText = document.getElementById("pinStatusText");
  const elPinForm = document.getElementById("pinForm");
  const elNewPinInput = document.getElementById("newPinInput");
  const elSavePinBtn = document.getElementById("savePinBtn");
  const elRotateScannerKeyBtn = document.getElementById("rotateScannerKeyBtn");
  const elRotateAdminKeyBtn = document.getElementById("rotateAdminKeyBtn");
  const elRotatedKeyBox = document.getElementById("rotatedKeyBox");
  const elRotatedKeyLabel = document.getElementById("rotatedKeyLabel");
  const elRotatedKeyValue = document.getElementById("rotatedKeyValue");
  const elCopyRotatedKeyBtn = document.getElementById("copyRotatedKeyBtn");

  const state = {
    adminKey: "",
    pembelian: [],
    settings: {},
    windows: [],
    meta: {},
    statusFilter: "ALL",
    searchQuery: "",
    toastTimer: null,
    selectedUuids: new Set()
  };

  function showToast(msg, isError) {
    window.clearTimeout(state.toastTimer);
    elGlobalToast.textContent = msg;
    elGlobalToast.classList.remove("is-hidden", "is-error");
    if (isError) elGlobalToast.classList.add("is-error");

    state.toastTimer = window.setTimeout(function () {
      elGlobalToast.classList.add("is-hidden");
    }, 4500);
  }

  async function postAdmin(action, payload) {
    if (typeof API_URL !== "string" || API_URL.trim() === "") {
      throw new Error("API_URL di js/config.js belum diisi.");
    }

    const body = Object.assign({}, payload || {}, {
      action: action,
      adminKey: state.adminKey
    });

    const sep = API_URL.includes("?") ? "&" : "?";
    const res = await fetch(API_URL.trim() + sep + "action=" + encodeURIComponent(action), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      throw new Error("Server mengembalikan status " + res.status);
    }

    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error((data && data.error) || "Permintaan admin ditolak.");
    }
    return data;
  }

  function switchTab(tabName) {
    tabBtns.forEach(function (btn) {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    Object.keys(tabPanels).forEach(function (key) {
      tabPanels[key].classList.toggle("is-hidden", key !== tabName);
    });

    if (tabName === "stats") {
      loadStats();
    }
  }

function updateBulkBar(filteredList) {
    const visible = Array.isArray(filteredList) ? filteredList : [];
    elBulkActionBar.classList.toggle("is-hidden", visible.length === 0);

    const selectedTotal = state.selectedUuids.size;
    elSelectedCount.textContent = String(selectedTotal);
    elBulkValidBtn.disabled = selectedTotal === 0;
    elBulkDeleteBtn.disabled = selectedTotal === 0;

    if (visible.length > 0) {
      const allChecked = visible.every(function (item) {
        return state.selectedUuids.has(item.uuid);
      });
      elSelectAllOrders.checked = allChecked;
    } else {
      elSelectAllOrders.checked = false;
    }
  }

  function renderOrders() {
    const filtered = Logic.filterOrders(state.pembelian, state.statusFilter, state.searchQuery);
    elOrdersCountInfo.textContent =
      "Menampilkan " + filtered.length + " dari " + state.pembelian.length + " transaksi.";
      updateBulkBar(filtered);

    elOrdersList.innerHTML = "";

    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "form-hint";
      empty.textContent = "Tidak ada pesanan yang cocok dengan filter saat ini.";
      elOrdersList.appendChild(empty);
      return;
    }

    const originBase =
      window.location.origin && window.location.origin !== "null"
        ? window.location.origin
        : "";

    filtered.forEach(function (order) {
      const status = String(order.status || "PENDING").toUpperCase();
      const card = document.createElement("article");
      card.className = "order-card order-card--" + status;

      // Header kartu
      const top = document.createElement("div");
      top.className = "order-card__top";

      const titleWrap = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.className = "order-card__name";
      h3.textContent = order.nama || "(Tanpa Nama)";
      const code = document.createElement("span");
      code.className = "order-card__code";
      code.textContent =
        Logic.formatTicketCode(order.uuid) +
        (order.timestamp ? " · " + new Date(order.timestamp).toLocaleString("id-ID") : "");
      titleWrap.appendChild(h3);
      titleWrap.appendChild(code);

      const leftWrap = document.createElement("div");
      leftWrap.className = "order-card__left";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "order-card__checkbox";
      checkbox.setAttribute("aria-label", "Pilih " + (order.nama || order.uuid));
      checkbox.checked = state.selectedUuids.has(order.uuid);
      checkbox.addEventListener("change", function () {
        if (checkbox.checked) state.selectedUuids.add(order.uuid);
        else state.selectedUuids.delete(order.uuid);
        updateBulkBar(filtered);
      });

      leftWrap.appendChild(checkbox);
      leftWrap.appendChild(titleWrap);

      const badge = document.createElement("span");
      badge.className = "order-status order-status--" + status;
      badge.textContent = status;

      top.appendChild(leftWrap);
      top.appendChild(badge);
      card.appendChild(top);

      // Meta grid
      const meta = document.createElement("div");
      meta.className = "order-card__meta";

      const fields = [
        ["WhatsApp", order.whatsapp || "-"],
        ["Jumlah Tiket", (Number(order.jumlah) || 1) + " tiket"],
        ["Total Bayar", Logic.formatRupiah(order.total_bayar)],
        ["Rek. Pengirim", order.nama_pengirim || "-"]
      ];

      fields.forEach(function (pair) {
        const cell = document.createElement("div");
        const lbl = document.createElement("span");
        lbl.textContent = pair[0];
        const val = document.createElement("strong");
        val.textContent = pair[1];
        cell.appendChild(lbl);
        cell.appendChild(val);
        meta.appendChild(cell);
      });
      card.appendChild(meta);

      // Tautan bukti, tiket, & WhatsApp
      const links = document.createElement("div");
      links.className = "order-card__links";

      if (order.bukti_url) {
        const aBukti = document.createElement("a");
        aBukti.className = "mini-link";
        aBukti.href = order.bukti_url;
        aBukti.target = "_blank";
        aBukti.rel = "noopener noreferrer";
        aBukti.textContent = "Lihat Bukti Foto";
        links.appendChild(aBukti);
      }

      const ticketRel = "../tiket.html?id=" + encodeURIComponent(order.uuid);
      const fullTicketUrl = originBase ? originBase + "/tiket.html?id=" + encodeURIComponent(order.uuid) : ticketRel;

      const aTiket = document.createElement("a");
      aTiket.className = "mini-link";
      aTiket.href = ticketRel;
      aTiket.target = "_blank";
      aTiket.rel = "noopener noreferrer";
      aTiket.textContent = "Buka Tiket";
      links.appendChild(aTiket);

      const waUrl = Logic.buildPanitiaWaUrl(
        order.whatsapp,
        order.nama,
        status,
        fullTicketUrl,
        order.catatan || ""
      );
      if (waUrl) {
        const aWa = document.createElement("a");
        aWa.className = "mini-link";
        aWa.href = waUrl;
        aWa.target = "_blank";
        aWa.rel = "noopener noreferrer";
        aWa.textContent = "Kirim WA";
        links.appendChild(aWa);
      }

      card.appendChild(links);

      // Catatan panitia
      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.className = "order-card__note";
      noteInput.placeholder = "Catatan panitia (opsional, tampil jika ditolak)";
      noteInput.value = order.catatan || "";
      card.appendChild(noteInput);

      // Tombol aksi status
      const actions = document.createElement("div");
      actions.className = "order-card__actions";

      const btnValid = document.createElement("button");
      btnValid.type = "button";
      btnValid.className = "btn-act btn-act--valid";
      btnValid.textContent = status === "VALID" ? "SUDAH VALID" : "VALIDKAN";
      btnValid.disabled = status === "VALID";

      const btnReject = document.createElement("button");
      btnReject.type = "button";
      btnReject.className = "btn-act btn-act--reject";
      btnReject.textContent = status === "REJECTED" ? "SUDAH DITOLAK" : "TOLAK";
      btnReject.disabled = status === "REJECTED";

      async function handleStatusUpdate(nextStatus) {
        btnValid.disabled = true;
        btnReject.disabled = true;
        try {
          await postAdmin("admin_save", {
            type: "order_status",
            uuid: order.uuid,
            status: nextStatus,
            catatan: noteInput.value.trim(),
            siteOrigin: originBase
          });
          order.status = nextStatus;
          order.catatan = noteInput.value.trim();
          renderOrders();
          showToast("Status " + order.nama + " diubah menjadi " + nextStatus + ".", false);
        } catch (err) {
          showToast(err.message, true);
          renderOrders();
        }
      }

      btnValid.addEventListener("click", function () {
        handleStatusUpdate("VALID");
      });
      btnReject.addEventListener("click", function () {
        handleStatusUpdate("REJECTED");
      });

      actions.appendChild(btnValid);
      actions.appendChild(btnReject);
      const btnDelete = document.createElement("button");
      btnDelete.type = "button";
      btnDelete.className = "btn-act btn-act--delete";
      btnDelete.textContent = "HAPUS";
      btnDelete.addEventListener("click", async function () {
        if (
          !window.confirm(
            "Hapus permanen data " +
              (order.nama || order.uuid) +
              " dari Google Sheet dan pindahkan foto bukti bayar di Google Drive ke Sampah?"
          )
        ) {
          return;
        }
        btnValid.disabled = true;
        btnReject.disabled = true;
        btnDelete.disabled = true;
        try {
          await postAdmin("admin_save", {
            type: "order_delete",
            uuids: [order.uuid]
          });
          state.pembelian = state.pembelian.filter(function (item) {
            return item.uuid !== order.uuid;
          });
          state.selectedUuids.delete(order.uuid);
          renderOrders();
          showToast("Data " + (order.nama || order.uuid) + " dan fotonya berhasil dihapus.", false);
        } catch (err) {
          showToast(err.message, true);
          renderOrders();
        }
      });
      actions.appendChild(btnDelete);
      card.appendChild(actions);

      elOrdersList.appendChild(card);
    });
  }

  function populateSettingsForm() {
    const s = state.settings || {};
    document.getElementById("setEventName").value = s.event_name || "";
    document.getElementById("setEventDate").value = s.event_date || "";
    document.getElementById("setVenue").value = s.venue || "";
    document.getElementById("setHarga").value = s.harga_tiket !== undefined ? s.harga_tiket : 0;
    document.getElementById("setKuota").value = s.kuota_total !== undefined ? s.kuota_total : 700;
    document.getElementById("setMaksTx").value = s.maks_per_transaksi !== undefined ? s.maks_per_transaksi : 5;
    document.getElementById("setPenjualanBuka").value =
      String(s.penjualan_buka).toUpperCase() === "FALSE" || s.penjualan_buka === false ? "FALSE" : "TRUE";
    document.getElementById("setPenjualanTutup").value = s.penjualan_tutup_iso || "";
    document.getElementById("setKodeUnik").value =
      String(s.kode_unik_aktif).toUpperCase() === "TRUE" || s.kode_unik_aktif === true ? "TRUE" : "FALSE";
    document.getElementById("setWaPanitia").value = s.wa_panitia || "";
    document.getElementById("setInstruksi").value = s.instruksi_bayar || "";
    document.getElementById("setTicketDesign").value = s.ticket_design_url || "";
  }

  function createWindowRow(win) {
    const row = document.createElement("div");
    row.className = "window-row";

    const head = document.createElement("div");
    head.className = "window-row__head";
    const title = document.createElement("strong");
    title.textContent = "Jendela Waktu";
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-text-danger";
    delBtn.textContent = "Hapus";
    delBtn.addEventListener("click", function () {
      row.remove();
    });
    head.appendChild(title);
    head.appendChild(delBtn);
    row.appendChild(head);

    const grid = document.createElement("div");
    grid.className = "window-row__grid";

    const fields = [
      ["window_id", "ID Jendela", (win && win.window_id) || ""],
      ["label", "Label (contoh: Sesi Pagi)", (win && win.label) || ""],
      ["start_iso", "Mulai ISO (+07:00)", (win && win.start_iso) || ""],
      ["end_iso", "Akhir ISO (+07:00)", (win && win.end_iso) || ""]
    ];

    fields.forEach(function (f) {
      const grp = document.createElement("div");
      grp.className = "form-group";
      const lbl = document.createElement("label");
      lbl.className = "form-label";
      lbl.textContent = f[1];
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "form-input";
      inp.dataset.field = f[0];
      inp.value = f[2];
      grp.appendChild(lbl);
      grp.appendChild(inp);
      grid.appendChild(grp);
    });

    row.appendChild(grid);
    return row;
  }

  function renderWindows() {
    elWindowsList.innerHTML = "";
    const list = state.windows && state.windows.length ? state.windows : [];
    if (!list.length) {
      elWindowsList.appendChild(
        createWindowRow({
          window_id: "W1",
          label: "Sesi Utama",
          start_iso: "2026-12-20T09:00:00+07:00",
          end_iso: "2026-12-20T22:00:00+07:00"
        })
      );
      return;
    }
    list.forEach(function (w) {
      elWindowsList.appendChild(createWindowRow(w));
    });
  }

  function renderStats(stats) {
    elStatsGrid.innerHTML = "";
    const cards = [
      ["TIKET VALID", (stats.tiketValid || 0) + " tiket (" + (stats.countValid || 0) + " tx)", true],
      ["MENUNGGU (PENDING)", (stats.tiketPending || 0) + " tiket (" + (stats.countPending || 0) + " tx)", false],
      ["DITOLAK (REJECTED)", (stats.tiketRejected || 0) + " tiket (" + (stats.countRejected || 0) + " tx)", false],
      ["SISA KUOTA", (stats.sisaKuota || 0) + " / " + (stats.kuotaTotal || 700), true],
      ["PEMASUKAN VALID", Logic.formatRupiah(stats.estimasiPemasukanValid || 0), false],
      ["TOTAL SCAN MASUK", (stats.totalPengunjungMasuk || 0) + " org (Flag: " + (stats.flaggedScans || 0) + ")", false]
    ];

    cards.forEach(function (item) {
      const card = document.createElement("article");
      card.className = "info-card" + (item[2] ? " info-card--highlight" : "");
      const lbl = document.createElement("span");
      lbl.className = "info-card__label";
      lbl.textContent = item[0];
      const val = document.createElement("strong");
      val.className = "info-card__value";
      val.textContent = item[1];
      card.appendChild(lbl);
      card.appendChild(val);
      elStatsGrid.appendChild(card);
    });

    elWindowStatsList.innerHTML = "";
    const perWindow = stats.scansPerWindow || {};
    const keys = Object.keys(perWindow);
    if (!keys.length) {
      const empty = document.createElement("p");
      empty.className = "form-hint";
      empty.textContent = "Belum ada data sinkronisasi scan gerbang.";
      elWindowStatsList.appendChild(empty);
      return;
    }

    keys.forEach(function (wid) {
      const row = document.createElement("div");
      row.className = "window-stat-row";
      const lbl = document.createElement("span");
      lbl.textContent = wid;
      const val = document.createElement("strong");
      val.textContent = perWindow[wid] + " pengunjung";
      row.appendChild(lbl);
      row.appendChild(val);
      elWindowStatsList.appendChild(row);
    });
  }

  async function loadStats() {
    try {
      const data = await postAdmin("admin_stats", {});
      renderStats(data.stats || {});
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function loadDashboardData() {
    const data = await postAdmin("admin_get", {});
    state.selectedUuids.clear();
    state.pembelian = data.pembelian || [];
    state.settings = data.settings || {};
    state.windows = data.windows || [];
    state.meta = data.meta || {};

    elPinStatusText.textContent = state.meta.hasScannerPin
      ? "Status PIN: Sudah diatur (tersimpan aman sebagai hash di Script Properties)."
      : "Status PIN: Belum diatur! Silakan atur PIN sebelum menggunakan scanner.";

    renderOrders();
    populateSettingsForm();
    renderWindows();
  }

  function enterDashboard() {
    elLoginSection.classList.add("is-hidden");
    elDashboardSection.classList.remove("is-hidden");
    elRefreshAllBtn.classList.remove("is-hidden");
    elLogoutBtn.classList.remove("is-hidden");
  }

  function logout() {
    state.adminKey = "";
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch (_e) {}
    elAdminKeyInput.value = "";
    elDashboardSection.classList.add("is-hidden");
    elRefreshAllBtn.classList.add("is-hidden");
    elLogoutBtn.classList.add("is-hidden");
    elLoginSection.classList.remove("is-hidden");
  }

  // Event Listeners
  elToggleKeyBtn.addEventListener("click", function () {
    const isPass = elAdminKeyInput.type === "password";
    elAdminKeyInput.type = isPass ? "text" : "password";
    elToggleKeyBtn.textContent = isPass ? "TUTUP" : "LIHAT";
  });

  elLoginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    elLoginError.classList.add("is-hidden");
    const key = elAdminKeyInput.value.trim();
    if (!key) return;

    state.adminKey = key;
    elLoginSubmitBtn.disabled = true;

    try {
      await loadDashboardData();
      if (elRememberSession.checked) {
        try {
          window.sessionStorage.setItem(SESSION_KEY, key);
        } catch (_e) {}
      }
      enterDashboard();
    } catch (err) {
      state.adminKey = "";
      elLoginError.textContent = err.message;
      elLoginError.classList.remove("is-hidden");
    } finally {
      elLoginSubmitBtn.disabled = false;
    }
  });

  elLogoutBtn.addEventListener("click", logout);

  elRefreshAllBtn.addEventListener("click", async function () {
    try {
      await loadDashboardData();
      showToast("Data berhasil dimuat ulang.", false);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchTab(btn.dataset.tab);
    });
  });

  elOrderSearch.addEventListener("input", function () {
    state.searchQuery = elOrderSearch.value;
    renderOrders();
  });

  filterChipBtns.forEach(function (chip) {
    chip.addEventListener("click", function () {
      filterChipBtns.forEach(function (c) {
        c.classList.remove("is-active");
      });
      chip.classList.add("is-active");
      state.statusFilter = chip.dataset.status;
      renderOrders();
    });
  });

  elRefreshStatsBtn.addEventListener("click", loadStats);

  elSelectAllOrders.addEventListener("change", function () {
 const visible = Logic.filterOrders(state.pembelian, state.statusFilter, state.searchQuery);
 if (elSelectAllOrders.checked) {
   visible.forEach(function (item) {
     state.selectedUuids.add(item.uuid);
   });
 } else {
   visible.forEach(function (item) {
     state.selectedUuids.delete(item.uuid);
   });
 }
 renderOrders();
});

elClearSelectionBtn.addEventListener("click", function () {
 state.selectedUuids.clear();
 renderOrders();
});

elBulkValidBtn.addEventListener("click", async function () {
 const uuids = Array.from(state.selectedUuids);
 if (!uuids.length) return;
 if (!window.confirm("Validkan " + uuids.length + " pembeli terpilih sekaligus?")) return;

 const originBase =
   window.location.origin && window.location.origin !== "null"
     ? window.location.origin
     : "";

 elBulkValidBtn.disabled = true;
 elBulkDeleteBtn.disabled = true;
 try {
   await postAdmin("admin_save", {
     type: "order_batch_status",
     uuids: uuids,
     status: "VALID",
     siteOrigin: originBase
   });
   const doneSet = new Set(uuids);
   state.pembelian.forEach(function (item) {
     if (doneSet.has(item.uuid)) item.status = "VALID";
   });
   state.selectedUuids.clear();
   renderOrders();
   showToast(uuids.length + " pesanan berhasil divalidasi menjadi VALID.", false);
 } catch (err) {
   showToast(err.message, true);
   updateBulkBar(Logic.filterOrders(state.pembelian, state.statusFilter, state.searchQuery));
 }
});

elBulkDeleteBtn.addEventListener("click", async function () {
 const uuids = Array.from(state.selectedUuids);
 if (!uuids.length) return;
 if (
   !window.confirm(
     "Hapus " +
       uuids.length +
       " data pembeli terpilih dari Google Sheet beserta foto bukti bayarnya di Google Drive?"
   )
 ) {
   return;
 }

 elBulkValidBtn.disabled = true;
 elBulkDeleteBtn.disabled = true;
 try {
   const res = await postAdmin("admin_save", {
     type: "order_delete",
     uuids: uuids
   });
   const delSet = new Set(uuids);
   state.pembelian = state.pembelian.filter(function (item) {
     return !delSet.has(item.uuid);
   });
   state.selectedUuids.clear();
   renderOrders();
   showToast(
     (res.deletedRows || uuids.length) +
       " data dihapus (" +
       (res.deletedFiles || 0) +
       " foto dipindah ke Sampah Drive).",
     false
   );
 } catch (err) {
   showToast(err.message, true);
   updateBulkBar(Logic.filterOrders(state.pembelian, state.statusFilter, state.searchQuery));
 }
});

  elSettingsForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    elSaveSettingsBtn.disabled = true;
    try {
      const nextSettings = {
        event_name: document.getElementById("setEventName").value.trim(),
        event_date: document.getElementById("setEventDate").value.trim(),
        venue: document.getElementById("setVenue").value.trim(),
        harga_tiket: Number(document.getElementById("setHarga").value) || 0,
        kuota_total: Math.max(1, Math.floor(Number(document.getElementById("setKuota").value) || 700)),
        maks_per_transaksi: Math.max(1, Math.floor(Number(document.getElementById("setMaksTx").value) || 5)),
        penjualan_buka: document.getElementById("setPenjualanBuka").value,
        penjualan_tutup_iso: document.getElementById("setPenjualanTutup").value.trim(),
        kode_unik_aktif: document.getElementById("setKodeUnik").value,
        wa_panitia: document.getElementById("setWaPanitia").value.trim(),
        instruksi_bayar: document.getElementById("setInstruksi").value.trim(),
        ticket_design_url: document.getElementById("setTicketDesign").value.trim()
      };

      await postAdmin("admin_save", { type: "settings", settings: nextSettings });
      state.settings = nextSettings;
      showToast("SETTINGS acara berhasil disimpan.", false);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      elSaveSettingsBtn.disabled = false;
    }
  });

  elAddWindowBtn.addEventListener("click", function () {
    const nextIdx = elWindowsList.querySelectorAll(".window-row").length + 1;
    elWindowsList.appendChild(
      createWindowRow({
        window_id: "W" + nextIdx,
        label: "Sesi " + nextIdx,
        start_iso: "",
        end_iso: ""
      })
    );
  });

  elSaveWindowsBtn.addEventListener("click", async function () {
    const rows = elWindowsList.querySelectorAll(".window-row");
    const collected = [];

    for (let i = 0; i < rows.length; i++) {
      const win = {
        window_id: rows[i].querySelector('[data-field="window_id"]').value.trim(),
        label: rows[i].querySelector('[data-field="label"]').value.trim(),
        start_iso: rows[i].querySelector('[data-field="start_iso"]').value.trim(),
        end_iso: rows[i].querySelector('[data-field="end_iso"]').value.trim()
      };
      const check = Logic.validateGateWindow(win);
      if (!check.valid) {
        showToast("Jendela baris #" + (i + 1) + ": " + check.error, true);
        return;
      }
      collected.push(win);
    }

    elSaveWindowsBtn.disabled = true;
    try {
      await postAdmin("admin_save", { type: "windows", windows: collected });
      state.windows = collected;
      showToast("Jendela gerbang (CONFIG) berhasil disimpan.", false);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      elSaveWindowsBtn.disabled = false;
    }
  });

  elPinForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const pin = elNewPinInput.value.trim();
    if (!Logic.validatePinFormat(pin)) {
      showToast("PIN harus berupa 4 sampai 8 digit angka.", true);
      return;
    }

    elSavePinBtn.disabled = true;
    try {
      await postAdmin("admin_set_pin", { pin: pin });
      elNewPinInput.value = "";
      elPinStatusText.textContent = "Status PIN: Sudah diatur (hash baru tersimpan).";
      showToast("PIN scanner berhasil diperbarui.", false);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      elSavePinBtn.disabled = false;
    }
  });

  async function handleRotateKey(target) {
    const label = target === "admin" ? "ADMIN_KEY" : "SCANNER_KEY";
    if (!window.confirm("Yakin ingin merotasi " + label + "? Kunci lama akan langsung tidak berlaku.")) {
      return;
    }

    try {
      const res = await postAdmin("admin_rotate_key", { target: target });
      elRotatedKeyLabel.textContent = label + " BARU";
      elRotatedKeyValue.textContent = res.newKey;
      elRotatedKeyBox.classList.remove("is-hidden");

      if (target === "admin" && res.newKey) {
        state.adminKey = res.newKey;
        try {
          if (window.sessionStorage.getItem(SESSION_KEY)) {
            window.sessionStorage.setItem(SESSION_KEY, res.newKey);
          }
        } catch (_e) {}
      }

      showToast(label + " berhasil dirotasi.", false);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  elRotateScannerKeyBtn.addEventListener("click", function () {
    handleRotateKey("scanner");
  });

  elRotateAdminKeyBtn.addEventListener("click", function () {
    handleRotateKey("admin");
  });

  elCopyRotatedKeyBtn.addEventListener("click", function () {
    const val = elRotatedKeyValue.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () {
        elCopyRotatedKeyBtn.textContent = "TERSALIN ✓";
        window.setTimeout(function () {
          elCopyRotatedKeyBtn.textContent = "SALIN";
        }, 2000);
      });
    }
  });

  // Auto-login jika sesi masih aktif di tab
  async function boot() {
    try {
      const saved = window.sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        state.adminKey = saved;
        await loadDashboardData();
        enterDashboard();
      }
    } catch (_err) {
      logout();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();