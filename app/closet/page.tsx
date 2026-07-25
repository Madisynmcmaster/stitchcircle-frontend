import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export default async function ClosetPage() {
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

  return (
    <main
      className="destination-page destination-page--closet"
      aria-label="Closet"
    >
      <p className="destination-page__greeting">Howdy, {username}</p>
    </main>
  );
}
