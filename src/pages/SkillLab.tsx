import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useCallback } from "react";
import { Upload, FileText, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExtractedSkill, SkillCategory } from "@/types";

type UploadState = "idle" | "uploading" | "processing" | "verification" | "complete";

export default function SkillLab() {

  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragOver, setDragOver] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkill[]>([]);
  const [fileName, setFileName] = useState("");
  const [serverMessage, setServerMessage] = useState("");

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === "application/pdf") processFile(file);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = async (file: File) => {
    setFileName(file.name);
    setUploadState("uploading");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("http://127.0.0.1:8000/upload-certificate", {
        method: "POST",
        body: formData,
      });

      setUploadState("processing");

      if (!response.ok) throw new Error("Backend not reachable");

      const data = await response.json();

      // Backend returns: { status, skills_detected: [{skill_name, category}], total_skills }
      const skillsFromServer = (data.skills_detected || []).map(
        (skill: { skill_name: string; category: string }) => ({
          name: skill.skill_name,
          category: skill.category as SkillCategory,
          confidence: 90,
          selected: true,
        })
      );

      setExtractedSkills(skillsFromServer);
      setServerMessage(
        skillsFromServer.length > 0
          ? "Certificate processed successfully"
          : "No skills detected — try a different certificate"
      );
      setUploadState("verification");

    } catch (error) {
      console.error(error);
      setServerMessage("Upload failed — backend not running?");
      setUploadState("idle");
    }
  };

  const toggleSkill = (index: number) => {
    setExtractedSkills(prev =>
      prev.map((skill, i) => i === index ? { ...skill, selected: !skill.selected } : skill)
    );
  };

  const confirmSkills = () => setUploadState("complete");

  const resetUpload = () => {
    setUploadState("idle");
    setExtractedSkills([]);
    setFileName("");
    setServerMessage("");
  };

  return (
    <MainLayout>
      <div className="p-8">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Skill Lab</h1>
          <p className="text-muted-foreground mt-1">
            Upload your certificates and let AI extract your verified skills.
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-7">
            <div className="bento-card">

              {/* IDLE */}
              {uploadState === "idle" && (
                <div
                  className={cn(
                    "upload-zone text-center cursor-pointer",
                    dragOver && "border-accent bg-accent/5"
                  )}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("file-input")?.click()}
                >
                  <input
                    id="file-input"
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center">
                    <Upload className="w-8 h-8 text-accent" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Drop your certificate here</h3>
                  <p className="text-muted-foreground mb-4">or click to browse. Supports PDF files.</p>
                  <Button variant="outline" className="gap-2">
                    <FileText className="w-4 h-4" /> Select PDF
                  </Button>
                </div>
              )}

              {/* UPLOADING / PROCESSING */}
              {(uploadState === "uploading" || uploadState === "processing") && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center animate-pulse">
                    <Loader2 className="w-8 h-8 text-accent animate-spin" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {uploadState === "uploading" ? "Uploading..." : "Extracting Skills..."}
                  </h3>
                  <p className="text-muted-foreground">
                    {uploadState === "uploading" ? `Uploading ${fileName}` : "Analyzing certificate"}
                  </p>
                </div>
              )}

              {/* VERIFICATION */}
              {uploadState === "verification" && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">Verify Extracted Skills</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Review and confirm the skills extracted from {fileName}
                      </p>
                      <p className="text-xs text-accent mt-1">{serverMessage}</p>
                    </div>
                    <Badge variant="secondary" className="bg-success/10 text-success">
                      {extractedSkills.filter(s => s.selected).length} selected
                    </Badge>
                  </div>

                  {extractedSkills.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <XCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p>No skills could be extracted from this certificate.</p>
                      <p className="text-xs mt-1">Try uploading a different certificate.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 mb-6">
                      {extractedSkills.map((skill, index) => (
                        <div
                          key={skill.name}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer",
                            skill.selected
                              ? "bg-accent/5 border-accent"
                              : "bg-secondary/30 border-transparent hover:border-border"
                          )}
                          onClick={() => toggleSkill(index)}
                        >
                          <div className="flex items-center gap-4">
                            <Checkbox checked={skill.selected} />
                            <div>
                              <p className="font-medium text-foreground">{skill.name}</p>
                              <span className="text-xs text-muted-foreground capitalize">
                                {skill.category} · {skill.confidence}% confidence
                              </span>
                            </div>
                          </div>
                          {skill.selected
                            ? <CheckCircle2 className="w-5 h-5 text-success" />
                            : <XCircle className="w-5 h-5 text-muted-foreground/30" />}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <Button
                      onClick={confirmSkills}
                      disabled={extractedSkills.filter(s => s.selected).length === 0}
                      className="flex-1 bg-gradient-accent text-accent-foreground hover:opacity-90"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirm & Add to Profile
                    </Button>
                    <Button variant="outline" onClick={resetUpload}>Upload Another</Button>
                  </div>
                </div>
              )}

              {/* COMPLETE */}
              {uploadState === "complete" && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-success/10 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-success" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Skills Added Successfully!</h3>
                  <Button onClick={resetUpload} className="gap-2">
                    <Upload className="w-4 h-4" /> Upload Another Certificate
                  </Button>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}