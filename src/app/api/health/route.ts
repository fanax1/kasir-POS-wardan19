import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        app: "wardan-pos",
        mode: "supabase",
        error: "Supabase belum dikonfigurasi di .env.local.",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.getSession();
    if (error) {
      return NextResponse.json(
        {
          ok: false,
          app: "wardan-pos",
          mode: "supabase",
          error: error.message,
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      app: "wardan-pos",
      mode: "supabase",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        app: "wardan-pos",
        mode: "supabase",
        error: err instanceof Error ? err.message : "Koneksi Supabase gagal.",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
