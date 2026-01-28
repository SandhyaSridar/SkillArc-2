import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

interface TopSkill {
  name: string;
  level: number;
  verified: boolean;
}

interface TopSkillsCardProps {
  skills: TopSkill[];
  className?: string;
}

export function TopSkillsCard({ skills, className }: TopSkillsCardProps) {
  return (
    <div className={cn("bento-card", className)}>
      <h3 className="text-lg font-semibold text-foreground mb-4">Top Skills</h3>
      <div className="space-y-4">
        {skills.map((skill, index) => (
          <div key={skill.name} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{skill.name}</span>
                {skill.verified && (
                  <CheckCircle2 className="w-4 h-4 text-success" />
                )}
              </div>
              <span className="text-sm text-muted-foreground">{skill.level}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-accent rounded-full transition-all duration-500"
                style={{ width: `${skill.level}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
