const daftar = document.querySelector("#katalog");
const template = document.querySelector("#kartu-tema");
const cari = document.querySelector("#cari-tema");
const urut = document.querySelector("#urut-tema");
const hitung = document.querySelector("#jumlah-tema");
const statusKatalog = document.querySelector("#status-katalog");
let temaPublik = katalog;
let layananKatalog;

function tampilkanTema() {
  const kata = cari.value.trim().toLocaleLowerCase("id");
  const tampil = temaPublik.filter(item =>
    `${item.judul} ${item.versi || ""}`.toLocaleLowerCase("id").includes(kata));
  if (urut.value === "name") tampil.sort((a, b) => a.judul.localeCompare(b.judul, "id"));
  daftar.classList.toggle("featured", temaPublik.length === 1);
  daftar.replaceChildren();
  hitung.textContent = kata ? `${tampil.length} dari ${temaPublik.length} tema` : `${temaPublik.length} tema`;

  for (const [index, item] of tampil.entries()) {
    const kartu = template.content.cloneNode(true);
    const gambar = kartu.querySelector("img");
    gambar.src = urlThumbnail(item.thumbnail, layananKatalog);
    gambar.alt = `Thumbnail ${item.judul}`;
    gambar.loading = index === 0 ? "eager" : "lazy";
    const versi = kartu.querySelector(".version");
    versi.textContent = item.versi;
    versi.hidden = !item.versi;
    kartu.querySelector("h3").textContent = item.judul;

    const url = urlTujuan(item.tujuan);
    if (url) {
      const area = kartu.querySelector(".art");
      const tautanGambar = document.createElement("a");
      tautanGambar.className = "art";
      tautanGambar.href = url;
      area.replaceWith(tautanGambar);
      tautanGambar.append(gambar);

      const tombol = document.createElement("a");
      tombol.className = "button primary";
      tombol.href = url;
      tombol.textContent = "Buka link";
      tombol.setAttribute("aria-label", `Buka link ${item.judul}`);
      kartu.querySelector(".unavailable").replaceWith(tombol);
    }
    daftar.append(kartu);
  }

  if (!tampil.length) {
    const pesan = document.createElement("p");
    pesan.className = "notice";
    pesan.textContent = kata ? "Tema yang lo cari belum ditemukan." : "Belum ada tema yang tayang.";
    daftar.append(pesan);
  }
}

async function muatKatalog() {
  if (!window.kangOcitConfig.supabaseUrl.trim()) {
    tampilkanTema();
    return;
  }

  statusKatalog.hidden = false;
  statusKatalog.textContent = "Memuat katalog…";
  cari.disabled = true;
  urut.disabled = true;
  try {
    layananKatalog = await bukaSupabase();
    if (!layananKatalog) throw new Error("Konfigurasi Supabase belum lengkap.");
    const { data, error } = await layananKatalog.from("catalog_themes")
      .select(kolomTema).eq("published", true).order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (error) throw error;
    temaPublik = data;
    tampilkanTema();
    statusKatalog.hidden = true;
    cari.disabled = false;
    urut.disabled = false;
  } catch {
    temaPublik = [];
    statusKatalog.textContent = "Katalog gagal dimuat. Coba muat ulang halaman.";
    statusKatalog.dataset.error = "true";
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
muatKatalog();
