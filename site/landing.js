const daftar = document.querySelector("#katalog");
const template = document.querySelector("#kartu-tema");
const skeleton = document.querySelector("#kartu-memuat");
const cari = document.querySelector("#cari-tema");
const hapusCari = document.querySelector("#hapus-cari");
const urut = document.querySelector("#urut-tema");
const hitung = document.querySelector("#jumlah-tema");
const statusKatalog = document.querySelector("#status-katalog");
const panelKosong = document.querySelector("#katalog-kosong");
const pesanKosong = document.querySelector("#pesan-kosong");
const pulihkan = document.querySelector("#pulihkan-katalog");
let temaPublik = katalog;
let layananKatalog;

function tampilkanPesan(pesan, aksi = "") {
  panelKosong.hidden = !pesan;
  pesanKosong.textContent = pesan;
  pulihkan.hidden = !aksi;
  pulihkan.textContent = aksi;
}

function buatKartu(item, index) {
  const kartu = template.content.cloneNode(true);
  const gambar = kartu.querySelector("img");
  const placeholder = kartu.querySelector(".art-placeholder");
  const urlGambar = item.thumbnail && urlThumbnail(item.thumbnail, layananKatalog);
  const sembunyikanGambar = () => {
    gambar.hidden = true;
    placeholder.hidden = false;
  };
  gambar.alt = `Thumbnail ${item.judul}`;
  gambar.loading = index < 3 ? "eager" : "lazy";
  gambar.addEventListener("error", sembunyikanGambar, { once: true });
  if (urlGambar) gambar.src = urlGambar;
  else sembunyikanGambar();

  const versi = kartu.querySelector(".version");
  versi.textContent = item.versi || "";
  versi.hidden = !item.versi;
  kartu.querySelector("h3").textContent = item.judul;

  const url = urlTujuan(item.tujuan);
  if (url) {
    const area = kartu.querySelector(".art");
    const tautanGambar = document.createElement("a");
    tautanGambar.className = area.className;
    tautanGambar.href = url;
    tautanGambar.setAttribute("aria-label", `Buka link ${item.judul}`);
    tautanGambar.append(...area.childNodes);
    area.replaceWith(tautanGambar);

    const tautanUnduh = kartu.querySelector(".card-link");
    tautanUnduh.href = url;
    tautanUnduh.hidden = false;
    tautanUnduh.setAttribute("aria-label", `${tautanUnduh.textContent} ${item.judul}`);
    kartu.querySelector(".unavailable").hidden = true;
  }
  return kartu;
}

function tampilkanTema() {
  const kata = cari.value.trim().toLocaleLowerCase("id");
  const tampil = temaPublik.filter(item =>
    `${item.judul} ${item.versi || ""}`.toLocaleLowerCase("id").includes(kata));
  if (urut.value === "name") tampil.sort((a, b) => a.judul.localeCompare(b.judul, "id"));

  hapusCari.hidden = !cari.value;
  hitung.hidden = false;
  hitung.textContent = kata ? `${tampil.length} dari ${temaPublik.length} tema` : `${temaPublik.length} tema`;
  const kartu = document.createDocumentFragment();
  for (const [index, item] of tampil.entries()) kartu.append(buatKartu(item, index));
  daftar.replaceChildren(kartu);

  if (tampil.length) tampilkanPesan("");
  else if (kata) tampilkanPesan("Tema yang cocok belum ditemukan.", "Hapus pencarian");
  else tampilkanPesan("Belum ada tema yang tayang.");
}

function bersihkanPencarian() {
  cari.value = "";
  tampilkanTema();
  cari.focus();
}

async function muatKatalog() {
  if (!window.kangOcitConfig.supabaseUrl.trim()) {
    tampilkanTema();
    return;
  }

  tampilkanPesan("");
  statusKatalog.textContent = "Memuat katalog…";
  daftar.setAttribute("aria-busy", "true");
  hitung.hidden = true;
  cari.disabled = true;
  urut.disabled = true;
  daftar.replaceChildren(...Array.from({ length: 3 }, () => skeleton.content.cloneNode(true)));
  try {
    layananKatalog = await bukaSupabase();
    if (!layananKatalog) throw new Error("Konfigurasi Supabase belum lengkap.");
    const { data, error } = await layananKatalog.from("catalog_themes")
      .select(kolomTema).eq("published", true).order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (error) throw error;
    temaPublik = data;
    statusKatalog.textContent = "";
    tampilkanTema();
    cari.disabled = false;
    urut.disabled = false;
  } catch {
    daftar.replaceChildren();
    statusKatalog.textContent = "Katalog gagal dimuat.";
    tampilkanPesan("Katalog gagal dimuat.", "Coba lagi");
  } finally {
    daftar.setAttribute("aria-busy", "false");
  }
}

let klikLogo = 0;
let pengaturKlik;
document.querySelector("#logo-footer").addEventListener("click", () => {
  clearTimeout(pengaturKlik);
  if (++klikLogo === 3) {
    const akses = document.querySelector("#akses-admin");
    akses.hidden = false;
    akses.focus();
    klikLogo = 0;
  } else {
    pengaturKlik = setTimeout(() => { klikLogo = 0; }, 1800);
  }
});

cari.addEventListener("input", tampilkanTema);
urut.addEventListener("change", tampilkanTema);
hapusCari.addEventListener("click", bersihkanPencarian);
pulihkan.addEventListener("click", () => {
  if (cari.disabled) muatKatalog();
  else bersihkanPencarian();
});
muatKatalog();
