import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import EmbroideredUsernameInput from "./embroidered-username-input";

export default async function UsernamePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims?.sub) {
    redirect("/sign-in");
  }

  return (
    <main className="username-page">
      <div className="username-page__artboard">
        <img
          className="username-page__image"
          src="/username.svg"
          alt="Please create your username, embroidered in navy thread on white cloth"
          draggable={false}
        />
        <EmbroideredUsernameInput />
      </div>
    </main>
  );
}
