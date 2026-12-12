import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { useSubjects } from "../hooks/useSubjects";
import { useSubsubjects } from "../hooks/useSubsubjects";
import { useChapters } from "../hooks/useChapters";
import { useQuestions } from "../hooks/useQuestions";
import { useToast } from "../hooks/useToast";
import { CLASS_OPTIONS } from "../utils/classes";
import {
  parseQuestionsCsv,
  SAMPLE_CSV_CONTENT,
  validateQuestionRow,
} from "../utils/csvParser";
import { Card, CardBody, CardHeader } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Select } from "../components/common/Select";
import { SearchableSelect } from "../components/common/SearchableSelect";
import { EmptyState } from "../components/common/EmptyState";
import { QuestionForm } from "../components/questions/QuestionForm";

export function CsvImportPage() {
  const { fetchSubjects } = useSubjects();
  const { fetchSubsubjects } = useSubsubjects();
  const { fetchChapters } = useChapters();
  const { saveQuestion, submitCsvQuestions } = useQuestions();
  const toast = useToast();

  // Dependent dropdown state
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subsubjectId, setSubsubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");

  const [subjects, setSubjects] = useState([]);
  const [subsubjects, setSubsubjects] = useState([]);
  const [chapters, setChapters] = useState([]);

  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingSubsubjects, setLoadingSubsubjects] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // CSV file & parsed questions state
  const [fileInfo, setFileInfo] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef(null);

  // Class -> Subjects
  useEffect(() => {
    setSubjectId("");
    setSubsubjectId("");
    setChapterId("");
    setSubsubjects([]);
    setChapters([]);
    if (!classId) {
      setSubjects([]);
      return;
    }
    let cancelled = false;
    setLoadingSubjects(true);
    fetchSubjects(classId)
      .then((list) => {
        if (!cancelled) setSubjects(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingSubjects(false);
      });
    return () => {
      cancelled = true;
    };
  }, [classId, fetchSubjects]);

  // Subject -> Sub-Subjects
  useEffect(() => {
    setSubsubjectId("");
    setChapterId("");
    setChapters([]);
    if (!classId || !subjectId) {
      setSubsubjects([]);
      return;
    }
    let cancelled = false;
    setLoadingSubsubjects(true);
    fetchSubsubjects(classId, subjectId)
      .then((list) => {
        if (!cancelled) setSubsubjects(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingSubsubjects(false);
      });
    return () => {
      cancelled = true;
    };
  }, [classId, subjectId, fetchSubsubjects]);

  // Sub-Subject -> Chapters
  useEffect(() => {
    setChapterId("");
    if (!subsubjectId) {
      setChapters([]);
      return;
    }
    let cancelled = false;
    setLoadingChapters(true);
    fetchChapters(subsubjectId)
      .then((list) => {
        if (!cancelled) setChapters(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingChapters(false);
      });
    return () => {
      cancelled = true;
    };
  }, [subsubjectId, fetchChapters]);

  // Keep parsed questions' metadata synced if user changes dropdowns
  useEffect(() => {
    if (questions.length > 0 && chapterId) {
      setQuestions((prev) =>
        prev.map((q) => ({
          ...q,
          classid: classId,
          subjectid: subjectId,
          subsubjectid: subsubjectId,
          chapterid: chapterId,
        }))
      );
    }
  }, [classId, subjectId, subsubjectId, chapterId]); // eslint-disable-line react-hooks/exhaustive-deps

  const processCsvFile = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      toast.error("Please upload a valid .csv file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      const parsed = parseQuestionsCsv(text, {
        classId,
        subjectId,
        subsubjectId,
        chapterId,
      });

      if (parsed.length === 0) {
        toast.warning("No question rows found in the CSV file.");
        return;
      }

      setFileInfo({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
      setQuestions(parsed);
      setActiveIndex(0);
      toast.success(`Loaded ${parsed.length} questions from ${file.name}.`);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processCsvFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!chapterId) {
      toast.warning("Please select Class, Subject, Sub-Subject, and Chapter first.");
      return;
    }
    const file = e.dataTransfer.files?.[0];
    processCsvFile(file);
  };

  const handleClearCsv = () => {
    setFileInfo(null);
    setQuestions([]);
    setActiveIndex(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mcqforge_sample_questions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveRow = (index, updatedData) => {
    setQuestions((prev) => {
      const next = [...prev];
      next[index] = updatedData;
      return next;
    });
  };

  const validationStats = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let saved = 0;
    const issuesByIndex = questions.map((q) => {
      const issues = validateQuestionRow(q);
      if (issues.length === 0) valid += 1;
      else invalid += 1;
      if (q.qnum) saved += 1;
      return issues;
    });
    return { valid, invalid, saved, issuesByIndex };
  }, [questions]);

  // Saves all unsaved valid rows sequentially via POST /add-question-questionBank
  const handleSaveAllToBank = async () => {
    const unsavedValidIndices = questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => !q.qnum && validationStats.issuesByIndex[idx].length === 0);

    if (unsavedValidIndices.length === 0) {
      toast.info("No unsaved valid questions remaining.");
      return;
    }

    setBatchSaving(true);
    setBatchProgress({ current: 0, total: unsavedValidIndices.length });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < unsavedValidIndices.length; i++) {
      const { q, idx } = unsavedValidIndices[i];
      const res = await saveQuestion(q, null);
      if (res.ok) {
        successCount += 1;
        handleSaveRow(idx, { ...q, qnum: res.data?.qnum || q.qnum });
      } else {
        failCount += 1;
      }
      setBatchProgress({ current: i + 1, total: unsavedValidIndices.length });
    }

    setBatchSaving(false);
    if (failCount === 0) {
      toast.success(`Saved all ${successCount} questions to the Question Bank!`);
    } else {
      toast.warning(`Saved ${successCount} questions; ${failCount} failed.`);
    }
  };

  // Preserves exact submit-questions API call from ADMIN/src/pages/UploadCsvForm.jsx
  const handleSubmitAllEndpoint = async () => {
    const payload = {
      metadata: {
        class_id: classId,
        subject_id: subjectId,
        sub_subject_id: subsubjectId,
        chapter_id: chapterId,
      },
      questions,
    };

    const res = await submitCsvQuestions(payload);
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Target Chapter Selection */}
      <Card>
        <CardHeader
          title="CSV Bulk Import"
          description="Select the target curriculum hierarchy, upload a CSV file, and review or save questions."
          action={
            <Button variant="secondary" size="sm" onClick={handleDownloadSample}>
              <Download className="w-3.5 h-3.5" />
              Sample CSV
            </Button>
          }
        />

        <CardBody className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="1. Class"
              required
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Select Class"
              options={CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName }))}
            />

            <SearchableSelect
              label="2. Subject"
              required
              value={subjectId}
              onChange={setSubjectId}
              disabled={!classId}
              loading={loadingSubjects}
              placeholder={classId ? "Select Subject" : "Select class first"}
              options={subjects.map((s) => ({
                value: s.subject_id,
                label: s.subject_name,
              }))}
            />

            <SearchableSelect
              label="3. Sub-Subject"
              required
              value={subsubjectId}
              onChange={setSubsubjectId}
              disabled={!subjectId}
              loading={loadingSubsubjects}
              placeholder={subjectId ? "Select Sub-Subject" : "Select subject first"}
              options={subsubjects.map((ss) => ({
                value: ss.subsubjectid,
                label: ss.subsubjectname,
              }))}
            />

            <SearchableSelect
              label="4. Chapter"
              required
              value={chapterId}
              onChange={setChapterId}
              disabled={!subsubjectId}
              loading={loadingChapters}
              placeholder={subsubjectId ? "Select Chapter" : "Select sub-subject first"}
              options={chapters.map((ch) => ({
                value: ch.chapterid,
                label: ch.chaptername,
              }))}
            />
          </div>

          {/* Step 2: Drag & Drop Upload */}
          {!chapterId ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <p className="text-sm text-slate-500">
                Select Class, Subject, Sub-Subject, and Chapter above to unlock CSV upload.
              </p>
            </div>
          ) : (
            <div>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-slate-900">
                  Drag and drop your CSV file here, or{" "}
                  <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer underline underline-offset-2">
                    browse files
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </p>
                <p className="text-xs text-slate-500 mt-1.5">
                  Required CSV columns (with header row):{" "}
                  <code className="font-mono text-slate-700">
                    question, option1, option2, option3, option4, answer
                  </code>
                </p>
              </div>

              {fileInfo && (
                <div className="mt-3 p-3.5 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{fileInfo.name}</p>
                      <p className="text-xs text-slate-500">
                        {fileInfo.sizeKb} KB · {questions.length} parsed ·{" "}
                        <span className="text-emerald-600 font-medium">
                          {validationStats.valid} valid
                        </span>
                        {validationStats.invalid > 0 && (
                          <span className="text-amber-600 font-medium">
                            {" "}
                            · {validationStats.invalid} need attention
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleClearCsv}>
                    <X className="w-4 h-4" />
                    Clear
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Step 3: Validation Summary + Question Queue + Editor */}
      {questions.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Queue */}
          <Card className="lg:col-span-4 flex flex-col max-h-[680px]">
            <CardHeader
              title={`Parsed Questions (${questions.length})`}
              description={`${validationStats.saved} saved to Question Bank`}
            />

            {/* Batch Save Progress */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 space-y-2.5">
              <Button
                className="w-full"
                size="sm"
                loading={batchSaving}
                onClick={handleSaveAllToBank}
                disabled={validationStats.valid === validationStats.saved}
              >
                <Send className="w-3.5 h-3.5" />
                Save All Valid to Question Bank
              </Button>

              {batchSaving && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Uploading questions...</span>
                    <span>
                      {batchProgress.current} / {batchProgress.total}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{
                        width: `${Math.round(
                          (batchProgress.current / Math.max(1, batchProgress.total)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {questions.map((q, idx) => {
                const issues = validationStats.issuesByIndex[idx] || [];
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors ${
                      isActive ? "bg-indigo-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 line-clamp-2 font-odia">
                        {q.question || "(Empty question text)"}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px]">
                        {q.qnum ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            Saved ({q.qnum})
                          </span>
                        ) : issues.length > 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            {issues[0]}
                          </span>
                        ) : (
                          <span className="text-slate-500">Ready · Ans: {q.answer}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Right Editor */}
          <Card className="lg:col-span-8">
            <CardHeader
              title="Review & Save Question"
              description="Inspect, edit, or attach an optional image before saving."
            />
            <CardBody>
              {questions[activeIndex] ? (
                <QuestionForm
                  data={questions[activeIndex]}
                  index={activeIndex}
                  total={questions.length}
                  onSave={handleSaveRow}
                  onNext={() =>
                    setActiveIndex((prev) => Math.min(prev + 1, questions.length - 1))
                  }
                  onPrev={() => setActiveIndex((prev) => Math.max(prev - 1, 0))}
                  onSubmit={handleSubmitAllEndpoint}
                />
              ) : (
                <EmptyState icon={FileSpreadsheet} title="Select a row to review" />
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
