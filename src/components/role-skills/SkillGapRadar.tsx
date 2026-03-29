import { Radar, RadarChart, PolarAngleAxis, PolarGrid, ResponsiveContainer } from "recharts";

import { Badge } from "@/components/ui/badge";

interface Recommendation {
  skill: string;
  courses: string[];
}

interface SkillGapRadarProps {
  requiredSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  matchPercentage: number;
  recommendations: Recommendation[];
}

export function SkillGapRadar({
  requiredSkills,
  matchedSkills,
  missingSkills,
  matchPercentage,
  recommendations,
}: SkillGapRadarProps) {
  const matchedLookup = new Set(matchedSkills.map((skill) => skill.toLowerCase()));
  const chartData = requiredSkills.map((skill) => ({
    skill,
    baseline: 100,
    learner: matchedLookup.has(skill.toLowerCase()) ? 100 : 20,
  }));

  return (
    <div className="rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-foreground">Skill Gap Radar</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Baseline role requirements versus the learner’s confirmed certificate skills.
          </p>
        </div>
        <div className="rounded-3xl bg-amber-50 px-4 py-3 text-right">
          <div className="text-3xl font-bold text-amber-700">{matchPercentage}%</div>
          <div className="text-xs uppercase tracking-[0.25em] text-amber-600">Role match</div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <div className="h-[320px] rounded-[24px] bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.12),_transparent_58%),linear-gradient(180deg,_rgba(255,255,255,0.92),_rgba(248,250,252,0.92))] p-3">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} margin={{ top: 16, right: 22, bottom: 16, left: 22 }}>
              <PolarGrid stroke="hsl(var(--border))" strokeOpacity={0.55} />
              <PolarAngleAxis
                dataKey="skill"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                tickLine={false}
              />
              <Radar dataKey="baseline" stroke="#94a3b8" fill="#cbd5e1" fillOpacity={0.2} strokeWidth={1.5} />
              <Radar dataKey="learner" stroke="#0f766e" fill="#14b8a6" fillOpacity={0.45} strokeWidth={2.5} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-5">
          <section>
            <div className="mb-2 text-sm font-medium text-foreground">Matched Skills</div>
            <div className="flex flex-wrap gap-2">
              {matchedSkills.length ? (
                matchedSkills.map((skill) => (
                  <Badge key={skill} className="bg-emerald-100 text-emerald-700">
                    {skill}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">No overlaps yet.</span>
              )}
            </div>
          </section>

          <section>
            <div className="mb-2 text-sm font-medium text-foreground">Missing Skills</div>
            <div className="flex flex-wrap gap-2">
              {missingSkills.length ? (
                missingSkills.map((skill) => (
                  <Badge key={skill} className="bg-amber-100 text-amber-700">
                    {skill}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">You meet the current role baseline.</span>
              )}
            </div>
          </section>

          <section className="rounded-[24px] border border-border bg-background/90 p-4">
            <div className="text-sm font-medium text-foreground">Recommended next certificates</div>
            <div className="mt-3 space-y-3">
              {recommendations.length ? (
                recommendations.map((item) => (
                  <div key={item.skill}>
                    <div className="text-sm font-medium text-foreground">{item.skill}</div>
                    <p className="text-sm text-muted-foreground">{item.courses.join(" • ")}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No recommendations needed right now.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
