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
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const username = data.user?.user_metadata?.username;
      const destination =
        typeof username === "string" && username.trim() ? "/studio" : next;

      return NextResponse.redirect(`${siteUrl}${destination}`);
    }
  }

  return NextResponse.redirect(`${siteUrl}/sign-in?error=google`);
}
