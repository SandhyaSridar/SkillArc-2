import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useCallback } from "react";
import { Upload, FileText, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { apiUrl, getApiBase, getApiErrorMessage } from "@/lib/api";
import type { ExtractedSkill, SkillCategory } from "@/types";

type UploadState = "idle" | "uploading" | "processing" | "verification" | "complete";

export default function SkillLab() {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragOver, setDragOver] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkill[]>([]);
  const [fileName, setFileName] = useState("");
  const [serverMessage, setServerMessage] = useState("");
  const [certificateId, setCertificateId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);

  const isPdf = (file: File) => {
    const byMimeType = file.type === "application/pdf";
    const byExtension = file.name.toLowerCase().endsWith(".pdf");
    return byMimeType || byExtension;
  };

  const tryProcessFile = (file?: File) => {
    if (!file) return;
    if (!isPdf(file)) {
      setUploadState("idle");
      setServerMessage("Please upload a valid PDF file.");
      return;
    }
    setServerMessage("");
    processFile(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    tryProcessFile(file);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    tryProcessFile(file);
    e.currentTarget.value = "";
  };

  const processFile = async (file: File) => {
    setFileName(file.name);
    setUploadState("uploading");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(apiUrl("/upload-certificate"), {
        method: "POST",
        body: formData,
      });

      setUploadState("processing");

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Upload failed with status ${response.status}`);
      }

      const data = await response.json();

      const skillsFromServer = (data.skills_detected || []).map(
        (skill: { skill_name: string; category: string }) => ({
          name: skill.skill_name,
          category: skill.category as SkillCategory,
          confidence: 90,
          selected: true,
        })
      );

      setExtractedSkills(skillsFromServer);
      setCertificateId(data.certificate_id ?? null);
      setServerMessage(
        skillsFromServer.length > 0
          ? "Certificate processed successfully."
          : "No skills detected. Try a different certificate."
      );
      setUploadState("verification");
    } catch (error) {
      console.error(error);
      setServerMessage(getApiErrorMessage(error));
      setCertificateId(null);
      setUploadState("idle");
    }
  };

  const toggleSkill = (index: number) => {
    setExtractedSkills((prev) =>
      prev.map((skill, i) => (i === index ? { ...skill, selected: !skill.selected } : skill))
    );
  };

  const confirmSkills = async () => {
    if (!certificateId) {
      setServerMessage("Certificate session is missing. Please upload again.");
      return;
    }

    const selectedSkills = extractedSkills.filter((skill) => skill.selected);
    if (selectedSkills.length === 0) {
      setServerMessage("Select at least one skill to confirm.");
      return;
    }

    setConfirming(true);
    try {
      const response = await fetch(apiUrl("/certificate-skills/confirm"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificate_id: certificateId,
          selected_skills: selectedSkills.map((skill) => ({
            skill_name: skill.name,
            category: skill.category,
            proficiency_level: "Verified",
          })),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to save selected skills");
      }

      setServerMessage("Skills saved and added to your profile.");
      setUploadState("complete");
    } catch (error) {
      console.error(error);
      setServerMessage(getApiErrorMessage(error));
    } finally {
      setConfirming(false);
    }
  };

  const resetUpload = () => {
    setUploadState("idle");
    setExtractedSkills([]);
    setFileName("");
    setServerMessage("");
    setCertificateId(null);
    setConfirming(false);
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
              {uploadState === "idle" && (
                <div
                  className={cn(
                    "upload-zone cursor-pointer text-center",
                    dragOver && "border-accent bg-accent/5"
                  )}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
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
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
                    <Upload className="h-8 w-8 text-accent" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">Drop your certificate here</h3>
                  <p className="mb-4 text-muted-foreground">or click to browse. Supports PDF files.</p>
                  {serverMessage ? (
                    <p className="mb-4 text-sm text-destructive">{serverMessage}</p>
                  ) : null}
                  <p className="mb-4 text-xs text-muted-foreground">API target: {getApiBase()}</p>
                  <Button variant="outline" className="gap-2">
                    <FileText className="h-4 w-4" /> Select PDF
                  </Button>
                </div>
              )}

              {(uploadState === "uploading" || uploadState === "processing") && (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 animate-pulse">
                    <Loader2 className="h-8 w-8 animate-spin text-accent" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">
                    {uploadState === "uploading" ? "Uploading..." : "Extracting Skills..."}
                  </h3>
                  <p className="text-muted-foreground">
                    {uploadState === "uploading" ? `Uploading ${fileName}` : "Analyzing certificate"}
                  </p>
                </div>
              )}

              {uploadState === "verification" && (
                <div>
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">Verify Extracted Skills</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Review and confirm the skills extracted from {fileName}
                      </p>
                      <p className="mt-1 text-xs text-accent">{serverMessage}</p>
                    </div>
                    <Badge variant="secondary" className="bg-success/10 text-success">
                      {extractedSkills.filter((skill) => skill.selected).length} selected
                    </Badge>
                  </div>

                  {extractedSkills.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                      <XCircle className="mx-auto mb-3 h-10 w-10 opacity-30" />
                      <p>No skills could be extracted from this certificate.</p>
                      <p className="mt-1 text-xs">Try uploading a different certificate.</p>
                    </div>
                  ) : (
                    <div className="mb-6 space-y-3">
                      {extractedSkills.map((skill, index) => (
                        <div
                          key={skill.name}
                          className={cn(
                            "cursor-pointer rounded-xl border p-4 transition-all",
                            skill.selected
                              ? "border-accent bg-accent/5"
                              : "border-transparent bg-secondary/30 hover:border-border"
                          )}
                          onClick={() => toggleSkill(index)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <Checkbox checked={skill.selected} />
                              <div>
                                <p className="font-medium text-foreground">{skill.name}</p>
                                <span className="text-xs capitalize text-muted-foreground">
                                  {skill.category} - {skill.confidence}% confidence
                                </span>
                              </div>
                            </div>
                            {skill.selected ? (
                              <CheckCircle2 className="h-5 w-5 text-success" />
                            ) : (
                              <XCircle className="h-5 w-5 text-muted-foreground/30" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <Button
                      onClick={confirmSkills}
                      disabled={extractedSkills.filter((skill) => skill.selected).length === 0 || confirming}
                      className="flex-1 bg-gradient-accent text-accent-foreground hover:opacity-90"
                    >
                      {confirming ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      {confirming ? "Saving..." : "Confirm & Add to Profile"}
                    </Button>
                    <Button variant="outline" onClick={resetUpload}>
                      Upload Another
                    </Button>
                  </div>
                </div>
              )}

              {uploadState === "complete" && (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10">
                    <CheckCircle2 className="h-8 w-8 text-success" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">Skills Added Successfully!</h3>
                  <Button onClick={resetUpload} className="gap-2">
                    <Upload className="h-4 w-4" /> Upload Another Certificate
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
