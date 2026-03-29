import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type RequestStatus = "pending" | "approved" | "rejected" | "all";

export interface AdminSkillRequest {
  id: number;
  request_id?: number;
  role_id: number;
  role_name: string;
  suggested_skill: string;
  justification: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface AdminGovernancePortalProps {
  requests: AdminSkillRequest[];
  isLoading: boolean;
  statusFilter: RequestStatus;
  onStatusFilterChange: (status: RequestStatus) => void;
  onApprove: (requestId: number) => void;
  onReject: (requestId: number) => void;
  actionRequestId?: number | null;
}

const badgeTone: Record<Exclude<RequestStatus, "all">, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

export function AdminGovernancePortal({
  requests,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  onApprove,
  onReject,
  actionRequestId,
}: AdminGovernancePortalProps) {
  return (
    <div className="rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-foreground">Admin Governance Portal</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Review community-submitted role updates and approve them into the shared baseline.
          </p>
        </div>
        <Select value={statusFilter} onValueChange={(value: RequestStatus) => onStatusFilterChange(value)}>
          <SelectTrigger className="w-full lg:w-44">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6 space-y-3">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : requests.length ? (
          requests.map((request) => (
            <div key={request.id} className="rounded-[24px] border border-border bg-background/90 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground">{request.suggested_skill}</p>
                    <Badge className={badgeTone[request.status]}>{request.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{request.role_name}</p>
                  <p className="mt-3 text-sm text-muted-foreground">{request.justification}</p>
                </div>

                {request.status === "pending" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={actionRequestId === request.id} onClick={() => onApprove(request.id)}>
                      {actionRequestId === request.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={actionRequestId === request.id}
                      onClick={() => onReject(request.id)}
                    >
                      Reject
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-[24px] border border-border bg-background/90 px-4 py-8 text-center text-sm text-muted-foreground">
            No skill requests found for this filter.
          </p>
        )}
      </div>
    </div>
  );
}
