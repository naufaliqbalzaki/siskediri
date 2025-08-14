/******************************************************
 * Jadwal Fitting – app.js (FINAL, no draft)
 * - Form 6 kolom: Nama Siswa, Nama Ortu, HP/WA, Level, Tanggal, Jam
 * - Jam Tersedia: daftar FIX + pembatasan (khusus)
 * - Tanggal: 19–22 Agustus 2025
 * - TANPA fitur simpan draf
 * - Modal informasi (auto open, close, don't show again)
 * - NEW: Satu level TIDAK bisa pilih jam yang sama di hari yang sama
 ******************************************************/

/* ================== KONFIGURASI ================== */

// Level siswa persis seperti daftar yang diberikan
const LEVELS = [
  "Nursery 1 ( Paud 1 )",
  "Nursery 2 ( Paud 2 )",
  "Kindergarten 1 ( TK A )",
  "Kindergarten 2 ( TK B )",
  "Year 1 ( SD 1 )",
  "Year 2 ( SD 2 )",
  "Year 3 ( SD 3 )",
  "Year 4 ( SD 4 )",
  "Year 5 ( SD 5 )",
  "Year 6 ( SD 6 )",
  "Year 7 ( SMP 1 )",
  "Year 8 ( SMP 2 )",
  "Year 9 ( SMP 3 )",
];

// Tanggal pilihan (Agustus 2025)
const SLOTS_TANGGAL = [
  { label: "Selasa, 19 Agustus 2025", date: "2025-08-19" },
  { label: "Rabu, 20 Agustus 2025",   date: "2025-08-20" },
  { label: "Kamis, 21 Agustus 2025",  date: "2025-08-21" },
  { label: "Jum'at, 22 Agustus 2025", date: "2025-08-22" },
];

// Daftar jam tetap (value dikirim; label ditampilkan).
// onlyFor: batasi slot hanya untuk level tertentu.
const TIME_SLOTS = [
  { value: "07:10-07:20", label: "07.10 - 07.20" },
  { value: "07:20-07:30", label: "07.20 - 07.30" },
  {
    value: "11:40-11:50",
    label: "11.40 - 11.50 (khusus Nursery 1 / Nursery 2)",
    onlyFor: ["Nursery 1 ( Paud 1 )", "Nursery 2 ( Paud 2 )"],
  },
  {
    value: "11:50-12:00",
    label: "11.50 - 12.00 (khusus Nursery 1 / Nursery 2)",
    onlyFor: ["Nursery 1 ( Paud 1 )", "Nursery 2 ( Paud 2 )"],
  },
  {
    value: "12:00-12:10",
    label: "12.00 - 12.10 (khusus Nursery 1, Nursery 2, Kindergarten 1)",
    onlyFor: ["Nursery 1 ( Paud 1 )", "Nursery 2 ( Paud 2 )", "Kindergarten 1 ( TK A )"],
  },
  { value: "13:50-14:00", label: "13.50 - 14.00" },
  { value: "14:00-14:10", label: "14.00 - 14.10" },
  { value: "14:10-14:20", label: "14.10 - 14.20" },
  { value: "14:20-14:30", label: "14.20 - 14.30" },
];

// Key localStorage untuk modal dan slot terpakai
const MODAL_KEY   = "hideInfoModal"; // timestamp jika user klik "jangan tampilkan lagi"
const BOOKED_KEY  = "bookedSlotsByLevel"; 
/* Struktur BOOKED_KEY di localStorage:
{
  "2025-08-19": {
    "Nursery 1 ( Paud 1 )": ["07:10-07:20", "14:00-14:10"],
    "Year 1 ( SD 1 )": ["07:20-07:30"]
  },
  "2025-08-20": { ... }
}
*/


/* ================== UTIL & DOM SHORTCUTS ================== */

const $ = (q, ctx = document) => ctx.querySelector(q);
const $$ = (q, ctx = document) => [...ctx.querySelectorAll(q)];

function getBookedMap(){
  try{
    return JSON.parse(localStorage.getItem(BOOKED_KEY) || "{}");
  }catch{ return {}; }
}
function setBookedMap(obj){
  localStorage.setItem(BOOKED_KEY, JSON.stringify(obj || {}));
}
function addBooked(dateIso, level, jamVal){
  const map = getBookedMap();
  map[dateIso] = map[dateIso] || {};
  map[dateIso][level] = map[dateIso][level] || [];
  if(!map[dateIso][level].includes(jamVal)){
    map[dateIso][level].push(jamVal);
    setBookedMap(map);
  }
}
function isBooked(dateIso, level, jamVal){
  const map = getBookedMap();
  return !!(map?.[dateIso]?.[level]?.includes(jamVal));
}


/* ================== FORM: RENDER UI ================== */

function renderLevels() {
  const sel = $("#level");
  if (!sel) return;
  sel.innerHTML =
    `<option value="">Pilih level</option>` +
    LEVELS.map(l => `<option>${l}</option>`).join("");
}

function renderTanggalChips() {
  const wrap = $("#tanggal-chips");
  if (!wrap) return;
  wrap.innerHTML = "";
  SLOTS_TANGGAL.forEach((s, i) => {
    const el = document.createElement("label");
    el.className = "chip";
    el.innerHTML = `
      <input type="radio" name="tanggal" value="${s.date}" aria-label="${s.label}" />
      <span data-label="${s.label}">${s.label}</span>
    `;
    el.addEventListener("click", () => onSelectTanggal(i, el));
    wrap.appendChild(el);
  });
}

// Render opsi jam berdasarkan level & booked map
function renderJamOptions(currentLevel) {
  const jamSel = $("#jam");
  if (!jamSel) return;

  const dateIso = jamSel.dataset.tanggalIso || ""; // harus sudah terisi dari pemilihan tanggal
  const header = `<option value="">Pilih jam</option>`;

  const opts = TIME_SLOTS.map(slot => {
    const restricted = Array.isArray(slot.onlyFor) && slot.onlyFor.length > 0;
    const blockedByLevel = currentLevel && dateIso && isBooked(dateIso, currentLevel, slot.value);

    const disabledByRestriction = restricted && currentLevel && !slot.onlyFor.includes(currentLevel);
    const disabled = disabledByRestriction || blockedByLevel;

    let label = slot.label;
    if (blockedByLevel) label += " (sudah terisi untuk level ini)";

    return `<option value="${slot.value}" ${disabled ? "disabled" : ""}>${label}</option>`;
  });

  jamSel.innerHTML = header + opts.join("");
  jamSel.disabled = false;
}

function onSelectTanggal(idx, el) {
  // aktifkan chip
  $$(".chip").forEach(c => c.classList.remove("active"));
  el.classList.add("active");

  const slotTanggal = SLOTS_TANGGAL[idx];
  const jamSel = $("#jam");

  // simpan info tanggal untuk dikirim saat submit
  jamSel.dataset.tanggalIso = slotTanggal.date;
  jamSel.dataset.tanggalLabel = slotTanggal.label;

  // render opsi jam sesuai level (jika sudah dipilih)
  renderJamOptions($("#level").value || "");

  // bersihkan error tanggal
  const err = $('[data-error="tanggal"]');
  if (err) err.textContent = "";
}


/* ================== FORM: VALIDASI ================== */

function validate() {
  const errors = {};
  if (!$("#namaSiswa").value.trim()) errors.namaSiswa = "Nama siswa wajib diisi.";
  if (!$("#namaOrtu").value.trim()) errors.namaOrtu = "Nama orang tua wajib diisi.";

  const hp = $("#hp").value.trim();
  if (!/^(?:08|\+62)\d{7,15}$/.test(hp)) {
    errors.hp = "Masukkan nomor HP/WA yang valid (contoh: 08xxxxxxxx atau +62...).";
  }

  const levelVal = $("#level").value;
  const dateIso  = $("#jam").dataset.tanggalIso;
  const jamVal   = $("#jam").value;

  if (!levelVal) errors.level = "Pilih level siswa.";
  if (!dateIso)  errors.tanggal = "Pilih salah satu tanggal yang tersedia.";
  if (!jamVal)   errors.jam = "Pilih jam tersedia.";

  // Cek aturan unik: level yang sama tidak boleh pilih jam yang sama pada tanggal yang sama
  if (levelVal && dateIso && jamVal && isBooked(dateIso, levelVal, jamVal)) {
    errors.jam = "Jam ini sudah terisi untuk level yang sama pada tanggal tersebut. Silakan pilih jam lain.";
  }

  // Tampilkan error
  $$("[data-error]").forEach(el => el.textContent = "");
  for (const k in errors) {
    const el = $(`[data-error="${k}"]`);
    if (el) el.textContent = errors[k];
  }
  return Object.keys(errors).length === 0;
}

function gatherData() {
  return {
    namaSiswa: $("#namaSiswa").value.trim(),
    namaOrtu: $("#namaOrtu").value.trim(),
    hp: $("#hp").value.trim(),
    level: $("#level").value,
    tanggal: $("#jam").dataset.tanggalLabel || "",
    tanggal_iso: $("#jam").dataset.tanggalIso || "",
    jam: $("#jam").value || ""   // contoh: "07:10-07:20"
  };
}


/* ================== FORM: SUBMIT ================== */

function onSubmit(e) {
  e.preventDefault();
  if (!validate()) return;

  const data = gatherData();
  console.log("Payload siap dikirim:", data);

  // ====== GANTI DENGAN BACKEND KAMU (contoh) ======
  // fetch("https://domain-kamu/api/jadwal", {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify(data)
  // }).then(r => r.ok ? ... : ...)

  // Tandai slot ini "terpakai" untuk level tsb pada tanggal tsb (simulasi)
  addBooked(data.tanggal_iso, data.level, data.jam);

  // Tampilkan sukses
  $("#success").style.display = "block";

  // Setelah submit, render ulang opsi jam agar slot barusan langsung nonaktif bila user ganti pikiran
  renderJamOptions(data.level);
}


/* ================== MODAL INFO ================== */

const modal = document.getElementById("infoModal");
const closeBtns = [
  document.getElementById("modalCloseBtn"),
  document.getElementById("modalCloseBtn2"),
].filter(Boolean);
const openInfoBtn = document.getElementById("openInfoBtn"); // mungkin tidak ada (header logo only)
const dontShowAgain = document.getElementById("dontShowAgain");

function openModal() {
  if (!modal) return;
  modal.classList.add("is-open");
  document.body.classList.add("modal-lock");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("is-open");
  document.body.classList.remove("modal-lock");
  modal.setAttribute("aria-hidden", "true");
  if (dontShowAgain?.checked) {
    // Sembunyikan selama 30 hari
    const until = Date.now() + 30 * 24 * 60 * 60 * 1000;
    localStorage.setItem(MODAL_KEY, String(until));
  }
}

function initModal() {
  if (!modal) return;
  const until = Number(localStorage.getItem(MODAL_KEY) || 0);
  if (!until || Date.now() > until) {
    openModal();
  }
  closeBtns.forEach(btn => btn?.addEventListener("click", closeModal));
  modal.querySelector(".modal__backdrop")?.addEventListener("click", closeModal);
  openInfoBtn?.addEventListener("click", openModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
  });
}


/* ================== EVENT & STARTUP ================== */

function boot() {
  // Render UI dasar
  renderLevels();
  renderTanggalChips();

  // Pastikan select jam nonaktif sampai tanggal dipilih
  const jamSel = $("#jam");
  if (jamSel) {
    jamSel.innerHTML = `<option value="">Pilih tanggal terlebih dahulu</option>`;
    jamSel.disabled = true;
  }

  // Level berubah -> jika tanggal sudah dipilih, render ulang opsi jam
  $("#level")?.addEventListener("change", () => {
    const jamSel2 = $("#jam");
    if (jamSel2?.dataset.tanggalIso) {
      renderJamOptions($("#level").value || "");
      $("#jam").value = ""; // reset pilihan jam setelah filter
    }
  });

  // Submit
  $("#form")?.addEventListener("submit", onSubmit);

  // Modal
  initModal();
}

// Jalankan saat DOM siap
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
