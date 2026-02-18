import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";

interface Skill {
  name: string;
  level: string;
}

export function TopSkillsCard({ skills, className }: { skills: Skill[], className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-cyan-500" />
          Top Skills
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {skills.length > 0 ? (
            skills.map((skill, index) => (
              <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="font-medium text-slate-700">{skill.name}</span>
                <span className="text-xs font-semibold px-2 py-1 rounded bg-cyan-100 text-cyan-700">
                  {skill.level}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No skills detected yet.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}