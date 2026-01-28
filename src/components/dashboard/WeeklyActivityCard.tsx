import { cn } from "@/lib/utils";
import { Clock, TrendingUp } from "lucide-react";

interface WeeklyActivityCardProps {
  minutes: number;
  trend: number;
  className?: string;
}

export function WeeklyActivityCard({ minutes, trend, className }: WeeklyActivityCardProps) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return (
    <div className={cn("bento-card bg-gradient-accent text-accent-foreground", className)}>
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-5 h-5" />
        <span className="text-sm font-medium opacity-80">Weekly Learning</span>
      </div>
      <p className="stat-number">
        {hours}h {mins}m
      </p>
      <div className="flex items-center gap-1 mt-2">
        <TrendingUp className="w-4 h-4" />
        <span className="text-sm font-medium">+{trend}%</span>
        <span className="text-sm opacity-60">vs last week</span>
      </div>
    </div>
  );
}
