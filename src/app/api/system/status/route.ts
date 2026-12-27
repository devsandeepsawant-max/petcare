import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import globalStore from "@/lib/data/store";

export async function GET() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    "";

  let supabaseReachable = false;
  let schemaReady = false;
  let schemaError: string | null = null;

  if (isSupabaseConfigured && supabaseUrl && supabaseKey) {
    try {
      const client = createClient(supabaseUrl, supabaseKey);
      const { error } = await client.from("pets").select("id").limit(1);
      supabaseReachable = true;
      if (!error) {
        schemaReady = true;
      } else {
        schemaError = error.message;
      }
    } catch (err: any) {
      schemaError = err?.message || "Failed to reach Supabase";
    }
  }

  const petsCount = globalStore.getAllPets().length;
  return NextResponse.json({
    envConfigured: isSupabaseConfigured,
    supabaseReachable,
    schemaReady,
    schemaError,
    databaseConnected: isSupabaseConfigured && schemaReady,
    storageMode:
      isSupabaseConfigured && schemaReady
        ? "supabase-postgresql"
        : "local-json-persistence",
    petsCount,
  });
}
