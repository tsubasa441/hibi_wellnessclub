import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { getTodayJst } from "@/lib/date";
import { validateLinkItem } from "@/lib/linkItems";

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }
  if (!(await isAdmin(supabase, user.id))) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const result = validateLinkItem(await req.json().catch(() => null), getTodayJst());
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const { error } = await supabase.from("link_items").insert(result.values);
  if (error) {
    return NextResponse.json({ error: "追加に失敗しました" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
