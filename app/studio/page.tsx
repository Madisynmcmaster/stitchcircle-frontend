import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export default async function StudioPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims?.sub) {
    redirect("/sign-in");
  }

  return (
    <main className="room">
      <img
        className="room__image room__image--base"
        src="/room1.svg"
        alt="White cloth embroidered in blue with Create and Closet"
      />
      <Link
        className="room__choice room__choice--create"
        href="/create"
        aria-label="Open Create"
      />
      <Link
        className="room__choice room__choice--closet"
        href="/closet"
        aria-label="Open Closet"
      />
      <img
        className="room__image room__image--hover room__image--create"
        src="/room1-create-hover.svg"
        alt=""
        aria-hidden="true"
      />
      <img
        className="room__image room__image--hover room__image--closet"
        src="/room1-closet-hover.svg"
        alt=""
        aria-hidden="true"
      />
    </main>
  );
}
