import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  User, 
  Bell, 
  Save,
  Link,
  Copy,
  CheckCircle2
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";

export default function Settings() {

  // -------- PROFILE STATE ----------
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");

  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // ---------- LOAD PROFILE ----------
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch(apiUrl("/profile"));
        const data = await res.json();

        setName(data.name || "");
        setEmail(data.email || "");
        setTitle(data.title || "");
        setLocation(data.location || "");
        setBio(data.bio || "");
      } catch (err) {
        console.error("Failed to load profile", err);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // ---------- SAVE PROFILE ----------
  const saveProfile = async () => {
    try {
      await fetch(apiUrl("/profile"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          title,
          location,
          bio
        })
      });

      alert("Profile saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Error saving profile");
    }
  };

  // ---------- PORTFOLIO LINK ----------
  const portfolioLink =
    name.trim() === ""
      ? `${window.location.origin}/portfolio/demo-user`
      : `${window.location.origin}/portfolio/${name.replaceAll(" ", "-").toLowerCase()}`;

  const copyLink = () => {
    navigator.clipboard.writeText(portfolioLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="p-8 text-lg">Loading profile...</div>
      </MainLayout>
    );
  }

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

          {/* PROFILE */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <User className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Profile</h2>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={name} onChange={(e)=>setName(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Professional Title</Label>
                <Input value={title} onChange={(e)=>setTitle(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={location} onChange={(e)=>setLocation(e.target.value)} />
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <Label>Bio</Label>
              <textarea
                className="w-full min-h-24 p-3 rounded-lg border bg-card text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                value={bio}
                onChange={(e)=>setBio(e.target.value)}
              />
            </div>
          </div>

          {/* PORTFOLIO URL */}
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <Link className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Portfolio Link</h2>
            </div>

            <div className="flex items-center gap-3">
              <Input readOnly value={portfolioLink} />
              <Button variant="outline" onClick={copyLink} className="gap-2">
                {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          {/* NOTIFICATIONS (visual only) 
          <div className="bento-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent/10">
                <Bell className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <p className="font-medium text-foreground">Skill verified</p>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between py-2">
                <p className="font-medium text-foreground">Weekly digest</p>
                <Switch defaultChecked />
              </div>
            </div>
          </div>*/}

          {/* SAVE BUTTON */}
          <div className="flex justify-end">
            <Button
              onClick={saveProfile}
              className="bg-gradient-accent text-accent-foreground hover:opacity-90 gap-2"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}
