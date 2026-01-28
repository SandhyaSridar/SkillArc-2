import { cn } from "@/lib/utils";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from "recharts";

interface SkillData {
  skill: string;
  current: number;
  target: number;
}

interface SkillRadarCardProps {
  data: SkillData[];
  className?: string;
}

export function SkillRadarCard({ data, className }: SkillRadarCardProps) {
  return (
    <div className={cn("bento-card", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Skill Overview</h3>
        <span className="text-xs text-muted-foreground">vs Target Role</span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
            <PolarGrid 
              stroke="hsl(var(--border))" 
              strokeOpacity={0.5}
            />
            <PolarAngleAxis 
              dataKey="skill" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickLine={false}
            />
            <Radar
              name="Target"
              dataKey="target"
              stroke="hsl(var(--muted-foreground))"
              fill="hsl(var(--muted))"
              fillOpacity={0.3}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <Radar
              name="Current"
              dataKey="current"
              stroke="hsl(var(--accent))"
              fill="hsl(var(--accent))"
              fillOpacity={0.4}
              strokeWidth={2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center justify-center gap-6 mt-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-accent" />
          <span className="text-xs text-muted-foreground">Your Skills</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-muted border-2 border-muted-foreground border-dashed" />
          <span className="text-xs text-muted-foreground">Target Role</span>
        </div>
      </div>
    </div>
  );
}
