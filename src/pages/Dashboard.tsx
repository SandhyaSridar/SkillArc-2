import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentCertificatesCard } from "@/components/dashboard/RecentCertificatesCard";
import { WeeklyActivityCard } from "@/components/dashboard/WeeklyActivityCard";
import { Award, Lightbulb, Sparkles, Zap, CheckCircle, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { apiUrl, getApiErrorMessage } from "@/lib/api";

async function fetchJson(path: string) {
  const response = await fetch(apiUrl(path));
  let data: any = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed for ${path} with status ${response.status}`);
  }

  return data;
}


export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [breakdown, setBreakdown] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setApiWarning("");

      const [statsResult, skillsResult, overviewResult] = await Promise.allSettled([
        fetchJson("/dashboard"),
        fetchJson("/user-skills"),
        fetchJson("/skill-overview"),
      ]);

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value);
        setRecent(statsResult.value.recent_certificates || []);
      } else {
        console.error("Stats fetch error:", statsResult.reason);
        setStats({ total_certificates: 0, verified_skills: 0, recent_certificates: [] });
        setRecent([]);
        setApiWarning(getApiErrorMessage(statsResult.reason));
      }

      if (skillsResult.status === "fulfilled") {
        setSkills(skillsResult.value.skills || []);
      } else {
        console.error("Skills fetch error:", skillsResult.reason);
        setSkills([]);
      }

      if (overviewResult.status === "fulfilled") {
        setBreakdown(overviewResult.value.breakdown || []);
      } else {
        console.error("Overview fetch error:", overviewResult.reason);
        setBreakdown([]);
      }

      setLoading(false);
    };

    fetchDashboard();
  }, []);

  if (loading && !stats) {
    return <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-medium">Initializing Portfolio...</div>;
  }

  return (
    <MainLayout>
      <div className="p-8 max-w-[1400px] mx-auto">
        {/* HEADER */}
        <div className="mb-10 flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">SkillArc Portfolio</h1>
            <p className="text-slate-500 text-lg">Verified skill mapping from your certificates.</p>
            {apiWarning ? <p className="text-amber-600 text-sm mt-2">{apiWarning}</p> : null}
          </div>
          <Button 
            onClick={() => navigate("/lab")}
            className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-6 rounded-2xl shadow-xl transition-all"
          >
            <Sparkles className="w-5 h-5 mr-2 text-cyan-400" /> Upload Certificate
          </Button>
        </div>

        {/* TOP STATS */}
        <div className="grid grid-cols-12 gap-6">
          <StatCard title="Certificates" value={stats.total_certificates} icon={<Award className="text-cyan-500" />} className="col-span-3 border-none shadow-sm bg-white" />
          <StatCard title="Verified Skills" value={stats.verified_skills} icon={<Lightbulb className="text-cyan-500" />} className="col-span-3 border-none shadow-sm bg-white" />
          <WeeklyActivityCard minutes={120} trend={10} className="col-span-6 border-none shadow-sm bg-white" />
        </div>

        {/* MAIN CONTENT GRID */}
        <div className="grid grid-cols-12 gap-6 mt-10">
          
          {/* 1. DETECTED SKILLS (Replaces TopSkillsCard to avoid hardcoded Beginner% error) */}
          <Card className="col-span-4 border-none shadow-sm bg-white">
            <CardHeader className="border-b border-slate-50">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Code2 className="w-5 h-5 text-blue-500" /> Detected Expertise
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3">
                {skills && skills.length > 0 ? skills.map((skill, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-transparent hover:border-slate-200 transition-all">
                    <span className="font-bold text-slate-700 truncate max-w-[180px]">{skill.name}</span>
                    <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-tighter">
                      <CheckCircle className="w-3 h-3" /> {skill.level}
                    </div>
                  </div>
                )) : <p className="text-center py-10 text-slate-300 italic">No skills detected yet.</p>}
              </div>
            </CardContent>
          </Card>

          {/* 2. DOMAIN STRENGTH (Replaces the awkward Radar Chart) */}
          <Card className="col-span-5 border-none shadow-sm bg-white">
            <CardHeader className="border-b border-slate-50">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" /> Domain Strength
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-8">
              <div className="space-y-8">
                {breakdown && breakdown.length > 0 ? breakdown.map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-bold text-slate-700">{item.category}</span>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.count} Skills Found</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-1000"
                        style={{ width: `${item.strength}%` }}
                      />
                    </div>
                  </div>
                )) : <div className="text-center py-20 text-slate-300 italic font-medium">Analyzing certificate domains...</div>}
              </div>
            </CardContent>
          </Card>

          {/* 3. RECENT HISTORY */}
          <RecentCertificatesCard certificates={recent || []} className="col-span-3 border-none shadow-sm" />

        </div>
      </div>
    </MainLayout>
  );
}
