import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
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

  return (
    <main
      className="destination-page destination-page--create"
      aria-label="Create"
    >
      <div className="create-ring">
        <img
          className="create-ring__image"
          src={blueRingDataUrl}
          alt=""
          aria-hidden="true"
        />
        <p className="destination-page__greeting">Howdy, {username}</p>
      </div>
    </main>
  );
}
