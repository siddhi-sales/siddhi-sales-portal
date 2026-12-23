
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getApprovalConfig } from "@/lib/approval/config";
import { createApprovalToken } from "@/lib/approval/token";
import { sendApprovalEmail } from "@/lib/approval/send-approval-email";

export const runtime = "nodejs";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {

    let config: ReturnType<typeof getApprovalConfig>;

    try {
      config = getApprovalConfig();
    } catch {
      console.error(
        "Approval service configuration is invalid."
      );

      return NextResponse.json(
        {
          error: "Approval service is not configured."
        },
        { status: 503 }
      );
    }

    if (
      request.headers.get("origin") !== config.appUrl
    ) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (
      !profile ||
      profile.role !== "purchase_manager" ||
      !profile.is_active
    ) {
      return NextResponse.json(
        { error: "Access denied." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid order request." },
        { status: 400 }
      );
    }

    const { items, remarks, requestId } = body;

    if (
      typeof requestId !== "string" ||
      !UUID_PATTERN.test(requestId) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 500
    ) {
      return NextResponse.json(
        { error: "Invalid order request." },
        { status: 400 }
      );
    }

    if (
      remarks != null &&
      (
        typeof remarks !== "string" ||
        remarks.length > 2000
      )
    ) {
      return NextResponse.json(
        { error: "Invalid order remarks." },
        { status: 400 }
      );
    }

    const productIds = new Set<string>();

    for (const item of items) {
      if (
        !item ||
        typeof item.product_id !== "string" ||
        !UUID_PATTERN.test(item.product_id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 2147483647 ||
        productIds.has(item.product_id.toLowerCase())
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity." },
          { status: 400 }
        );
      }

      productIds.add(
        item.product_id.toLowerCase()
      );
    }

    const cleanItems = items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
    }));

    const approvalId = randomUUID();

    const { tokenHash } =
      createApprovalToken(approvalId);

    const admin = createAdminClient();

    const { data, error } = await admin.rpc(
      "server_submit_order_for_approval",
      {
        p_user_id: user.id,
        p_items: cleanItems,
        p_remarks: remarks?.trim() || null,
        p_request_id: requestId,
        p_approval_id: approvalId,
        p_token_hash: tokenHash,
      }
    );

    if (error || !data?.order_id) {
      console.error(
        "Approval submission failed:",
        error?.code
      );

      return NextResponse.json(
        {
          error:
            "Unable to submit order. Check budget and state manager configuration.",
        },
        { status: 400 }
      );
    }

    let emailStatus = "pending";

    try {
      const result = await sendApprovalEmail(
        data.order_id
      );

      emailStatus = result.status;

      if (emailStatus === "not_claimed") {
        const { data: queuedEmail } = await admin
          .from("email_outbox")
          .select("delivery_status")
          .eq("order_id", data.order_id)
          .eq("email_type", "approval_request")
          .maybeSingle();

        emailStatus =
          queuedEmail?.delivery_status || "pending";
      }

    } catch {
      console.error(
        "Approval email processing failed."
      );
    }

    return NextResponse.json({
      ...data,
      email_status: emailStatus,
      message:
        emailStatus === "sent"
          ? "Order submitted for approval. Approval email accepted for delivery."
          : "Order submitted for approval. Email delivery is not yet confirmed.",
    });

  } catch {
    console.error(
      "Unexpected order submission failure."
    );

    return NextResponse.json(
      { error: "Unable to process order." },
      { status: 500 }
    );
  }
}
