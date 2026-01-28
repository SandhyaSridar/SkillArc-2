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
import { cn } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";

// Mock portfolio data
const portfolioData = {
  name: "Alex Chen",
  title: "Data Analyst & ML Enthusiast",
  bio: "Passionate about turning data into actionable insights. Currently exploring machine learning and AI applications in business analytics.",
  location: "San Francisco, CA",
  email: "alex@example.com",
  portfolioUrl: "skillarc.dev/alex-chen",
  skills: [
    { name: "Data Analysis", level: 85, verified: true },
    { name: "Python", level: 78, verified: true },
    { name: "SQL", level: 72, verified: true },
    { name: "Tableau", level: 80, verified: true },
    { name: "Machine Learning", level: 55, verified: false },
    { name: "Statistics", level: 65, verified: true },
  ],
  certificates: [
    { title: "Google Data Analytics Professional", platform: "Coursera", date: "2024", verified: true },
    { title: "Machine Learning Specialization", platform: "Coursera", date: "2023", verified: true },
    { title: "Complete Python Bootcamp", platform: "Udemy", date: "2023", verified: false },
    { title: "SQL for Data Science", platform: "edX", date: "2023", verified: true },
  ],
};

export default function Portfolio() {
  const [copied, setCopied] = useState(false);

  const copyLink = () => {
    navigator.clipboard.writeText(`https://${portfolioData.portfolioUrl}`);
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
              Your public-facing skill showcase. Share with recruiters and employers.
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
                <span className="text-xs text-muted-foreground">{portfolioData.portfolioUrl}</span>
              </div>
              
              {/* Portfolio Preview */}
              <div className="p-8 bg-card">
                {/* Profile Header */}
                <div className="flex items-start gap-6 mb-8">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-accent flex items-center justify-center">
                    <span className="text-4xl font-bold text-accent-foreground">
                      {portfolioData.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-foreground">{portfolioData.name}</h2>
                    <p className="text-lg text-accent font-medium mt-1">{portfolioData.title}</p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {portfolioData.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-4 h-4" />
                        {portfolioData.email}
                      </span>
                    </div>
                    <p className="mt-4 text-muted-foreground">{portfolioData.bio}</p>
                  </div>
                </div>

                {/* Skills Grid */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-accent" />
                    Verified Skills
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {portfolioData.skills.map(skill => (
                      <div key={skill.name} className="flex items-center justify-between p-3 rounded-xl bg-secondary/50">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{skill.name}</span>
                          {skill.verified && (
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-accent rounded-full"
                              style={{ width: `${skill.level}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground w-8">{skill.level}%</span>
                        </div>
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
                    {portfolioData.certificates.map((cert, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                      >
                        <div>
                          <p className="font-medium text-foreground">{cert.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {cert.platform} • {cert.date}
                          </p>
                        </div>
                        {cert.verified && (
                          <Badge className="bg-success/10 text-success border-success/20">
                            Verified
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Settings Sidebar */}
          <div className="col-span-4 space-y-4">
            <div className="bento-card">
              <h3 className="font-semibold text-foreground mb-4">Portfolio URL</h3>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                <span className="text-sm text-muted-foreground truncate flex-1">
                  {portfolioData.portfolioUrl}
                </span>
                <Button size="sm" variant="ghost" className="flex-shrink-0" onClick={copyLink}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" className="w-full mt-3 gap-2">
                <ExternalLink className="w-4 h-4" />
                Open in new tab
              </Button>
            </div>

            <div className="bento-card">
              <h3 className="font-semibold text-foreground mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total Skills</span>
                  <span className="font-semibold text-foreground">{portfolioData.skills.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Verified Skills</span>
                  <span className="font-semibold text-success">
                    {portfolioData.skills.filter(s => s.verified).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Certificates</span>
                  <span className="font-semibold text-foreground">{portfolioData.certificates.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Profile Views</span>
                  <span className="font-semibold text-foreground">142</span>
                </div>
              </div>
            </div>

            <div className="bento-card bg-gradient-hero text-primary-foreground">
              <h3 className="font-semibold mb-2">Pro Tip</h3>
              <p className="text-sm opacity-80">
                Add your portfolio link to your LinkedIn profile to increase visibility 
                with recruiters. Verified skills stand out!
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
