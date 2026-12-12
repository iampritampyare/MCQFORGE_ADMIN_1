import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import { useSubjects } from "../hooks/useSubjects";
import { useSubsubjects } from "../hooks/useSubsubjects";
import { useChapters } from "../hooks/useChapters";
import { useQuestions } from "../hooks/useQuestions";
import { useToast } from "../hooks/useToast";
import { CLASS_OPTIONS } from "../utils/classes";
import { resolveQuestionImageSrc } from "../utils/imageUtils";
import { Card, CardBody, CardHeader } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Select } from "../components/common/Select";
import { SearchableSelect } from "../components/common/SearchableSelect";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { EmptyState } from "../components/common/EmptyState";
import { TableSkeleton } from "../components/common/Skeleton";
import { Pagination } from "../components/common/Pagination";
import { QuestionForm } from "../components/questions/QuestionForm";
import { QuestionCreationLogicPanel } from "../components/questions/QuestionCreationLogicPanel";

const PAGE_SIZE = 10;

export function QuestionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "create" ? "create" : "browse";
  const [mode, setMode] = useState(initialMode);

  const { fetchSubjects } = useSubjects();
  const { fetchSubsubjects } = useSubsubjects();
  const { fetchChapters } = useChapters();
  const { fetchQuestionsByChapter, deleteQuestion } = useQuestions();
  const toast = useToast();

  // Shared dependent selectors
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

  // Browse state
  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  // Edit modal & Delete confirm
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL query param
  const switchMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === "create") {
      setSearchParams({ mode: "create" });
    } else {
      setSearchParams({});
    }
  };

  useEffect(() => {
    const paramMode = searchParams.get("mode") === "create" ? "create" : "browse";
    setMode(paramMode);
  }, [searchParams]);

  // Dependent dropdown 1: Class -> Subjects
  useEffect(() => {
    setSubjectId("");
    setSubsubjectId("");
    setChapterId("");
    setSubsubjects([]);
    setChapters([]);
    setQuestions([]);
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

  // Dependent dropdown 2: Subject -> Subsubjects
  useEffect(() => {
    setSubsubjectId("");
    setChapterId("");
    setChapters([]);
    setQuestions([]);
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

  // Dependent dropdown 3: Subsubject -> Chapters
  useEffect(() => {
    setChapterId("");
    setQuestions([]);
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

  // Fetch questions for selected chapter
  const loadQuestions = useCallback(async () => {
    if (!chapterId) {
      setQuestions([]);
      return;
    }
    setLoadingQuestions(true);
    try {
      const list = await fetchQuestionsByChapter(chapterId);
      setQuestions(list);
      setPage(1);
    } finally {
      setLoadingQuestions(false);
    }
  }, [chapterId, fetchQuestionsByChapter]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter((item) => {
      return (
        String(item.qnum || "").toLowerCase().includes(q) ||
        String(item.question || "").toLowerCase().includes(q) ||
        String(item.option1 || "").toLowerCase().includes(q) ||
        String(item.option2 || "").toLowerCase().includes(q) ||
        String(item.option3 || "").toLowerCase().includes(q) ||
        String(item.option4 || "").toLowerCase().includes(q)
      );
    });
  }, [questions, searchQuery]);

  const paginatedQuestions = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, page]);

  const newQuestionTemplate = useMemo(
    () => ({
      qnum: "",
      question: "",
      option1: "",
      option2: "",
      option3: "",
      option4: "",
      answer: "",
      qimage: null,
      classid: classId,
      subjectid: subjectId,
      subsubjectid: subsubjectId,
      chapterid: chapterId,
      actve: "Y",
    }),
    [classId, subjectId, subsubjectId, chapterId]
  );

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteQuestion(deleteTarget.qnum);
      if (res.ok) {
        toast.success(res.message);
        await loadQuestions();
      } else {
        toast.error(res.message);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderDependentFilters = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <Select
        label="1. Select Class"
        required={mode === "create"}
        value={classId}
        onChange={(e) => setClassId(e.target.value)}
        placeholder="Select Class"
        options={CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName }))}
      />

      <SearchableSelect
        label="2. Select Subject"
        required={mode === "create"}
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
        label="3. Select Sub-Subject"
        required={mode === "create"}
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
        label="4. Select Chapter"
        required={mode === "create"}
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
  );

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 w-fit">
          <button
            type="button"
            onClick={() => switchMode("browse")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "browse"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Browse &amp; Manage
          </button>
          <button
            type="button"
            onClick={() => switchMode("create")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "create"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Plus className="w-4 h-4" />
            Create Question
          </button>
        </div>

        {mode === "browse" && (
          <Button onClick={() => switchMode("create")}>
            <Plus className="w-4 h-4" />
            Add Question
          </Button>
        )}
      </div>

      {/* Filter / Curriculum Card */}
      <Card>
        <CardHeader
          title={mode === "create" ? "Create New Question" : "Question Bank"}
          description={
            mode === "create"
              ? "Select Class, Subject, Sub-Subject, and Chapter, then compose your MCQ below."
              : "Filter by class, subject, sub-subject, and chapter to view, edit, or delete questions."
          }
        />

        <CardBody className="border-b border-slate-100 bg-slate-50/50 space-y-3">
          {renderDependentFilters()}

          {mode === "browse" && chapterId && (
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by question text, option, or ID..."
                  className="pl-9"
                />
              </div>
              <span className="text-xs font-medium text-slate-500">
                {filteredQuestions.length}{" "}
                {filteredQuestions.length === 1 ? "question" : "questions"} found
              </span>
            </div>
          )}
        </CardBody>

        {/* BROWSE MODE CONTENT */}
        {mode === "browse" && (
          <>
            {!chapterId ? (
              <EmptyState
                icon={HelpCircle}
                title="Select a Chapter to View Questions"
                description="Use the dependent dropdowns above (Class → Subject → Sub-Subject → Chapter) to load questions."
              />
            ) : loadingQuestions ? (
              <TableSkeleton rows={4} cols={3} />
            ) : filteredQuestions.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title="No questions found"
                description={
                  searchQuery
                    ? "No questions match your search query."
                    : "This chapter doesn't have any active questions yet."
                }
                action={
                  <Button size="sm" onClick={() => switchMode("create")}>
                    <Plus className="w-4 h-4" />
                    Add Question to Chapter
                  </Button>
                }
              />
            ) : (
              <>
                <div className="divide-y divide-slate-100">
                  {paginatedQuestions.map((q, idx) => {
                    const imgSrc = resolveQuestionImageSrc(q.qimage);
                    const opts = [
                      { id: "A", text: q.option1 },
                      { id: "B", text: q.option2 },
                      { id: "C", text: q.option3 },
                      { id: "D", text: q.option4 },
                    ];

                    return (
                      <div key={q.qnum} className="p-5 hover:bg-slate-50/50 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-2 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-slate-400">
                                #{(page - 1) * PAGE_SIZE + idx + 1}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-medium">
                                {q.qnum}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                                Answer: {q.answer}
                              </span>
                              {imgSrc && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                                  <ImageIcon className="w-3 h-3" />
                                  Has Image
                                </span>
                              )}
                            </div>

                            <p className="text-sm sm:text-base font-medium text-slate-900 font-odia whitespace-pre-wrap">
                              {q.question}
                            </p>

                            {imgSrc && (
                              <img
                                src={imgSrc}
                                alt={`Question ${q.qnum}`}
                                className="max-h-40 rounded-lg border border-slate-200 bg-white object-contain"
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setEditingQuestion({
                                  ...q,
                                  classid: classId,
                                  subjectid: subjectId,
                                  subsubjectid: subsubjectId,
                                  chapterid: chapterId,
                                })
                              }
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              onClick={() => setDeleteTarget(q)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        {/* Options Grid */}
                        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {opts.map((opt) => {
                            const isCorrect = q.answer === opt.id;
                            return (
                              <div
                                key={opt.id}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-sm ${
                                  isCorrect
                                    ? "border-emerald-300 bg-emerald-50/70 text-emerald-950 font-medium"
                                    : "border-slate-200 bg-white text-slate-700"
                                }`}
                              >
                                <span
                                  className={`w-6 h-6 rounded text-xs font-bold flex items-center justify-center shrink-0 ${
                                    isCorrect
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {opt.id}
                                </span>
                                <span className="font-odia break-words flex-1">{opt.text}</span>
                                {isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  currentPage={page}
                  totalItems={filteredQuestions.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </>
            )}
          </>
        )}

        {/* CREATE MODE CONTENT */}
        {mode === "create" && (
          <CardBody>
            {!chapterId ? (
              <EmptyState
                icon={HelpCircle}
                title="Complete Curriculum Selection"
                description="Select Class, Subject, Sub-Subject, and Chapter above to enable the question form."
              />
            ) : (
              <QuestionForm
                data={newQuestionTemplate}
                resetAfterCreate={true}
                onSave={() => {
                  loadQuestions();
                }}
              />
            )}
          </CardBody>
        )}
      </Card>

      {/* Expandable Question Creation Logic Reference Panel */}
      {mode === "create" && <QuestionCreationLogicPanel />}

      {/* Edit Question Modal */}
      <Modal
        open={!!editingQuestion}
        onClose={() => setEditingQuestion(null)}
        title={`Edit Question ${editingQuestion?.qnum || ""}`}
        description="Update question text, options, image, or correct answer."
        maxWidth="max-w-2xl"
      >
        {editingQuestion && (
          <QuestionForm
            data={editingQuestion}
            onSave={() => {
              setEditingQuestion(null);
              loadQuestions();
            }}
          />
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Question"
        message={`Are you sure you want to delete question "${deleteTarget?.qnum}"?`}
      />
    </div>
  );
}
