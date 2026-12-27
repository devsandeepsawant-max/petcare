import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import globalStore from "@/lib/data/store";

export async function GET() {
  const petsCount = globalStore.getAllPets().length;
  return NextResponse.json({
    databaseConnected: isSupabaseConfigured,
    storageMode: isSupabaseConfigured ? "supabase-postgresql" : "local-json-persistence",
    petsCount,
  });
}

