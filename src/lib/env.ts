export const MENU_IMAGES_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_MENU_BUCKET?.trim() || "menu-images";

export function getSupabaseConfig(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Kredensial Supabase (NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY) belum dikonfigurasi di .env.local."
    );
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && anonKey);
}

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function getStoreConfig() {
  return {
    name: process.env.NEXT_PUBLIC_STORE_NAME?.trim() || "Warkop Andalan 19",
    address:
      process.env.NEXT_PUBLIC_STORE_ADDRESS?.trim() ||
      "Jl. Andalan No. 19, Jakarta",
    phone: process.env.NEXT_PUBLIC_STORE_PHONE?.trim() || "0812-0000-1919",
  };
}
