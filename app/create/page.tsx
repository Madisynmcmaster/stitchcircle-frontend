import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import BodyProfileStudio from "./body-profile-studio";
import { blueRingDataUrl } from "./blue-ring";

export default async function CreatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const savedUsername = user.user_metadata?.username;
  const username =
    typeof savedUsername === "string" && savedUsername.trim()
      ? savedUsername
      : "friend";

  return <BodyProfileStudio username={username} ringSrc={blueRingDataUrl} />;
}
