"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export interface LoginActionState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Periksa kembali email dan kata sandi.",
    };
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Email atau kata sandi salah." };
  }

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .single();

  if (profileErr || !profile) {
    await supabase.auth.signOut();
    return { error: "Profil pengguna tidak ditemukan. Hubungi Owner." };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Akun Anda dinonaktifkan. Hubungi Owner." };
  }

  redirect(profile.role === "owner" ? "/dashboard" : "/kasir");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
