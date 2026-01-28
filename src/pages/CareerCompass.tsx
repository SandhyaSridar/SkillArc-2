import { MainLayout } from "@/components/layout/MainLayout";
import { useState } from "react";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Legend } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, TrendingUp, BookOpen, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const targetRoles = [
  { id: "data-scientist", title: "Data Scientist" },
  { id: "full-stack", title: "Full Stack Developer" },
  { id: "ml-engineer", title: "ML Engineer" },
  { id: "product-manager", title: "Product Manager" },
  { id: "ux-designer", title: "UX Designer" },
];

const roleSkillData: Record<string, { skill: string; current: number; target: number }[]> = {
  "data-scientist": [
    { skill: "Python", current: 78, target: 90 },
    { skill: "Statistics", current: 65, target: 85 },
    { skill: "ML/AI", current: 55, target: 80 },
    { skill: "SQL", current: 72, target: 75 },
    { skill: "Data Viz", current: 80, target: 85 },
    { skill: "Communication", current: 70, target: 70 },
  ],
  "full-stack": [
    { skill: "JavaScript", current: 60, target: 90 },
    { skill: "React", current: 45, target: 85 },
    { skill: "Node.js", current: 40, target: 80 },
    { skill: "Databases", current: 72, target: 80 },
    { skill: "DevOps", current: 30, target: 60 },
    { skill: "API Design", current: 50, target: 75 },
  ],
  "ml-engineer": [
    { skill: "Python", current: 78, target: 95 },
    { skill: "ML Frameworks", current: 45, target: 90 },
    { skill: "Cloud/MLOps", current: 25, target: 80 },
    { skill: "Deep Learning", current: 35, target: 85 },
    { skill: "Data Engineering", current: 55, target: 75 },
    { skill: "Math/Stats", current: 65, target: 80 },
  ],
  "product-manager": [
    { skill: "Strategy", current: 50, target: 85 },
    { skill: "Analytics", current: 75, target: 80 },
    { skill: "Communication", current: 70, target: 90 },
    { skill: "Technical", current: 60, target: 65 },
    { skill: "Leadership", current: 45, target: 80 },
    { skill: "UX Knowledge", current: 40, target: 70 },
  ],
  "ux-designer": [
    { skill: "UI Design", current: 35, target: 90 },
    { skill: "UX Research", current: 30, target: 85 },
    { skill: "Prototyping", current: 25, target: 80 },
    { skill: "Figma/Tools", current: 20, target: 85 },
    { skill: "Psychology", current: 40, target: 70 },
    { skill: "Communication", current: 70, target: 80 },
  ],
};

interface GapAnalysis {
  skill: string;
  gap: number;
  recommendation: string;
}

function calculateGaps(data: { skill: string; current: number; target: number }[]): GapAnalysis[] {
  return data
    .map(d => ({
      skill: d.skill,
      gap: d.target - d.current,
      recommendation: `Complete a ${d.skill} certification to close this gap.`,
    }))
    .filter(g => g.gap > 0)
    .sort((a, b) => b.gap - a.gap);
}

export default function CareerCompass() {
  const [selectedRole, setSelectedRole] = useState("data-scientist");
  const data = roleSkillData[selectedRole];
  const gaps = calculateGaps(data);
  
  const matchPercentage = Math.round(
    data.reduce((acc, d) => acc + Math.min(d.current, d.target), 0) / 
    data.reduce((acc, d) => acc + d.target, 0) * 100
  );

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
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="w-56 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {targetRoles.map(role => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Main Radar Chart */}
          <div className="col-span-8 bento-card">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">Employability Heatmap</h3>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-accent" />
                <span className="text-sm text-muted-foreground">Your Skills</span>
                <div className="w-3 h-3 rounded-full bg-muted border-2 border-muted-foreground ml-4" />
                <span className="text-sm text-muted-foreground">Role Requirements</span>
              </div>
            </div>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data} margin={{ top: 40, right: 80, bottom: 40, left: 80 }}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis 
                    dataKey="skill" 
                    tick={{ fill: 'hsl(var(--foreground))', fontSize: 14, fontWeight: 500 }}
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

          {/* Stats Sidebar */}
          <div className="col-span-4 space-y-4">
            {/* Match Score */}
            <div className="bento-card-accent p-6">
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-5 h-5" />
                <span className="font-medium">Role Match</span>
              </div>
              <p className="text-5xl font-bold">{matchPercentage}%</p>
              <p className="text-sm opacity-70 mt-2">
                for {targetRoles.find(r => r.id === selectedRole)?.title}
              </p>
            </div>

            {/* Gap Analysis */}
            <div className="bento-card">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-accent" />
                <h3 className="font-semibold text-foreground">Skill Gaps</h3>
              </div>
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
            </div>

            {/* Recommendations */}
            <div className="bento-card">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-5 h-5 text-accent" />
                <h3 className="font-semibold text-foreground">Recommended</h3>
              </div>
              {gaps.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Focus on <span className="font-medium text-foreground">{gaps[0].skill}</span> to 
                    make the biggest impact on your match score.
                  </p>
                  <Button variant="outline" size="sm" className="w-full gap-2">
                    Find {gaps[0].skill} Courses
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
