import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, FileUp, Loader2, RefreshCw, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { apiUrl, getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface UploadResponse {
  certificate_id: number;
  file_name: string;
  extracted_skills: string[];
}

interface CertificationUploaderProps {
  onConfirmed: () => void;
}

async function uploadCertificate(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(apiUrl("/upload-cert"), {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Certificate upload failed.");
  }
  return data as UploadResponse;
}

async function confirmSkills(certificateId: number, confirmedSkills: string[]) {
  const response = await fetch(apiUrl("/upload-cert/confirm"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      certificate_id: certificateId,
      confirmed_skills: confirmedSkills,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Could not save confirmed skills.");
  }
  return data;
}

export function CertificationUploader({ onConfirmed }: CertificationUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState("");
  const [certificateId, setCertificateId] = useState<number | null>(null);
  const [extractedSkills, setExtractedSkills] = useState<Array<{ name: string; selected: boolean }>>([]);
  const [message, setMessage] = useState("");

  const uploadMutation = useMutation({
    mutationFn: uploadCertificate,
    onMutate: () => {
      setProgress(8);
      setMessage("");
    },
    onSuccess: (data) => {
      setProgress(100);
      setFileName(data.file_name);
      setCertificateId(data.certificate_id);
      setExtractedSkills(data.extracted_skills.map((skill) => ({ name: skill, selected: true })));
      setMessage("AI extracted skills from your certificate. Review them before saving.");
    },
    onError: (error) => {
      setProgress(0);
      setMessage(getApiErrorMessage(error));
    },
  });

  const confirmMutation = useMutation({
    mutationFn: ({ id, skills }: { id: number; skills: string[] }) => confirmSkills(id, skills),
    onSuccess: () => {
      setMessage("Verified skills added to your profile.");
      onConfirmed();
    },
    onError: (error) => {
      setMessage(getApiErrorMessage(error));
    },
  });

  useEffect(() => {
    if (!uploadMutation.isPending) {
      return;
    }

    const timer = window.setInterval(() => {
      setProgress((current) => (current < 92 ? current + 8 : current));
    }, 180);

    return () => window.clearInterval(timer);
  }, [uploadMutation.isPending]);

  const reset = () => {
    setProgress(0);
    setFileName("");
    setCertificateId(null);
    setExtractedSkills([]);
    setMessage("");
    uploadMutation.reset();
    confirmMutation.reset();
  };

  const handleFile = (file?: File) => {
    if (!file) return;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setMessage("Please upload a PDF certificate.");
      return;
    }

    setFileName(file.name);
    uploadMutation.mutate(file);
  };

  const selectedSkills = extractedSkills.filter((skill) => skill.selected).map((skill) => skill.name);

  return (
    <div className="rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-foreground">Certification Uploader</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Drop an NPTEL, Coursera, or university certificate PDF to run AI skill extraction with a review step.
          </p>
        </div>
        {selectedSkills.length > 0 ? (
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
            {selectedSkills.length} selected
          </Badge>
        ) : null}
      </div>

      <div
        className={cn(
          "mt-5 rounded-[24px] border border-dashed p-8 text-center transition-colors",
          dragOver ? "border-sky-400 bg-sky-50" : "border-border bg-muted/30",
          uploadMutation.isPending && "pointer-events-none opacity-80"
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
        onClick={() => document.getElementById("certificate-input")?.click()}
      >
        <input
          id="certificate-input"
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-100 text-sky-700">
          {uploadMutation.isPending ? <Loader2 className="h-8 w-8 animate-spin" /> : <FileUp className="h-8 w-8" />}
        </div>
        <p className="mt-4 text-lg font-semibold text-foreground">
          {uploadMutation.isPending ? "Extracting skills..." : "Upload a PDF certificate"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          OCR/PDF parsing runs first, then Gemini maps the text to employability skills.
        </p>
        <Button variant="outline" className="mt-5">
          Choose PDF
        </Button>
      </div>

      {(uploadMutation.isPending || extractedSkills.length > 0) && (
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{fileName || "Certificate upload"}</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      )}

      {message ? (
        <div className="mt-4 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
          {message}
        </div>
      ) : null}

      {extractedSkills.length > 0 ? (
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-medium text-foreground">Review & Confirm</h4>
              <p className="text-sm text-muted-foreground">Keep the skills you want added to your verified profile.</p>
            </div>
            <Button variant="ghost" size="sm" className="gap-2" onClick={reset}>
              <RefreshCw className="h-4 w-4" />
              Start over
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {extractedSkills.map((skill, index) => (
              <label
                key={skill.name}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 transition-colors",
                  skill.selected ? "border-emerald-300 bg-emerald-50" : "border-border bg-background"
                )}
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={skill.selected}
                    onCheckedChange={() =>
                      setExtractedSkills((current) =>
                        current.map((item, currentIndex) =>
                          currentIndex === index ? { ...item, selected: !item.selected } : item
                        )
                      )
                    }
                  />
                  <span className="font-medium text-foreground">{skill.name}</span>
                </div>
                {skill.selected ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-muted-foreground" />
                )}
              </label>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              disabled={!certificateId || selectedSkills.length === 0 || confirmMutation.isPending}
              onClick={() => certificateId && confirmMutation.mutate({ id: certificateId, skills: selectedSkills })}
              className="gap-2"
            >
              {confirmMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Confirm Skills
            </Button>
            <Button variant="outline" onClick={reset}>
              Upload another
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
