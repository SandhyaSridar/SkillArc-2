import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useCallback } from "react";
import { Upload, FileText, CheckCircle2, XCircle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExtractedSkill, SkillCategory } from "@/types";

// Mock extracted skills for demo
const mockExtractedSkills: ExtractedSkill[] = [
  { name: "Data Cleaning", category: "technical", confidence: 95, selected: true },
  { name: "SQL Queries", category: "technical", confidence: 92, selected: true },
  { name: "Tableau Visualization", category: "analytical", confidence: 88, selected: true },
  { name: "Statistical Analysis", category: "analytical", confidence: 85, selected: true },
  { name: "Data Storytelling", category: "communication", confidence: 78, selected: false },
  { name: "Spreadsheet Modeling", category: "technical", confidence: 90, selected: true },
];

const categoryColors: Record<SkillCategory, string> = {
  technical: "bg-info/10 text-info border-info/20",
  analytical: "bg-success/10 text-success border-success/20",
  communication: "bg-warning/10 text-warning border-warning/20",
  leadership: "bg-destructive/10 text-destructive border-destructive/20",
  creative: "bg-accent/10 text-accent border-accent/20",
  domain: "bg-muted text-muted-foreground border-muted",
};

type UploadState = "idle" | "uploading" | "processing" | "verification" | "complete";

export default function SkillLab() {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragOver, setDragOver] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkill[]>([]);
  const [fileName, setFileName] = useState("");

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === "application/pdf") {
      processFile(file);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setUploadState("uploading");
    
    // Simulate upload
    setTimeout(() => {
      setUploadState("processing");
      // Simulate AI processing
      setTimeout(() => {
        setExtractedSkills(mockExtractedSkills);
        setUploadState("verification");
      }, 2000);
    }, 1500);
  };

  const toggleSkill = (index: number) => {
    setExtractedSkills(prev => 
      prev.map((skill, i) => 
        i === index ? { ...skill, selected: !skill.selected } : skill
      )
    );
  };

  const confirmSkills = () => {
    setUploadState("complete");
    // Here we would save to database
  };

  const resetUpload = () => {
    setUploadState("idle");
    setExtractedSkills([]);
    setFileName("");
  };

  return (
    <MainLayout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Skill Lab
          </h1>
          <p className="text-muted-foreground mt-1">
            Upload your certificates and let AI extract your verified skills.
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Upload Zone */}
          <div className="col-span-7">
            <div className="bento-card">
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
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Drop your certificate here
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    or click to browse. Supports PDF files.
                  </p>
                  <Button variant="outline" className="gap-2">
                    <FileText className="w-4 h-4" />
                    Select PDF
                  </Button>
                </div>
              )}

              {(uploadState === "uploading" || uploadState === "processing") && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center animate-pulse">
                    <Loader2 className="w-8 h-8 text-accent animate-spin" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {uploadState === "uploading" ? "Uploading..." : "Extracting Skills..."}
                  </h3>
                  <p className="text-muted-foreground">
                    {uploadState === "uploading" 
                      ? `Uploading ${fileName}` 
                      : "AI is analyzing your certificate"}
                  </p>
                  {uploadState === "processing" && (
                    <div className="flex items-center justify-center gap-2 mt-4 text-sm text-accent">
                      <Sparkles className="w-4 h-4" />
                      Mapping to SFIA framework
                    </div>
                  )}
                </div>
              )}

              {uploadState === "verification" && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">
                        Verify Extracted Skills
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Review and confirm the skills extracted from {fileName}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-success/10 text-success">
                      {extractedSkills.filter(s => s.selected).length} selected
                    </Badge>
                  </div>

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
                          <Checkbox 
                            checked={skill.selected}
                            className="data-[state=checked]:bg-accent data-[state=checked]:border-accent"
                          />
                          <div>
                            <p className="font-medium text-foreground">{skill.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge 
                                variant="outline" 
                                className={cn("text-xs capitalize", categoryColors[skill.category])}
                              >
                                {skill.category}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {skill.confidence}% confidence
                              </span>
                            </div>
                          </div>
                        </div>
                        {skill.selected ? (
                          <CheckCircle2 className="w-5 h-5 text-success" />
                        ) : (
                          <XCircle className="w-5 h-5 text-muted-foreground/30" />
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <Button 
                      onClick={confirmSkills}
                      className="flex-1 bg-gradient-accent text-accent-foreground hover:opacity-90"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirm & Add to Profile
                    </Button>
                    <Button variant="outline" onClick={resetUpload}>
                      Upload Another
                    </Button>
                  </div>
                </div>
              )}

              {uploadState === "complete" && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-success/10 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-success" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Skills Added Successfully!
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    {extractedSkills.filter(s => s.selected).length} skills have been added to your profile.
                  </p>
                  <Button onClick={resetUpload} className="gap-2">
                    <Upload className="w-4 h-4" />
                    Upload Another Certificate
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Side Info */}
          <div className="col-span-5 space-y-4">
            <div className="bento-card">
              <h3 className="text-lg font-semibold text-foreground mb-4">How It Works</h3>
              <div className="space-y-4">
                {[
                  { step: 1, title: "Upload PDF", desc: "Drop your certificate file" },
                  { step: 2, title: "AI Parsing", desc: "Semantic skill extraction using LLM" },
                  { step: 3, title: "Verification", desc: "Review and confirm extracted skills" },
                  { step: 4, title: "Profile Update", desc: "Skills added to your portfolio" },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-accent">{item.step}</span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bento-card bg-gradient-hero text-primary-foreground">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5" />
                <span className="font-semibold">AI-Powered</span>
              </div>
              <p className="text-sm opacity-80">
                Our AI maps your certificates to industry-standard skill frameworks like SFIA, 
                ensuring your skills are recognized and comparable across platforms.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
