import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/database";

export async function getCurrentUser(): Promise<UserProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, nama, role, is_active, created_at")
    .eq("id", user.id)
    .single();

  if (error || !profile || !profile.is_active) {
    return null;
  }

  return {
    id: profile.id,
    nama: profile.nama,
    email: user.email ?? undefined,
    role: profile.role === "owner" ? "owner" : "kasir",
    is_active: profile.is_active,
    created_at: profile.created_at,
  };
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireOwner(): Promise<UserProfile> {
  const user = await requireUser();
  if (user.role !== "owner") {
    redirect("/kasir");
  }
  return user;
}
