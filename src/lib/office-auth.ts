import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireOfficeUser() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

  if (profileError || !profile) {
    redirect("/");
  }

  if (profile.is_active !== true) {
    redirect("/");
  }

  if (profile.role === "owner") {
    redirect("/dashboard");
  }

  if (
    profile.role !== "purchase_manager" ||
    !profile.branch_code
  ) {
    redirect("/");
  }

  const { data: branch, error: branchError } =
    await supabase
      .from("locations")
      .select("*")
      .eq("branch_code", profile.branch_code)
      .single();

  if (
    branchError ||
    !branch ||
    branch.active !== true
  ) {
    redirect("/");
  }

  return {
    supabase,
    user,
    profile,
    branch,
  };
}