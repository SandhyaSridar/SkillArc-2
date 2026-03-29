import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  RadarChart, PolarGrid, PolarAngleAxis,
  Radar, ResponsiveContainer,
} from "recharts";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, TrendingUp, BookOpen, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiUrl } from "@/lib/api";

interface Role {
  id: number;
  title: string;
}

interface SkillData {
  skill: string;
  current: number;
  target: number;
}

interface GapAnalysis {
  skill: string;
  gap: number;
}

function calculateGaps(data: SkillData[]): GapAnalysis[] {
  return data
    .map(d => ({ skill: d.skill, gap: d.target - d.current }))
    .filter(g => g.gap > 0)
    .sort((a, b) => b.gap - a.gap);
}

export default function CareerCompass() {
  const navigate = useNavigate();
  const [roles, setRoles]               = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [skillData, setSkillData]       = useState<SkillData[]>([]);
  const [loading, setLoading]           = useState(false);
  const [rolesLoading, setRolesLoading] = useState(true);

  // ── Fetch all roles on mount ─────────────────────────────────────────
  useEffect(() => {
    fetch(apiUrl("/roles"))
      .then(r => r.json())
      .then(data => {
        setRoles(data.roles || []);
        if (data.roles?.length > 0) {
          setSelectedRole(String(data.roles[0].id));
        }
      })
      .catch(console.error)
      .finally(() => setRolesLoading(false));
  }, []);

  // ── Fetch skills whenever role changes ───────────────────────────────
  useEffect(() => {
    if (!selectedRole) return;
    setLoading(true);
    fetch(apiUrl(`/role-skills/${selectedRole}`))
      .then(r => r.json())
      .then(data => setSkillData(data.skills || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedRole]);

  const gaps = calculateGaps(skillData);

  const matchPercentage =
    skillData.length > 0
      ? Math.round(
          skillData.reduce((acc, d) => acc + Math.min(d.current, d.target), 0) /
          skillData.reduce((acc, d) => acc + d.target, 0) * 100
        )
      : 0;

  const selectedRoleTitle = roles.find(r => String(r.id) === selectedRole)?.title ?? "";

  return (
    <MainLayout>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">
              Career Compass
            </h1>
            <p className="text-muted-foreground mt-1">
              See how your skills align with your dream role.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Target Role:</span>
            {rolesLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            ) : (
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="w-56 bg-card">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {roles.map(role => (
                    <SelectItem key={role.id} value={String(role.id)}>
                      {role.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {loading ? (
          // ── Loading state ──────────────────────────────────────────────
          <div className="flex items-center justify-center h-96">
            <Loader2 className="w-10 h-10 animate-spin text-accent" />
          </div>
        ) : skillData.length === 0 ? (
          // ── Empty state ────────────────────────────────────────────────
          <div className="flex items-center justify-center h-96 text-muted-foreground">
            No skills defined for this role yet.
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            {/* ── Radar Chart ───────────────────────────────────────────── */}
            <div className="col-span-8 bento-card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-foreground">
                  Employability Heatmap
                </h3>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent" />
                  <span className="text-sm text-muted-foreground">Your Skills</span>
                  <div className="w-3 h-3 rounded-full bg-muted border-2 border-muted-foreground ml-4" />
                  <span className="text-sm text-muted-foreground">Role Requirements</span>
                </div>
              </div>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    data={skillData}
                    margin={{ top: 40, right: 80, bottom: 40, left: 80 }}
                  >
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis
                      dataKey="skill"
                      tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 500 }}
                      tickLine={false}
                    />
                    <Radar
                      name="Target"
                      dataKey="target"
                      stroke="hsl(var(--muted-foreground))"
                      fill="hsl(var(--muted))"
                      fillOpacity={0.4}
                      strokeWidth={2}
                      strokeDasharray="6 6"
                    />
                    <Radar
                      name="Current"
                      dataKey="current"
                      stroke="hsl(var(--accent))"
                      fill="hsl(var(--accent))"
                      fillOpacity={0.5}
                      strokeWidth={3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ── Sidebar ───────────────────────────────────────────────── */}
            <div className="col-span-4 space-y-4">
              {/* Match Score */}
              <div className="bento-card-accent p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-5 h-5" />
                  <span className="font-medium">Role Match</span>
                </div>
                <p className="text-5xl font-bold">{matchPercentage}%</p>
                <p className="text-sm opacity-70 mt-2">for {selectedRoleTitle}</p>
              </div>

              {/* Skill Gaps */}
              <div className="bento-card">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  <h3 className="font-semibold text-foreground">Skill Gaps</h3>
                </div>
                {gaps.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    You meet all requirements for this role! 🎉
                  </p>
                ) : (
                  <div className="space-y-3">
                    {gaps.slice(0, 4).map((gap, index) => (
                      <div key={gap.skill} className="flex items-center justify-between">
                        <span className="text-sm text-foreground">{gap.skill}</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            index === 0 ? "bg-destructive/10 text-destructive" :
                            index === 1 ? "bg-warning/10 text-warning" :
                            "bg-muted text-muted-foreground"
                          )}
                        >
                          -{gap.gap}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recommendations */}
              <div className="bento-card">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-accent" />
                  <h3 className="font-semibold text-foreground">Recommended</h3>
                </div>
                {gaps.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Focus on{" "}
                      <span className="font-medium text-foreground">
                        {gaps[0].skill}
                      </span>{" "}
                      to make the biggest impact on your match score.
                    </p>
                    <Button variant="outline" size="sm" className="w-full gap-2">
                      Find {gaps[0].skill} Courses
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => navigate("/role-skills")}
                    >
                      Request Missing Skill in Portal
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No gaps to close — explore advanced roles!
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}