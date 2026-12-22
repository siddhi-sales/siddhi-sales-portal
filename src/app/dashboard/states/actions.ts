
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateStateManager(
  formData: FormData
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.role !== "owner" ||
    !profile.is_active
  ) {
    redirect("/");
  }

  const regionId = String(
    formData.get("region_id") || ""
  ).trim();

  const managerName = String(
    formData.get("manager_name") || ""
  ).trim();

  const managerEmail = String(
    formData.get("manager_email") || ""
  ).trim().toLowerCase();

  if (!regionId || !managerName || !managerEmail) {
    redirect("/dashboard/states?error=required");
  }

  const { error } = await supabase.rpc(
    "update_state_manager",
    {
      p_region_id: regionId,
      p_manager_name: managerName,
      p_manager_email: managerEmail,
    }
  );

  if (error) {
    console.error("State manager update failed:", error);
    redirect("/dashboard/states?error=save");
  }

  revalidatePath("/dashboard/states");

  redirect("/dashboard/states?success=1");
}
