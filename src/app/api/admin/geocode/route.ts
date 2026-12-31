import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { GEOCODE_ERRORS, geocodeAddress } from "@/lib/geocode";
import { isOnMap } from "@/lib/siteEvents";

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  if (!(await isAdmin(supabase, user.id))) return NextResponse.json({ error: "権限がありません" }, { status: 403 });

  const { address } = (await req.json()) as { address?: unknown };
  if (typeof address !== "string" || !address.trim() || address.trim().length > 200) {
    return NextResponse.json({ error: "住所を1〜200文字で入力してください" }, { status: 400 });
  }
  const result = await geocodeAddress(address.trim());
  if (result.status !== "ok") {
    return NextResponse.json({ error: GEOCODE_ERRORS[result.status] }, { status: result.status === "not_found" ? 400 : 502 });
  }
  return NextResponse.json({ address: result.address, lng: result.lng, lat: result.lat, onMap: isOnMap(result.lng, result.lat) });
}
