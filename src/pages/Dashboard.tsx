import { MainLayout } from "@/components/layout/MainLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { TopSkillsCard } from "@/components/dashboard/TopSkillsCard";
import { RecentCertificatesCard } from "@/components/dashboard/RecentCertificatesCard";
import { SkillRadarCard } from "@/components/dashboard/SkillRadarCard";
import { WeeklyActivityCard } from "@/components/dashboard/WeeklyActivityCard";
import { Award, Lightbulb, Target, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

// Mock data - will be replaced with real data
const mockTopSkills = [
  { name: "Data Analysis", level: 85, verified: true },
  { name: "Python", level: 78, verified: true },
  { name: "SQL", level: 72, verified: false },
];

const mockCertificates = [
  { id: "1", title: "Google Data Analytics Professional", platform: "coursera", issueDate: "Jan 15, 2024", verified: true },
  { id: "2", title: "Machine Learning Specialization", platform: "coursera", issueDate: "Dec 20, 2023", verified: true },
  { id: "3", title: "Complete Python Bootcamp", platform: "udemy", issueDate: "Nov 10, 2023", verified: false },
];

const mockRadarData = [
  { skill: "Technical", current: 80, target: 90 },
  { skill: "Analytical", current: 75, target: 85 },
  { skill: "Communication", current: 65, target: 70 },
  { skill: "Leadership", current: 50, target: 60 },
  { skill: "Domain", current: 70, target: 80 },
  { skill: "Creative", current: 55, target: 65 },
];

export default function Dashboard() {
  return (
    <MainLayout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground tracking-tight">
                Welcome back, Alex
              </h1>
              <p className="text-muted-foreground mt-1">
                Your skill journey continues. Here's your progress overview.
              </p>
            </div>
            <Button className="bg-gradient-accent text-accent-foreground hover:opacity-90 transition-opacity glow-accent">
              <Sparkles className="w-4 h-4 mr-2" />
              Upload Certificate
            </Button>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-12 gap-4 stagger-children">
          {/* Row 1 */}
          <StatCard
            title="Total Certificates"
            value={12}
            icon={<Award className="w-6 h-6 text-accent" />}
            trend={25}
            trendLabel="this month"
            className="col-span-3"
          />
          
          <StatCard
            title="Verified Skills"
            value={24}
            icon={<Lightbulb className="w-6 h-6 text-accent" />}
            trend={12}
            trendLabel="this month"
            className="col-span-3"
          />
          
          <StatCard
            title="Target Match"
            value="76%"
            icon={<Target className="w-6 h-6 text-primary-foreground" />}
            variant="accent"
            className="col-span-3"
          />

          <WeeklyActivityCard
            minutes={485}
            trend={18}
            className="col-span-3"
          />

          {/* Row 2 */}
          <TopSkillsCard 
            skills={mockTopSkills}
            className="col-span-4"
          />

          <SkillRadarCard 
            data={mockRadarData}
            className="col-span-5"
          />

          <RecentCertificatesCard 
            certificates={mockCertificates}
            className="col-span-3"
          />
        </div>

        {/* Quick Actions */}
        <div className="mt-8 p-6 bento-card bg-secondary/30">
          <h3 className="text-lg font-semibold text-foreground mb-4">Recommended Next Steps</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-card hover:shadow-md transition-shadow cursor-pointer group">
              <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Award className="w-5 h-5 text-info" />
              </div>
              <h4 className="font-medium text-foreground">Complete AWS Certification</h4>
              <p className="text-sm text-muted-foreground mt-1">+15% to your target match</p>
            </div>
            <div className="p-4 rounded-xl bg-card hover:shadow-md transition-shadow cursor-pointer group">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Lightbulb className="w-5 h-5 text-success" />
              </div>
              <h4 className="font-medium text-foreground">Verify SQL Skills</h4>
              <p className="text-sm text-muted-foreground mt-1">3 certificates pending verification</p>
            </div>
            <div className="p-4 rounded-xl bg-card hover:shadow-md transition-shadow cursor-pointer group">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Target className="w-5 h-5 text-warning" />
              </div>
              <h4 className="font-medium text-foreground">Update Target Role</h4>
              <p className="text-sm text-muted-foreground mt-1">Refine your career goals</p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
