const bucketThumbnail = "catalog-thumbnails";
const kolomTema = "id,judul,versi,thumbnail,tujuan,published,created_at,updated_at";
let sdkSupabase;

async function bukaSupabase({ admin = false } = {}) {
  const { supabaseUrl, supabasePublishableKey } = window.kangOcitConfig;
  if (!supabaseUrl.trim() || !supabasePublishableKey.trim()) return null;
  sdkSupabase ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
    script.integrity = "sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV";
    script.crossOrigin = "anonymous";
    script.onload = () => resolve(window.supabase);
    script.onerror = () => {
      script.remove();
      sdkSupabase = undefined;
      reject(new Error("Gagal memuat Supabase."));
    };
    document.head.append(script);
  });
  const sdk = await sdkSupabase;
  return sdk.createClient(supabaseUrl.trim(), supabasePublishableKey.trim(), {
    auth: { persistSession: admin, autoRefreshToken: admin, detectSessionInUrl: false },
  });
}

function urlTujuan(teks) {
  try {
    const url = new URL(teks);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function urlThumbnail(path, client) {
  return path.startsWith("assets/") ? "./" + path :
    client?.storage.from(bucketThumbnail).getPublicUrl(path).data.publicUrl;
}
