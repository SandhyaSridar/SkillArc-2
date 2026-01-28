import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

interface Certificate {
  id: string;
  title: string;
  platform: string;
  issueDate: string;
  verified: boolean;
}

interface RecentCertificatesCardProps {
  certificates: Certificate[];
  className?: string;
}

const platformColors: Record<string, string> = {
  coursera: "bg-info/10 text-info",
  udemy: "bg-destructive/10 text-destructive",
  edx: "bg-success/10 text-success",
  other: "bg-muted text-muted-foreground",
};

export function RecentCertificatesCard({ certificates, className }: RecentCertificatesCardProps) {
  return (
    <div className={cn("bento-card", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Recent Certificates</h3>
        <a href="/lab" className="text-sm text-accent hover:underline flex items-center gap-1">
          View all <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <div className="space-y-3">
        {certificates.map((cert) => (
          <div 
            key={cert.id}
            className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{cert.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{cert.issueDate}</p>
            </div>
            <div className="flex items-center gap-2 ml-3">
              <Badge variant="secondary" className={cn("text-xs capitalize", platformColors[cert.platform])}>
                {cert.platform}
              </Badge>
              {cert.verified && (
                <div className="w-2 h-2 rounded-full bg-success" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
