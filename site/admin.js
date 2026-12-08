const statusAdmin = document.querySelector("#status-admin");
const statusLogin = document.querySelector("#status-login");
const statusTema = document.querySelector("#status-tema");
const statusDaftar = document.querySelector("#status-daftar");
const panelLogin = document.querySelector("#panel-login");
const panelAdmin = document.querySelector("#panel-admin");
const login = document.querySelector("#form-login");
const form = document.querySelector("#form-tema");
const kolom = form.elements;
const daftarAdmin = document.querySelector("#daftar-admin");
const keluar = document.querySelector("#keluar");
const batal = document.querySelector("#batal-edit");
const preview = document.querySelector("#preview-thumbnail");
const ekstensiGambar = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
let layanan;
let diedit;
let idBaru;
let previewLokal;
let menyimpan = false;

function pesan(elemen, teks = "", gagal = false) {
  elemen.textContent = teks;
  elemen.hidden = !teks;
  elemen.dataset.error = String(gagal);
}

function ubahPreview(url, lokal = false) {
  if (previewLokal) URL.revokeObjectURL(previewLokal);
  previewLokal = lokal ? url : null;
  preview.hidden = !url;
  if (url) preview.src = url;
  else preview.removeAttribute("src");
}

function mulaiForm(tema) {
  form.reset();
  diedit = tema;
  idBaru = null;
  kolom.judul.value = tema?.judul ?? "";
  kolom.versi.value = tema?.versi ?? "";
  kolom.tujuan.value = tema?.tujuan ?? "";
  kolom.published.checked = tema?.published ?? true;
  kolom.thumbnail.required = !tema;
  kolom.thumbnail.setCustomValidity("");
  document.querySelector("#judul-form").textContent = tema ? "Edit tema" : "Tambah tema";
  batal.hidden = !tema;
  ubahPreview(tema && urlThumbnail(tema.thumbnail, layanan));
  pesan(statusTema);
}

function tampilkanLogin() {
  panelAdmin.hidden = true;
  panelLogin.hidden = false;
  keluar.disabled = false;
  daftarAdmin.replaceChildren();
  mulaiForm();
  login.reset();
  pesan(statusAdmin);
}

async function muatDaftar() {
  pesan(statusDaftar, "Memuat daftar tema…");
  try {
    const { data, error } = await layanan.from("catalog_themes").select(kolomTema)
      .order("created_at", { ascending: false }).order("id", { ascending: false });
    if (error) throw error;
    if (panelAdmin.hidden) return;
    daftarAdmin.replaceChildren();
    for (const tema of data) {
      const item = document.createElement("li");
      item.className = "admin-row";
      const gambar = document.createElement("img");
      gambar.src = urlThumbnail(tema.thumbnail, layanan);
      gambar.alt = "";
      gambar.loading = "lazy";
      const detail = document.createElement("div");
      const judul = document.createElement("strong");
      judul.textContent = tema.judul;
      const metadata = document.createElement("small");
      metadata.textContent = [tema.versi, tema.published ? "Tayang" : "Disembunyikan"].filter(Boolean).join(" · ");
      detail.append(judul, metadata);
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button";
      edit.textContent = "Edit";
      edit.setAttribute("aria-label", `Edit ${tema.judul}`);
      edit.addEventListener("click", () => {
        if (menyimpan) return;
        mulaiForm(tema);
        kolom.judul.focus();
      });
      item.append(gambar, detail, edit);
      daftarAdmin.append(item);
    }
    pesan(statusDaftar, data.length ? "" : "Belum ada tema.");
  } catch {
    pesan(statusDaftar, "Daftar tema gagal dimuat. Coba muat ulang halaman.", true);
  }
}

async function bukaDashboard() {
  const { data: admin, error } = await layanan.rpc("is_catalog_admin");
  if (error) throw new Error("Akses admin gagal diperiksa. Coba lagi.");
  if (!admin) {
    await layanan.auth.signOut({ scope: "local" });
    tampilkanLogin();
    pesan(statusLogin, "Akun ini tidak punya akses admin.", true);
    return;
  }
  panelLogin.hidden = true;
  panelAdmin.hidden = false;
  pesan(statusAdmin);
  login.reset();
  await muatDaftar();
}

login.addEventListener("submit", async event => {
  event.preventDefault();
  const tombol = event.submitter;
  const { email, password } = login.elements;
  tombol.disabled = true;
  pesan(statusLogin, "Memeriksa akun…");
  try {
    const { error } = await layanan.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
    if (error) {
      const teks = error.code === "invalid_credentials" ? "Email atau kata sandi salah." : "Gagal masuk. Coba lagi.";
      throw new Error(teks);
    }
    pesan(statusLogin);
    await bukaDashboard();
  } catch (error) {
    password.value = "";
    pesan(statusLogin, error.message, true);
  } finally {
    tombol.disabled = false;
  }
});

keluar.addEventListener("click", async () => {
  keluar.disabled = true;
  try {
    const { error } = await layanan.auth.signOut({ scope: "local" });
    if (error) throw error;
    tampilkanLogin();
  } catch {
    pesan(statusAdmin, "Gagal keluar. Coba lagi.", true);
  } finally {
    keluar.disabled = false;
  }
});

batal.addEventListener("click", () => mulaiForm());
kolom.thumbnail.addEventListener("change", () => {
  const file = kolom.thumbnail.files[0];
  kolom.thumbnail.setCustomValidity("");
  if (file) {
    if (!ekstensiGambar[file.type] || file.size === 0 || file.size > 6 * 1024 * 1024) {
      kolom.thumbnail.setCustomValidity("Pilih gambar JPG, PNG, atau WebP dengan ukuran maksimal 6 MB.");
      kolom.thumbnail.reportValidity();
      ubahPreview(diedit && urlThumbnail(diedit.thumbnail, layanan));
      return;
    }
    ubahPreview(URL.createObjectURL(file), true);
  } else {
    ubahPreview(diedit && urlThumbnail(diedit.thumbnail, layanan));
  }
});

async function simpanThumbnail(file) {
  const path = `uploads/${crypto.randomUUID()}.${ekstensiGambar[file.type]}`;
  const { error } = await layanan.storage.from(bucketThumbnail)
    .upload(path, file, { contentType: file.type, cacheControl: "86400", upsert: false });
  if (error) throw new Error("Thumbnail gagal diunggah. Coba lagi.");
  return path;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (menyimpan) return;
  const judul = kolom.judul.value.trim();
  const versi = kolom.versi.value.trim();
  const tujuan = kolom.tujuan.value.trim();
  const published = kolom.published.checked;
  const file = kolom.thumbnail.files[0];
  const entri = diedit;
  if (!judul || (tujuan && !urlTujuan(tujuan))) {
    pesan(statusTema, "Isi judul dan gunakan link yang diawali https:// atau http://.", true);
    return;
  }

  menyimpan = true;
  for (const kontrol of kolom) kontrol.disabled = true;
  keluar.disabled = true;
  pesan(statusTema, "Menyimpan tema…");
  try {
    const thumbnail = file ? await simpanThumbnail(file) : entri.thumbnail;
    const tabel = layanan.from("catalog_themes");
    const nilai = { judul, versi, tujuan, thumbnail, published };
    let operasi;
    if (entri) {
      operasi = tabel.update(nilai).eq("id", entri.id).eq("updated_at", entri.updated_at);
    } else {
      idBaru ??= crypto.randomUUID();
      operasi = tabel.insert({ id: idBaru, ...nilai });
    }
    const { data, error } = await operasi.select("id").maybeSingle();
    if (error?.code === "23505") throw new Error("Tema ini sudah tersimpan. Muat ulang untuk melanjutkan.");
    if (error) throw new Error("Tema gagal disimpan. Coba lagi.");
    if (!data) throw new Error("Tema sudah diubah di tempat lain. Muat ulang lalu buka tema lagi.");
    mulaiForm();
    pesan(statusTema, published ? "Tema tersimpan dan tayang di katalog." : "Tema tersimpan dan disembunyikan.");
    await muatDaftar();
  } catch (error) {
    pesan(statusTema, error.message, true);
  } finally {
    menyimpan = false;
    for (const kontrol of kolom) kontrol.disabled = false;
    keluar.disabled = false;
  }
});

async function mulaiAdmin() {
  try {
    layanan = await bukaSupabase({ admin: true });
    if (!layanan) {
      tampilkanLogin();
      for (const kontrol of login.elements) kontrol.disabled = true;
      pesan(statusLogin, "Login admin belum aktif. Hubungkan Supabase ke Vercel lalu deploy ulang.", true);
      return;
    }
    const { data, error } = await layanan.auth.getSession();
    if (error) throw error;
    if (data.session) await bukaDashboard();
    else tampilkanLogin();
    layanan.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") tampilkanLogin();
    });
  } catch {
    pesan(statusAdmin, "Dashboard gagal tersambung. Periksa konfigurasi dan muat ulang halaman.", true);
  }
}

mulaiAdmin();
