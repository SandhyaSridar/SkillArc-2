import { startTransition, useDeferredValue, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2, Send, ShieldCheck, Sparkles } from "lucide-react";

import { AdminGovernancePortal, type AdminSkillRequest } from "@/components/role-skills/AdminGovernancePortal";
import { CertificationUploader } from "@/components/role-skills/CertificationUploader";
import { SkillGapRadar } from "@/components/role-skills/SkillGapRadar";
import { MainLayout } from "@/components/layout/MainLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { apiUrl, getApiErrorMessage } from "@/lib/api";

interface Role {
  id: number;
  title: string;
  required_skills_count: number;
  required_skills: string[];
  is_target_role?: boolean;
}

interface MatchAnalysis {
  role_id: number;
  role_name: string;
  verified_skills: string[];
  required_skills: string[];
  matched_skills: string[];
  missing_skills: string[];
  match_percentage: number;
  recommendations: Array<{ skill: string; courses: string[] }>;
}

type StatusFilter = "pending" | "approved" | "rejected" | "all";

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), init);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }
  return data as T;
}

export default function RoleSkillsPortal() {
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState("");
  const [requestSkill, setRequestSkill] = useState("");
  const [justification, setJustification] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [message, setMessage] = useState("");
  const deferredRole = useDeferredValue(selectedRole);

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: () => fetchJson<{ roles: Role[] }>("/roles"),
  });

  useEffect(() => {
    if (selectedRole || !rolesQuery.data?.roles.length) {
      return;
    }

    const preferred = rolesQuery.data.roles.find((role) => role.is_target_role) ?? rolesQuery.data.roles[0];
    startTransition(() => setSelectedRole(String(preferred.id)));
  }, [rolesQuery.data, selectedRole]);

  const matchQuery = useQuery({
    queryKey: ["match-analysis", deferredRole],
    enabled: Boolean(deferredRole),
    queryFn: () => fetchJson<MatchAnalysis>(`/match-analysis?role_id=${deferredRole}`),
  });

  const adminRequestsQuery = useQuery({
    queryKey: ["admin-skill-requests", deferredRole, statusFilter],
    enabled: Boolean(deferredRole),
    queryFn: async () => {
      const data = await fetchJson<{ requests: AdminSkillRequest[] }>(
        `/admin/skill-requests?role_id=${deferredRole}&status=${statusFilter}`
      );
      return data.requests.map((request) => ({
        ...request,
        id: request.id ?? request.request_id,
        role_name: request.role_name,
        suggested_skill: request.suggested_skill,
        justification: request.justification,
        status: request.status,
      }));
    },
  });

  const updateTargetRoleMutation = useMutation({
    mutationFn: (roleId: string) =>
      fetchJson("/users/me/target-role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role_id: Number(roleId) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      setMessage("Target role updated.");
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  const requestSkillMutation = useMutation({
    mutationFn: () =>
      fetchJson("/request-skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role_id: Number(selectedRole),
          suggested_skill: requestSkill,
          justification,
        }),
      }),
    onSuccess: () => {
      setRequestSkill("");
      setJustification("");
      setMessage("Skill request submitted for admin review.");
      queryClient.invalidateQueries({ queryKey: ["admin-skill-requests"] });
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  const approveMutation = useMutation({
    mutationFn: (requestId: number) => fetchJson(`/admin/approve-skill/${requestId}`, { method: "PATCH" }),
    onSuccess: () => {
      setMessage("Skill request approved and appended to the role baseline.");
      queryClient.invalidateQueries({ queryKey: ["admin-skill-requests"] });
      queryClient.invalidateQueries({ queryKey: ["match-analysis"] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  const rejectMutation = useMutation({
    mutationFn: (requestId: number) => fetchJson(`/admin/reject-skill/${requestId}`, { method: "PATCH" }),
    onSuccess: () => {
      setMessage("Skill request rejected.");
      queryClient.invalidateQueries({ queryKey: ["admin-skill-requests"] });
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  const selectedRoleRecord = rolesQuery.data?.roles.find((role) => String(role.id) === selectedRole) ?? null;
  const activeActionRequestId = approveMutation.isPending
    ? approveMutation.variables ?? null
    : rejectMutation.isPending
      ? rejectMutation.variables ?? null
      : null;

  return (
    <MainLayout>
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(20,184,166,0.12),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(251,191,36,0.14),_transparent_26%),linear-gradient(180deg,_rgba(248,250,252,1),_rgba(255,255,255,1))] p-8">
        <div className="mx-auto max-w-[1450px] space-y-6">
          <section className="overflow-hidden rounded-[32px] border border-border/70 bg-card/90 shadow-sm">
            <div className="grid gap-8 px-7 py-8 lg:grid-cols-[minmax(0,1.5fr)_360px]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.28em] text-sky-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Skill Arc Role Intelligence
                </div>
                <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight text-foreground">
                  PDF upload to AI extraction, role matching, and admin skill governance in one workflow.
                </h1>
                <p className="mt-3 max-w-2xl text-muted-foreground">
                  Learners confirm AI-extracted certificate skills, compare them against a role baseline, and submit missing
                  skills back into a governed community queue.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <div className="rounded-3xl border border-border bg-background/90 px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Step 1</div>
                    <div className="mt-1 font-medium text-foreground">Choose target role</div>
                  </div>
                  <ArrowRight className="hidden h-5 w-5 self-center text-muted-foreground lg:block" />
                  <div className="rounded-3xl border border-border bg-background/90 px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Step 2</div>
                    <div className="mt-1 font-medium text-foreground">Upload and confirm skills</div>
                  </div>
                  <ArrowRight className="hidden h-5 w-5 self-center text-muted-foreground lg:block" />
                  <div className="rounded-3xl border border-border bg-background/90 px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Step 3</div>
                    <div className="mt-1 font-medium text-foreground">Review gaps and govern roles</div>
                  </div>
                </div>
              </div>

              <div className="rounded-[28px] border border-border/80 bg-background/95 p-5">
                <div className="text-sm font-medium text-foreground">Onboarding & Goal Setting</div>
                <p className="mt-1 text-sm text-muted-foreground">Set the target role that defines your employability baseline.</p>

                <div className="mt-5">
                  <Select
                    value={selectedRole}
                    onValueChange={(value) => {
                      startTransition(() => setSelectedRole(value));
                      updateTargetRoleMutation.mutate(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target role" />
                    </SelectTrigger>
                    <SelectContent>
                      {(rolesQuery.data?.roles ?? []).map((role) => (
                        <SelectItem key={role.id} value={String(role.id)}>
                          {role.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="mt-5 rounded-[24px] bg-muted/40 p-4">
                  <div className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Baseline skills</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedRoleRecord?.required_skills?.length ? (
                      selectedRoleRecord.required_skills.map((skill) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))
                    ) : rolesQuery.isLoading ? (
                      <span className="text-sm text-muted-foreground">Loading roles...</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Select a role to load its baseline skills.</span>
                    )}
                  </div>
                </div>

                {message ? (
                  <div className="mt-5 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                    {message}
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <Tabs defaultValue="learner" className="space-y-6">
            <TabsList className="bg-card/90">
              <TabsTrigger value="learner">Learner Flow</TabsTrigger>
              <TabsTrigger value="admin">Admin Governance</TabsTrigger>
            </TabsList>

            <TabsContent value="learner" className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                <CertificationUploader
                  onConfirmed={() => {
                    queryClient.invalidateQueries({ queryKey: ["match-analysis"] });
                    queryClient.invalidateQueries({ queryKey: ["roles"] });
                  }}
                />

                <div className="rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    <h3 className="text-xl font-semibold">Community Governance</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Spot a missing skill in the role baseline? Suggest it with justification for admin review.
                  </p>

                  <div className="mt-5 space-y-3">
                    <Input
                      value={requestSkill}
                      onChange={(event) => setRequestSkill(event.target.value)}
                      placeholder="Suggested skill, for example Docker"
                    />
                    <Textarea
                      value={justification}
                      onChange={(event) => setJustification(event.target.value)}
                      rows={6}
                      placeholder="Why should this skill be part of the selected role baseline?"
                    />
                    <Button
                      disabled={!selectedRole || !requestSkill.trim() || !justification.trim() || requestSkillMutation.isPending}
                      onClick={() => requestSkillMutation.mutate()}
                      className="gap-2"
                    >
                      {requestSkillMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Submit Skill Request
                    </Button>
                  </div>
                </div>
              </div>

              {matchQuery.isLoading ? (
                <div className="flex h-56 items-center justify-center rounded-[28px] border border-border/70 bg-card/95">
                  <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
                </div>
              ) : matchQuery.data ? (
                <SkillGapRadar
                  requiredSkills={matchQuery.data.required_skills}
                  matchedSkills={matchQuery.data.matched_skills}
                  missingSkills={matchQuery.data.missing_skills}
                  matchPercentage={matchQuery.data.match_percentage}
                  recommendations={matchQuery.data.recommendations}
                />
              ) : (
                <div className="rounded-[28px] border border-border/70 bg-card/95 p-8 text-sm text-muted-foreground">
                  Select a role to load match analysis.
                </div>
              )}
            </TabsContent>

            <TabsContent value="admin">
              <AdminGovernancePortal
                requests={adminRequestsQuery.data ?? []}
                isLoading={adminRequestsQuery.isLoading}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                actionRequestId={activeActionRequestId}
                onApprove={(requestId) => approveMutation.mutate(requestId)}
                onReject={(requestId) => rejectMutation.mutate(requestId)}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </MainLayout>
  );
}
