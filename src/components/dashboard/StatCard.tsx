import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowUp, ArrowDown } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: number;
  trendLabel?: string;
  variant?: "default" | "accent" | "highlight";
  className?: string;
}

export function StatCard({ 
  title, 
  value, 
  icon, 
  trend, 
  trendLabel,
  variant = "default",
  className 
}: StatCardProps) {
  return (
    <div 
      className={cn(
        "bento-card",
        variant === "accent" && "bento-card-accent",
        variant === "highlight" && "border-2 border-accent",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={cn(
            "text-sm font-medium",
            variant === "accent" ? "text-primary-foreground/70" : "text-muted-foreground"
          )}>
            {title}
          </p>
          <p className={cn(
            "stat-number mt-2",
            variant === "accent" ? "text-primary-foreground" : "text-foreground"
          )}>
            {value}
          </p>
          {trend !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {trend >= 0 ? (
                <ArrowUp className="w-4 h-4 text-success" />
              ) : (
                <ArrowDown className="w-4 h-4 text-destructive" />
              )}
              <span className={cn(
                "text-sm font-medium",
                trend >= 0 ? "text-success" : "text-destructive"
              )}>
                {Math.abs(trend)}%
              </span>
              {trendLabel && (
                <span className={cn(
                  "text-sm",
                  variant === "accent" ? "text-primary-foreground/50" : "text-muted-foreground"
                )}>
                  {trendLabel}
                </span>
              )}
            </div>
          )}
        </div>
        <div className={cn(
          "p-3 rounded-xl",
          variant === "accent" 
            ? "bg-sidebar-primary/20" 
            : "bg-accent/10"
        )}>
          {icon}
        </div>
      </div>
    </div>
  );
}
