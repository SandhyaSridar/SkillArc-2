import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { 
  User, 
  Bell, 
  Shield, 
  Palette,
  Save,
  Mail,
  Link
} from "lucide-react";

export default function Settings() {
  return (
    <MainLayout>
      <div className="p-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and application preferences.
          </p>
        </div>

        <div className="space-y-8">
          {/* Profile Section */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <User className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Profile</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" defaultValue="Alex Chen" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" defaultValue="alex@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Professional Title</Label>
                <Input id="title" defaultValue="Data Analyst & ML Enthusiast" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" defaultValue="San Francisco, CA" />
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <textarea 
                id="bio"
                className="w-full min-h-24 p-3 rounded-lg border bg-card text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                defaultValue="Passionate about turning data into actionable insights."
              />
            </div>
          </div>

          {/* Portfolio URL */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <Link className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Portfolio URL</h2>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center">
                  <span className="px-3 py-2 bg-secondary rounded-l-lg text-muted-foreground text-sm">
                    skillarc.dev/
                  </span>
                  <Input 
                    defaultValue="alex-chen" 
                    className="rounded-l-none"
                  />
                </div>
              </div>
              <Button variant="outline">Check Availability</Button>
            </div>
          </div>

          {/* Notifications */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <Bell className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
            </div>
            
            <div className="space-y-4">
              {[
                { id: "skill-verified", label: "Skill verified", desc: "When a skill extraction is confirmed" },
                { id: "new-recs", label: "New recommendations", desc: "Personalized course suggestions" },
                { id: "portfolio-views", label: "Portfolio views", desc: "When someone views your portfolio" },
                { id: "weekly-digest", label: "Weekly digest", desc: "Summary of your learning progress" },
              ].map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              ))}
            </div>
          </div>

          {/* Privacy */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <Shield className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Privacy</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-foreground">Public Portfolio</p>
                  <p className="text-sm text-muted-foreground">Allow anyone with the link to view your portfolio</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-foreground">Show Email</p>
                  <p className="text-sm text-muted-foreground">Display your email on your public portfolio</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-foreground">Searchable Profile</p>
                  <p className="text-sm text-muted-foreground">Allow recruiters to find you through search</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button className="bg-gradient-accent text-accent-foreground hover:opacity-90 gap-2">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
