import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { siteUrl } from "../../../lib/supabase/config";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/username";

  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/username";
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${siteUrl}${next}`);
    }
  }

  return NextResponse.redirect(`${siteUrl}/sign-in?error=google`);
}
