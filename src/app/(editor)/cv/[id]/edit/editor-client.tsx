"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileText,
  Languages,
  Loader2,
  Mail,
  MessageCircleQuestion,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { CVEditorSidebar } from "@/components/editor/CVEditorSidebar";
import { GenerateCoverLetterModal } from "@/components/editor/GenerateCoverLetterModal";
import { TranslateCvModal } from "@/components/editor/TranslateCvModal";
import { ChatLauncher } from "@/components/chat/ChatLauncher";
import { ThemeCustomizer, type ThemeConfig } from "@/components/editor/ThemeCustomizer";
import { updateResume } from "@/lib/resume-actions";
import { downloadCvPdf, downloadCvDocx } from "@/lib/download-pdf";
import { JobMatch } from "@/components/ats/JobMatch";
import { CvLocale } from "@/components/cv-locale";
import { FitA4 } from "@/components/editor/FitA4";
import { localizeForRender, isRtlLanguage } from "@/lib/cv/cv-languages";
import { countryFormat } from "@/lib/cv/country-formats";
import { useToast } from "@/components/ui/Toast";
import type { CVData } from "@/lib/cv-types";
import { getTemplate } from "@/lib/templates";
import { isBatch3Slug, toCDShape } from "@/lib/cd-adapter";
import { SAMPLE_CV_DATA, isBlankCV } from "@/lib/cv-sample";
import { RestoreCVModal } from "./restore-modal";
import { TailoredBanner } from "./tailored-banner";

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function EditorClient({
  resumeId,
  initialTitle,
  initialData,
  templateSlug,
  hasSnapshot,
  isPro,
}: {
  resumeId: string;
  initialTitle: string;
  initialData: CVData;
  templateSlug: string;
  hasSnapshot: boolean;
  isPro: boolean;
}) {
  const template = getTemplate(templateSlug);
  const TemplateComponent = template.Component;
  const [cvData, setCvData] = useState<CVData>(initialData);
  const [cvName, setCvName] = useState(initialTitle);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [justSaved, setJustSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [makingDocx, setMakingDocx] = useState(false);
  const [matchOpen, setMatchOpen] = useState(false);
  const shown = localizeForRender(cvData); // RR-478: headings, dates and phone in the CV's language
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [coverLetterOpen, setCoverLetterOpen] = useState(false);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  // Dynamic Theme & Typography state
  const [theme, setTheme] = useState<ThemeConfig>({
    primary: "#1e3a8a",
    secondary: "#3b82f6",
    background: "#ffffff",
    textColor: "#0f172a",
    fontFamily: "font-sans",
    fontSizeScale: "scale-base",
  });

  const isInitialMount = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevStatusRef = useRef<SaveStatus>("saved");
  const showToast = useToast();
  const router = useRouter();

  const saveNow = useCallback(async () => {
    setSaveStatus("saving");
    try {
      await updateResume(resumeId, { title: cvName, data: cvData });
      setSaveStatus("saved");
    } catch (err) {
      setSaveStatus("error");
      console.error("Save failed", err);
      throw err;
    }
  }, [resumeId, cvName, cvData]);

  const flushSave = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    await saveNow();
  }, [saveNow]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setSaveStatus("idle");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void saveNow().catch(() => {});
    }, 1500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [saveNow]);

  useEffect(() => {
    const wasInProgress = prevStatusRef.current === "saving";
    prevStatusRef.current = saveStatus;
    if (saveStatus === "saved" && wasInProgress) {
      setJustSaved(true);
      const t = setTimeout(() => setJustSaved(false), 2000);
      return () => clearTimeout(t);
    }
  }, [saveStatus]);

  const handleAllCvsClick = async (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      await flushSave();
    } catch {
      showToast(
        "Couldn't save your changes — please try again",
        "error",
      );
      return;
    }
    router.push("/dashboard");
  };

  useEffect(() => {
    document.title = cvName ? `${cvName} - AlmiCV` : "AlmiCV";
  }, [cvName]);

  useEffect(() => {
    if (cvName !== "Untitled CV") return;
    const fullName = cvData.basics?.fullName?.trim();
    if (!fullName) return;
    setCvName(`${fullName} - CV`);
  }, [cvData, cvName]);

  return (
    <div className="flex min-h-screen flex-col bg-cream-soft">
      <div className="print-hide sticky top-0 z-30 border-b border-plum/10 bg-white/95 backdrop-blur-md">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/dashboard"
              onClick={handleAllCvsClick}
              className="inline-flex items-center gap-2 rounded-pill border border-plum/15 px-4 py-2 text-sm font-medium text-plum transition-colors hover:bg-cream-soft focus:outline-none focus:ring-2 focus:ring-plum/15"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">All my CVs</span>
            </Link>
            <div className="h-6 w-px bg-plum/15" />
            <input
              value={cvName}
              onChange={(e) => setCvName(e.target.value)}
              placeholder="Untitled CV"
              className="min-w-0 flex-1 rounded border-0 bg-transparent px-2 py-1 text-base font-medium text-plum focus:outline-none focus:ring-2 focus:ring-coral/30 sm:max-w-[280px]"
            />
            <SaveIndicator status={saveStatus} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isPro && (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-pill border border-coral/40 bg-coral-soft/40 px-4 py-2 text-sm font-semibold text-coral-deep transition-colors hover:border-coral hover:bg-coral-soft/60 focus:outline-none focus:ring-4 focus:ring-coral/30"
              >
                <Sparkles className="h-4 w-4" />
                <span className="hidden sm:inline">Upgrade to Pro</span>
              </Link>
            )}
            <button
              type="button"
              disabled={saveStatus === "saving"}
              onClick={() => {
                void flushSave().catch(() => {});
              }}
              className={`inline-flex items-center gap-2 rounded-pill px-4 py-2 text-sm font-medium text-white transition-colors focus:outline-none focus:ring-4 disabled:opacity-70 ${
                saveStatus === "error"
                  ? "bg-coral-deep hover:bg-coral-deep focus:ring-coral/30"
                  : "bg-coral hover:bg-coral-deep focus:ring-coral/30"
              }`}
            >
              {saveStatus === "saving" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : justSaved ? (
                <Check className="h-4 w-4" />
              ) : saveStatus === "error" ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {saveStatus === "saving"
                  ? "Saving…"
                  : justSaved
                    ? "Saved"
                    : saveStatus === "error"
                      ? "Retry"
                      : "Save"}
              </span>
            </button>
            <Link
              href={`/cv/${resumeId}/tailor`}
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Tailor for Job</span>
            </Link>
            <button
              type="button"
              onClick={() => setCoverLetterOpen(true)}
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              <Mail className="h-4 w-4" />
              <span className="hidden sm:inline">Cover Letter</span>
            </button>
            <button
              type="button"
              onClick={() => setTranslateOpen(true)}
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              <Languages className="h-4 w-4" />
              <span className="hidden sm:inline">Translate</span>
            </button>
            <Link
              href="/interview-prep"
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              <MessageCircleQuestion className="h-4 w-4" />
              <span className="hidden sm:inline">Interview Prep</span>
            </Link>
            {hasSnapshot && (
              <button
                type="button"
                onClick={() => setRestoreOpen(true)}
                className="inline-flex items-center gap-2 rounded-pill border border-plum/15 px-4 py-2 text-sm font-medium text-plum transition-colors hover:bg-cream-soft focus:outline-none focus:ring-2 focus:ring-plum/15"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Restore previous</span>
              </button>
            )}
            <button
              type="button"
              disabled={downloading}
              onClick={async () => {
                if (downloading) return;
                setDownloading(true);
                try {
                  setSaveStatus("saving");
                  await updateResume(resumeId, { title: cvName, data: cvData });
                  setSaveStatus("saved");
                  await downloadCvPdf(resumeId);
                  showToast("PDF downloaded", "success");
                } catch (err) {
                  console.error("PDF download failed", err);
                  showToast("Couldn't generate PDF, please try again", "error");
                } finally {
                  setDownloading(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30 disabled:opacity-70"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloading ? "Generating…" : "Download PDF"}
            </button>
            <button
              type="button"
              disabled={makingDocx}
              title="The same content in a clean Word layout you can edit"
              onClick={async () => {
                if (makingDocx) return;
                setMakingDocx(true);
                try {
                  await flushSave();
                  await downloadCvDocx(resumeId);
                  showToast("Word file downloaded: same content, clean editable layout", "success");
                } catch {
                  showToast("Couldn't make the Word file, please try again", "error");
                } finally {
                  setMakingDocx(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-pill bg-coral px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30 disabled:opacity-70"
            >
              {makingDocx ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              {makingDocx ? "Making…" : "Word (.docx)"}
            </button>
            <button
              type="button"
              onClick={() => setMatchOpen(true)}
              className="inline-flex items-center gap-2 rounded-pill border border-plum/15 px-4 py-2 text-sm font-medium text-plum transition-colors hover:bg-plum/5"
            >
              <Target className="h-4 w-4" />
              Match a job
            </button>
            <a
              href={`/cv/${resumeId}/print`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-pill border border-plum/15 px-4 py-2 text-sm font-medium text-plum transition-colors hover:bg-plum/5"
            >
              <Printer className="h-4 w-4" />
              Print
            </a>
          </div>
        </div>
        <div
          role="tablist"
          aria-label="Editor view"
          className="flex gap-2 border-t border-plum/10 px-4 py-2 md:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "edit"}
            aria-controls="edit-panel"
            onClick={() => setActiveTab("edit")}
            className={`min-h-[48px] flex-1 rounded-pill text-sm font-medium transition-colors ${
              activeTab === "edit"
                ? "bg-coral text-white"
                : "bg-cream-soft text-plum hover:bg-cream"
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preview"}
            aria-controls="preview-panel"
            onClick={() => setActiveTab("preview")}
            className={`min-h-[48px] flex-1 rounded-pill text-sm font-medium transition-colors ${
              activeTab === "preview"
                ? "bg-coral text-white"
                : "bg-cream-soft text-plum hover:bg-cream"
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside
          id="edit-panel"
          role="tabpanel"
          className={`print-hide w-full overflow-y-auto border-r border-plum/10 bg-white md:w-[420px] md:block ${
            activeTab === "edit" ? "block" : "hidden"
          }`}
        >
          <div className="p-6">
            {/* Real-Time Theme & Typography Customizer Engine */}
            <ThemeCustomizer
              theme={theme}
              onChange={(updated) => setTheme((prev) => ({ ...prev, ...updated }))}
            />

            <CVEditorSidebar data={cvData} onChange={setCvData} templateSlug={templateSlug} />
          </div>
        </aside>
        <main
          id="preview-panel"
          role="tabpanel"
          className={`flex-1 flex-col items-center overflow-y-auto bg-cream p-8 md:flex ${
            activeTab === "preview" ? "flex" : "hidden"
          }`}
        >
          <p className="print-hide mb-3 text-xs uppercase tracking-widest text-plum-soft">
            Live preview · A4
          </p>
          {isRtlLanguage(cvData.language) && !countryFormat(templateSlug) && (
            <p className="print-hide mb-4 w-full max-w-[600px] rounded-lg border border-plum/15 bg-white px-4 py-3 text-sm text-plum-soft">
              Your CV reads right to left. The six country formats are built for that. In other designs some lines or bullets may sit on the wrong side.
            </p>
          )}
          {isBlankCV(cvData) && (
            <div className="print-hide mb-4 w-full max-w-[600px] rounded-lg border border-plum/15 bg-white px-4 py-3 text-center">
              <p className="mb-2 text-sm text-plum-soft">
                This CV is empty. Load the example layout to see the full
                design, then edit the text.
              </p>
              <button
                type="button"
                onClick={() => setCvData(SAMPLE_CV_DATA)}
                className="inline-flex items-center gap-1.5 rounded-md bg-plum px-3 py-1.5 text-sm font-medium text-white hover:bg-plum/90"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load example layout
              </button>
            </div>
          )}
          <div 
            className={`print-target w-full max-w-[794px] ${theme.fontFamily}`}
            style={{
              ["--almi-primary" as any]: theme.primary,
              ["--almi-secondary" as any]: theme.secondary,
              ["--almi-bg" as any]: theme.background,
              ["--almi-text" as any]: theme.textColor,
            }}
          >
            <FitA4>
            <CvLocale data={cvData}>
            {/* Batch 3 templates consume CD's pseudo-CVData shape; adapt
             *  at the boundary. Batch 1+2 templates take CVData directly. */}
            <TemplateComponent
              data={
                (isBatch3Slug(templateSlug)
                  ? toCDShape(shown)
                  : shown) as unknown as CVData
              }
              paginated
            />
            </CvLocale>
            </FitA4>
          </div>
        </main>
      </div>

      {hasSnapshot && (
        <TailoredBanner
          resumeId={resumeId}
          onRestoreClick={() => setRestoreOpen(true)}
        />
      )}

      <RestoreCVModal
        open={restoreOpen}
        resumeId={resumeId}
        onClose={() => setRestoreOpen(false)}
      />

      <GenerateCoverLetterModal
        open={coverLetterOpen}
        onClose={() => setCoverLetterOpen(false)}
        cvId={resumeId}
        onSaved={() =>
          showToast("✨ Cover letter saved", "success", {
            label: "View all →",
            href: `/cv/${resumeId}/cover-letters`,
          })
        }
      />

      <TranslateCvModal
        open={translateOpen}
        onClose={() => setTranslateOpen(false)}
        cvId={resumeId}
      />

      {matchOpen && (
        <div className="print-hide fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-plum/40 p-4" onClick={() => setMatchOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Match a job" className="my-6 w-full max-w-2xl rounded-2xl bg-cream p-6 shadow-warm-card" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && setMatchOpen(false)}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-plum">Match this CV to a job</h2>
              <button type="button" autoFocus aria-label="Close" onClick={() => setMatchOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-plum hover:bg-plum/5"><X className="h-5 w-5" /></button>
            </div>
            <JobMatch cv={cvData} />
          </div>
        </div>
      )}

      <ChatLauncher cvId={resumeId} />
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "idle") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-plum-faint">
        <span className="h-2 w-2 rounded-full bg-coral" />
        Unsaved changes
      </span>
    );
  }
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-plum-faint">
        <span className="h-2 w-2 animate-pulse rounded-full bg-coral" />
        Saving…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-plum-soft">
        <Check className="h-3 w-3 text-sage" />
        Saved
      </span>
    );
  }
  return (
    <span className="text-xs text-coral-deep">Save failed</span>
  );
}
