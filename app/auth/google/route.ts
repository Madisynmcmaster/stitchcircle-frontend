import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { siteUrl } from "../../../lib/supabase/config";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=/username`,
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(`${siteUrl}/sign-in?error=google`);
  }

  return NextResponse.redirect(data.url);
}
