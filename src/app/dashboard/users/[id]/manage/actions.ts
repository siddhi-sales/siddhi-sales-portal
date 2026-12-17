"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOwner } from "@/lib/owner-auth";
import { validatePassword } from "@/lib/password-validation";

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export async function resetUserPassword(
  formData: FormData
) {
  await requireOwner();

  const id = String(formData.get("id") || "");

  const password = String(
    formData.get("password") || ""
  );

  const confirmPassword = String(
    formData.get("confirm_password") || ""
  );

  if (!validId(id)) {
    redirect("/dashboard/users");
  }

  const page = `/dashboard/users/${id}/manage`;

  const passwordError = validatePassword(
    password,
    confirmPassword
  );

  if (passwordError) {
    redirect(
      `${page}?error=${encodeURIComponent(passwordError)}`
    );
  }

  const admin = createAdminClient();

  const { data: account, error: accountError } =
    await admin
      .from("profiles")
      .select("id, role")
      .eq("id", id)
      .single();

  if (
    accountError ||
    account?.role !== "purchase_manager"
  ) {
    redirect(`${page}?error=Invalid+purchase+manager`);
  }

  const { error } =
    await admin.auth.admin.updateUserById(id, {
      password,
    });

  if (error) {
    redirect(`${page}?error=Unable+to+reset+password`);
  }

  revalidatePath(page);

  redirect(`${page}?password_reset=1`);
}

export async function changeUserStatus(
  formData: FormData
) {
  const { supabase } = await requireOwner();

  const id = String(formData.get("id") || "");

  const status = String(
    formData.get("status") || ""
  );

  if (!validId(id)) {
    redirect("/dashboard/users");
  }

  const page = `/dashboard/users/${id}/manage`;

  if (status !== "active" && status !== "inactive") {
    redirect(`${page}?error=Invalid+account+status`);
  }

  const isActive = status === "active";

  const { error } = await supabase.rpc(
    "set_purchase_manager_status",
    {
      p_user_id: id,
      p_is_active: isActive,
    }
  );

  if (error) {
    redirect(
      `${page}?error=Unable+to+update+account+status`
    );
  }

  revalidatePath("/dashboard/users");
  revalidatePath(page);

  redirect(`${page}?status_updated=1`);
}

export async function changeUserEmail(
  formData: FormData
) {
  await requireOwner();

  const id = String(formData.get("id") || "");

  const newEmail = String(
    formData.get("new_email") || ""
  ).trim().toLowerCase();

  const confirmEmail = String(
    formData.get("confirm_email") || ""
  ).trim().toLowerCase();

  if (!validId(id)) {
    redirect("/dashboard/users");
  }

  const page = `/dashboard/users/${id}/manage`;

  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    !emailPattern.test(newEmail) ||
    newEmail.length > 254
  ) {
    redirect(`${page}?error=Invalid+email+address`);
  }

  if (newEmail !== confirmEmail) {
    redirect(`${page}?error=Email+addresses+do+not+match`);
  }

  if (formData.get("confirm_email_change") !== "yes") {
    redirect(`${page}?error=Please+confirm+email+ownership`);
  }

  const admin = createAdminClient();

  const { data: account, error: accountError } =
    await admin
      .from("profiles")
      .select("id, role, email")
      .eq("id", id)
      .single();

  if (
    accountError ||
    account?.role !== "purchase_manager"
  ) {
    redirect(`${page}?error=Invalid+purchase+manager`);
  }

  const {
    data: authAccount,
    error: authError,
  } = await admin.auth.admin.getUserById(id);

  if (authError || !authAccount.user) {
    redirect(`${page}?error=Unable+to+verify+account`);
  }

  if (
    authAccount.user.email?.toLowerCase() === newEmail
  ) {
    redirect(
      `${page}?error=New+email+is+the+same+as+current+email`
    );
  }

  const { data: existingUser, error: lookupError } =
    await admin
      .from("profiles")
      .select("id")
      .eq("email", newEmail)
      .neq("id", id)
      .limit(1)
      .maybeSingle();

  if (lookupError) {
    redirect(
      `${page}?error=Unable+to+check+email+availability`
    );
  }

  if (existingUser) {
    redirect(`${page}?error=Email+address+already+in+use`);
  }

  const { error: updateError } =
    await admin.auth.admin.updateUserById(id, {
      email: newEmail,
      email_confirm: true,
    });

  if (updateError) {
    redirect(
      `${page}?error=Unable+to+update+email.+Check+email+availability.`
    );
  }

  const {
    data: updatedProfile,
    error: syncError,
  } = await admin
    .from("profiles")
    .select("email")
    .eq("id", id)
    .single();

  revalidatePath("/dashboard/users");
  revalidatePath(page);

  if (
    syncError ||
    updatedProfile?.email?.toLowerCase() !== newEmail
  ) {
    redirect(
      `${page}?error=Login+email+updated+but+profile+synchronization+could+not+be+verified`
    );
  }

  redirect(`${page}?email_updated=1`);
}