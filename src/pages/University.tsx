import { MainLayout } from "@/components/layout/MainLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  GraduationCap, 
  CheckCircle2, 
  XCircle,
  ArrowRight,
  BookOpen,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface CourseEquivalency {
  id: string;
  universityCode: string;
  universityCourse: string;
  credits: number;
  moocCourse: string;
  moocPlatform: string;
  status: "approved" | "pending" | "supplement";
  coveragePercent: number;
}

const mockEquivalencies: CourseEquivalency[] = [
  {
    id: "1",
    universityCode: "CS101",
    universityCourse: "Introduction to Programming",
    credits: 3,
    moocCourse: "Complete Python Bootcamp",
    moocPlatform: "Udemy",
    status: "approved",
    coveragePercent: 95,
  },
  {
    id: "2",
    universityCode: "STAT201",
    universityCourse: "Statistics for Data Science",
    credits: 4,
    moocCourse: "Statistics with Python Specialization",
    moocPlatform: "Coursera",
    status: "approved",
    coveragePercent: 88,
  },
  {
    id: "3",
    universityCode: "CS301",
    universityCourse: "Database Systems",
    credits: 3,
    moocCourse: "SQL for Data Science",
    moocPlatform: "edX",
    status: "supplement",
    coveragePercent: 70,
  },
  {
    id: "4",
    universityCode: "DS401",
    universityCourse: "Machine Learning",
    credits: 4,
    moocCourse: "Machine Learning Specialization",
    moocPlatform: "Coursera",
    status: "pending",
    coveragePercent: 85,
  },
  {
    id: "5",
    universityCode: "BUS201",
    universityCourse: "Business Analytics",
    credits: 3,
    moocCourse: "Google Data Analytics Professional",
    moocPlatform: "Coursera",
    status: "approved",
    coveragePercent: 92,
  },
];

const statusConfig = {
  approved: {
    label: "Waiver Eligible",
    icon: CheckCircle2,
    className: "bg-success/10 text-success border-success/20",
  },
  pending: {
    label: "Under Review",
    icon: Clock,
    className: "bg-warning/10 text-warning border-warning/20",
  },
  supplement: {
    label: "Supplementary",
    icon: BookOpen,
    className: "bg-info/10 text-info border-info/20",
  },
};

export default function University() {
  const [searchTerm, setSearchTerm] = useState("");
  
  const filteredEquivalencies = mockEquivalencies.filter(eq =>
    eq.universityCourse.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eq.universityCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    eq.moocCourse.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">
              University Portal
            </h1>
            <p className="text-muted-foreground mt-1">
              Course equivalency mapping and credit transfer analysis.
            </p>
          </div>
          <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20">
            <GraduationCap className="w-4 h-4 mr-1" />
            Partner Institution
          </Badge>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bento-card text-center">
            <p className="text-3xl font-bold text-foreground">12</p>
            <p className="text-sm text-muted-foreground mt-1">Total Mappings</p>
          </div>
          <div className="bento-card text-center">
            <p className="text-3xl font-bold text-success">8</p>
            <p className="text-sm text-muted-foreground mt-1">Waiver Eligible</p>
          </div>
          <div className="bento-card text-center">
            <p className="text-3xl font-bold text-warning">2</p>
            <p className="text-sm text-muted-foreground mt-1">Pending Review</p>
          </div>
          <div className="bento-card text-center">
            <p className="text-3xl font-bold text-info">2</p>
            <p className="text-sm text-muted-foreground mt-1">Supplementary</p>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Equivalency Table */}
        <div className="bento-card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-secondary/30">
                  <th className="text-left p-4 font-semibold text-foreground">University Course</th>
                  <th className="text-left p-4 font-semibold text-foreground">MOOC Equivalent</th>
                  <th className="text-center p-4 font-semibold text-foreground">Coverage</th>
                  <th className="text-center p-4 font-semibold text-foreground">Credits</th>
                  <th className="text-center p-4 font-semibold text-foreground">Status</th>
                  <th className="text-right p-4 font-semibold text-foreground">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEquivalencies.map((eq) => {
                  const status = statusConfig[eq.status];
                  return (
                    <tr key={eq.id} className="border-b hover:bg-secondary/20 transition-colors">
                      <td className="p-4">
                        <div>
                          <p className="font-medium text-foreground">{eq.universityCourse}</p>
                          <p className="text-sm text-muted-foreground">{eq.universityCode}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-medium text-foreground">{eq.moocCourse}</p>
                          <p className="text-sm text-muted-foreground">{eq.moocPlatform}</p>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className={cn(
                                "h-full rounded-full",
                                eq.coveragePercent >= 85 ? "bg-success" :
                                eq.coveragePercent >= 70 ? "bg-warning" : "bg-destructive"
                              )}
                              style={{ width: `${eq.coveragePercent}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">{eq.coveragePercent}%</span>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <span className="font-medium text-foreground">{eq.credits}</span>
                      </td>
                      <td className="p-4 text-center">
                        <Badge variant="outline" className={cn("gap-1", status.className)}>
                          <status.icon className="w-3 h-3" />
                          {status.label}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <Button variant="ghost" size="sm" className="gap-1">
                          Details
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-6 bento-card bg-secondary/30">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">About Course Equivalencies</h3>
              <p className="text-sm text-muted-foreground mt-1">
                <strong>Waiver Eligible:</strong> MOOCs that cover 85%+ of course content and may waive the university course.
                <br />
                <strong>Supplementary:</strong> MOOCs that cover 70-84% and can supplement but not replace the course.
                <br />
                <strong>Under Review:</strong> Mappings being evaluated by the curriculum committee.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
