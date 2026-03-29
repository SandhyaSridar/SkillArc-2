import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ExternalLink, 
  Copy, 
  CheckCircle2, 
  Award, 
  Briefcase, 
  MapPin, 
  Mail,
  Share2,
  Eye
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api";

export default function Portfolio() {

  const [portfolio, setPortfolio] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  // FETCH DATA WHEN PAGE LOADS
  useEffect(() => {
    fetch(apiUrl("/portfolio"))
      .then(res => res.json())
      .then(data => {
        setPortfolio(data);
      })
      .catch(() => toast.error("Failed to load portfolio"));
  }, []);

  if (!portfolio) {
    return (
      <MainLayout>
        <div className="p-8 text-lg">Loading portfolio...</div>
      </MainLayout>
    );
  }

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/portfolio`);
    setCopied(true);
    toast.success("Portfolio link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <MainLayout>
      <div className="p-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">
              Portfolio Builder
            </h1>
            <p className="text-muted-foreground mt-1">
              Your public-facing skill showcase.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={copyLink} className="gap-2">
              {copied ? <CheckCircle2 className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              Copy Link
            </Button>
            <Button className="bg-gradient-accent text-accent-foreground hover:opacity-90 gap-2">
              <Share2 className="w-4 h-4" />
              Share Portfolio
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">

          {/* Preview */}
          <div className="col-span-8">
            <div className="bento-card p-0 overflow-hidden">

              <div className="bg-secondary/50 px-4 py-2 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Preview</span>
                </div>
                <span className="text-xs text-muted-foreground">public.skillarc/profile</span>
              </div>

              {/* Portfolio Content */}
              <div className="p-8 bg-card">

                {/* Profile Header */}
                <div className="flex items-start gap-6 mb-8">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-accent flex items-center justify-center">
                    <span className="text-4xl font-bold text-accent-foreground">
                      {portfolio.name.split(' ').map((n:any)=>n[0]).join('')}
                    </span>
                  </div>

                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-foreground">{portfolio.name}</h2>
                    <p className="text-lg text-accent font-medium mt-1">{portfolio.title}</p>

                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {portfolio.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-4 h-4" />
                        {portfolio.email}
                      </span>
                    </div>

                    <p className="mt-4 text-muted-foreground">{portfolio.bio}</p>
                  </div>
                </div>

                {/* Skills */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-accent" />
                    Verified Skills
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    {portfolio.skills.map((skill:any) => (
                      <div key={skill.name} className="flex items-center justify-between p-3 rounded-xl bg-secondary/50">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{skill.name}</span>
                          {skill.verified && (
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          )}
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {skill.verified ? "Verified" : "Unverified"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Certificates */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-accent" />
                    Certificates
                  </h3>

                  <div className="space-y-3">
                    {portfolio.certificates.map((cert:any, index:number) => (
                      <div key={index} className="flex items-center justify-between p-4 rounded-xl bg-secondary/50">
                        <div>
                          <p className="font-medium text-foreground">{cert.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {cert.platform} • {cert.date}
                          </p>
                        </div>
                        <Badge className="bg-success/10 text-success border-success/20">
                          Verified
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="col-span-4">
            <div className="bento-card">
              <h3 className="font-semibold text-foreground mb-4">Quick Stats</h3>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Total Skills</span>
                  <span className="font-semibold">{portfolio.skills.length}</span>
                </div>

                <div className="flex justify-between">
                  <span>Verified Skills</span>
                  <span className="font-semibold text-success">
                    {portfolio.skills.filter((s:any)=>s.verified).length}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Certificates</span>
                  <span className="font-semibold">{portfolio.certificates.length}</span>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}
