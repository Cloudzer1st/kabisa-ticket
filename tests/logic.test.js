const test = require("node:test");
const assert = require("node:assert/strict");
const logic = require("../js/logic.js");

test("normalizeWhatsApp mengubah awalan 0 dan 8 menjadi 62", () => {
  assert.equal(logic.normalizeWhatsApp("0812-3456-7890"), "6281234567890");
  assert.equal(logic.normalizeWhatsApp("81234567890"), "6281234567890");
  assert.equal(logic.normalizeWhatsApp("+62 812 3456 7890"), "6281234567890");
});

test("formatRupiah memformat GRATIS dan nominal Rupiah", () => {
  assert.equal(logic.formatRupiah(0), "GRATIS");
  assert.equal(logic.formatRupiah(50000), "Rp 50.000");
  assert.equal(logic.formatRupiah(150250), "Rp 150.250");
});

test("calculateTotalBayar menghitung harga dan kode unik dengan benar", () => {
  assert.deepEqual(logic.calculateTotalBayar(0, 2, true, 321), {
    subtotal: 0,
    kodeUnik: 0,
    totalBayar: 0
  });
  assert.deepEqual(logic.calculateTotalBayar(25000, 3, true, 412), {
    subtotal: 75000,
    kodeUnik: 412,
    totalBayar: 75412
  });
});

test("validateOrderInput menolak input tidak lengkap dan menerima input valid", () => {
  const invalid = logic.validateOrderInput({
    nama: "A",
    whatsapp: "123",
    jumlah: 0,
    namaPengirim: "",
    hasBukti: false
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.nama);
  assert.ok(invalid.errors.whatsapp);
  assert.ok(invalid.errors.jumlah);
  assert.ok(invalid.errors.namaPengirim);
  assert.ok(invalid.errors.bukti);

  const valid = logic.validateOrderInput(
    {
      nama: "Budi Santoso",
      whatsapp: "081234567890",
      jumlah: 2,
      namaPengirim: "Budi Santoso",
      hasBukti: true
    },
    { maksPerTransaksi: 5 }
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized.whatsapp, "6281234567890");
  assert.equal(valid.normalized.jumlah, 2);
});

test("extractTicketId dan isValidUuid menormalkan UUID polos huruf kecil", () => {
  const upper = "3F1C2A9E-7B4D-4C8A-9E21-5D6F0A1B2C3D";
  assert.equal(logic.extractTicketId(upper), upper.toLowerCase());
  assert.equal(
    logic.extractTicketId("https://kabisa.vercel.app/tiket.html?id=" + upper),
    upper.toLowerCase()
  );
  assert.equal(logic.isValidUuid(upper), true);
  assert.equal(logic.isValidUuid("bukan-uuid"), false);
  assert.equal(logic.formatTicketCode(upper.toLowerCase()), "3F1C2A9E");
});

test("shouldShowTicketQr hanya mengizinkan QR tampil untuk status VALID", () => {
  assert.equal(logic.shouldShowTicketQr("VALID"), true);
  assert.equal(logic.shouldShowTicketQr("valid"), true);
  assert.equal(logic.shouldShowTicketQr("PENDING"), false);
  assert.equal(logic.shouldShowTicketQr("REJECTED"), false);
  assert.equal(logic.shouldShowTicketQr("NOT_FOUND"), false);
});

test("filterOrders menyaring berdasarkan status dan kata kunci", () => {
  const sample = [
    { uuid: "aaaa-1111", nama: "Budi", whatsapp: "628111", nama_pengirim: "Budi", status: "PENDING" },
    { uuid: "bbbb-2222", nama: "Sari", whatsapp: "628222", nama_pengirim: "Vemmi", status: "VALID" }
  ];
  assert.equal(logic.filterOrders(sample, "VALID", "").length, 1);
  assert.equal(logic.filterOrders(sample, "ALL", "budi").length, 1);
  assert.equal(logic.filterOrders(sample, "PENDING", "sari").length, 0);
});

test("computeAdminStats menghitung kuota, pemasukan, dan scan per jendela", () => {
  const orders = [
    { status: "VALID", jumlah: 2, total_bayar: 50000 },
    { status: "PENDING", jumlah: 3, total_bayar: 75000 },
    { status: "REJECTED", jumlah: 4, total_bayar: 100000 }
  ];
  const scans = [
    { window_id: "W1", count: 2, flag: "" },
    { window_id: "W1", count: 1, flag: "OVER_QUOTA" }
  ];
  const stats = logic.computeAdminStats(orders, scans, 700);
  assert.equal(stats.tiketValid, 2);
  assert.equal(stats.tiketPending, 3);
  assert.equal(stats.sisaKuota, 695);
  assert.equal(stats.estimasiPemasukanValid, 50000);
  assert.equal(stats.totalPengunjungMasuk, 2);
  assert.equal(stats.flaggedScans, 1);
  assert.equal(stats.scansPerWindow.W1, 2);
});

test("validatePinFormat dan validateGateWindow memvalidasi format PIN dan jendela", () => {
  assert.equal(logic.validatePinFormat("1234"), true);
  assert.equal(logic.validatePinFormat("12ab"), false);
  assert.equal(logic.validatePinFormat("123"), false);

  assert.equal(
    logic.validateGateWindow({
      window_id: "W1",
      label: "Pagi",
      start_iso: "2026-12-20T09:00:00+07:00",
      end_iso: "2026-12-20T13:00:00+07:00"
    }).valid,
    true
  );
  assert.equal(
    logic.validateGateWindow({
      window_id: "W1",
      label: "Terbalik",
      start_iso: "2026-12-20T15:00:00+07:00",
      end_iso: "2026-12-20T13:00:00+07:00"
    }).valid,
    false
  );
});

test("sha256Hex menghasilkan hash identik dengan Node crypto", () => {
  const crypto = require("node:crypto");
  const expected = crypto.createHash("sha256").update("2408", "utf8").digest("hex");
  assert.equal(logic.sha256Hex("2408"), expected);
});

test("findActiveWindow memenuhi batas awal termasuk dan batas akhir tidak termasuk", () => {
  const windows = [
    { window_id: "W1", label: "Pagi", start_iso: "2026-12-20T09:00:00+07:00", end_iso: "2026-12-20T12:00:00+07:00" },
    { window_id: "W2", label: "Sore", start_iso: "2026-12-20T14:00:00+07:00", end_iso: "2026-12-20T18:00:00+07:00" }
  ];

  assert.equal(logic.findActiveWindow(windows, Date.parse("2026-12-20T09:00:00+07:00")).window_id, "W1");
  assert.equal(logic.findActiveWindow(windows, Date.parse("2026-12-20T12:00:00+07:00")), null);
  assert.equal(logic.findActiveWindow(windows, Date.parse("2026-12-20T13:59:59+07:00")), null);
  assert.equal(logic.findActiveWindow(windows, Date.parse("2026-12-20T14:00:00+07:00")).window_id, "W2");
});

test("evaluateGateScan menghitung kuota per jendela dan mereset di jendela berikutnya", () => {
  const uuid = "3f1c2a9e-7b4d-4c8a-9e21-5d6f0a1b2c3d";
  const pack = {
    windows: [
      { window_id: "W1", label: "Pagi", start_iso: "2026-12-20T09:00:00+07:00", end_iso: "2026-12-20T12:00:00+07:00" },
      { window_id: "W2", label: "Sore", start_iso: "2026-12-20T14:00:00+07:00", end_iso: "2026-12-20T18:00:00+07:00" }
    ],
    tickets: [{ uuid: uuid, nama: "Budi", jumlah: 2 }]
  };

  // Tolak jika UUID huruf besar atau bukan UUID
  assert.equal(logic.evaluateGateScan(uuid.toUpperCase(), pack, [], Date.parse("2026-12-20T09:30:00+07:00")).code, "INVALID_QR");

  // Sudah terpakai 2 di W1 -> habis di W1, tetapi reset 0 lagi di W2
  const scans = [{ uuid: uuid, window_id: "W1", count: 2 }];
  assert.equal(logic.evaluateGateScan(uuid, pack, scans, Date.parse("2026-12-20T10:00:00+07:00")).code, "QUOTA_EXHAUSTED");

  const w2Res = logic.evaluateGateScan(uuid, pack, scans, Date.parse("2026-12-20T15:00:00+07:00"));
  assert.equal(w2Res.ok, true);
  assert.equal(w2Res.code, "SELECT_COUNT");
  assert.equal(w2Res.quota.remaining, 2);
});