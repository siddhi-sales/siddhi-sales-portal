
export function getApprovalStatusDetails(
  status: string | null | undefined
) {
  switch (status) {
    case "pending":
    case "pending_approval":
      return {
        label: "Pending Approval",
        style: "bg-orange-100 text-orange-800",
      };

    case "approved":
      return {
        label: "Approved",
        style: "bg-green-100 text-green-800",
      };

    case "rejected":
      return {
        label: "Rejected",
        style: "bg-red-100 text-red-800",
      };

    case "expired":
      return {
        label: "Approval Expired",
        style: "bg-slate-200 text-slate-700",
      };

    case "legacy":
      return {
        label: "Legacy Order",
        style: "bg-slate-200 text-slate-700",
      };

    default:
      return {
        label: "Status Unavailable",
        style: "bg-slate-100 text-slate-700",
      };
  }
}
