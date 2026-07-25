"use server";

import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

const MAX_USERNAME_LENGTH = 24;
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/;

export async function saveUsername(formData: FormData) {
  const submittedUsername = formData.get("username");

  if (typeof submittedUsername !== "string") {
    redirect("/username?error=invalid");
  }

  const username = submittedUsername.trim();

  if (
    !username ||
    username.length > MAX_USERNAME_LENGTH ||
    !PRINTABLE_ASCII.test(username)
  ) {
    redirect("/username?error=invalid");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { error } = await supabase.auth.updateUser({
    data: { username },
  });

  if (error) {
    redirect("/username?error=save");
  }

  redirect("/studio");
}
