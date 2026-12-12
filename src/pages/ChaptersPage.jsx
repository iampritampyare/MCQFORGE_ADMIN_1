import { useCallback, useEffect, useMemo, useState } from "react";
import { FolderTree, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useSubjects } from "../hooks/useSubjects";
import { useSubsubjects } from "../hooks/useSubsubjects";
import { useChapters } from "../hooks/useChapters";
import { useToast } from "../hooks/useToast";
import { CLASS_OPTIONS, getClassLabel } from "../utils/classes";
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

const PAGE_SIZE = 10;

export function ChaptersPage() {
  const { fetchSubjects } = useSubjects();
  const { fetchSubsubjects } = useSubsubjects();
  const { fetchChapters, addChapter, updateChapter, deleteChapter } = useChapters();
  const toast = useToast();

  // Filter state
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subsubjectId, setSubsubjectId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [subjects, setSubjects] = useState([]);
  const [subsubjects, setSubsubjects] = useState([]);
  const [chapters, setChapters] = useState([]);

  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingSubsubjects, setLoadingSubsubjects] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [page, setPage] = useState(1);

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [formSubjects, setFormSubjects] = useState([]);
  const [formSubsubjects, setFormSubsubjects] = useState([]);
  const [formState, setFormState] = useState({
    class_id: "",
    subject_id: "",
    sub_subject_id: "",
    chapter_name: "",
    description: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Dependent dropdown: Class -> Subjects
  useEffect(() => {
    setSubjectId("");
    setSubsubjectId("");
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

  // Dependent dropdown: Subject -> Subsubjects
  useEffect(() => {
    setSubsubjectId("");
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

  // Load chapters when sub-subject is selected
  const loadChapters = useCallback(async () => {
    if (!subsubjectId) {
      setChapters([]);
      return;
    }
    setLoadingChapters(true);
    try {
      const list = await fetchChapters(subsubjectId);
      setChapters(list);
    } finally {
      setLoadingChapters(false);
    }
  }, [subsubjectId, fetchChapters]);

  useEffect(() => {
    setPage(1);
    loadChapters();
  }, [loadChapters]);

  // Modal dependent dropdowns (Add mode)
  useEffect(() => {
    if (!formOpen || editingChapter || !formState.class_id) {
      if (!editingChapter) setFormSubjects([]);
      return;
    }
    let cancelled = false;
    fetchSubjects(formState.class_id).then((list) => {
      if (!cancelled) setFormSubjects(list);
    });
    return () => {
      cancelled = true;
    };
  }, [formOpen, editingChapter, formState.class_id, fetchSubjects]);

  useEffect(() => {
    if (!formOpen || editingChapter || !formState.class_id || !formState.subject_id) {
      if (!editingChapter) setFormSubsubjects([]);
      return;
    }
    let cancelled = false;
    fetchSubsubjects(formState.class_id, formState.subject_id).then((list) => {
      if (!cancelled) setFormSubsubjects(list);
    });
    return () => {
      cancelled = true;
    };
  }, [formOpen, editingChapter, formState.class_id, formState.subject_id, fetchSubsubjects]);

  const selectedSubjectName = useMemo(
    () => subjects.find((s) => s.subject_id === subjectId)?.subject_name || "",
    [subjects, subjectId]
  );

  const selectedSubsubjectName = useMemo(
    () => subsubjects.find((ss) => ss.subsubjectid === subsubjectId)?.subsubjectname || "",
    [subsubjects, subsubjectId]
  );

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter(
      (ch) =>
        ch.chaptername?.toLowerCase().includes(q) ||
        String(ch.chapterid || "").toLowerCase().includes(q)
    );
  }, [chapters, searchQuery]);

  const paginatedChapters = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredChapters.slice(start, start + PAGE_SIZE);
  }, [filteredChapters, page]);

  const openAddModal = () => {
    setEditingChapter(null);
    setFormState({
      class_id: classId || "",
      subject_id: subjectId || "",
      sub_subject_id: subsubjectId || "",
      chapter_name: "",
      description: "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (chapter) => {
    setEditingChapter({
      ...chapter,
      class_id: classId,
      subject_id: subjectId,
      subsubject_id: subsubjectId,
      subject_name: selectedSubjectName,
      subsubject_name: selectedSubsubjectName,
    });
    setFormState({
      class_id: classId,
      subject_id: subjectId,
      sub_subject_id: subsubjectId,
      chapter_name: chapter.chaptername || "",
      description: chapter.description || "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formState.class_id) errors.class_id = "Please select a class.";
    if (!formState.subject_id) errors.subject_id = "Please select a subject.";
    if (!formState.sub_subject_id) errors.sub_subject_id = "Please select a sub-subject.";
    if (!formState.chapter_name.trim()) errors.chapter_name = "Chapter name is required.";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        class_id: formState.class_id,
        subject_id: formState.subject_id,
        sub_subject_id: formState.sub_subject_id,
        chapter_name: formState.chapter_name.trim(),
        description: formState.description.trim(),
      };

      const res = editingChapter
        ? await updateChapter(editingChapter.chapterid, payload)
        : await addChapter(payload);

      if (res.ok) {
        toast.success(res.message);
        setFormOpen(false);
        if (formState.sub_subject_id === subsubjectId) {
          await loadChapters();
        }
      } else {
        toast.error(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteChapter(deleteTarget.chapterid);
      if (res.ok) {
        toast.success(res.message);
        await loadChapters();
      } else {
        toast.error(res.message || "Could not delete chapter.");
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Chapters"
          description="Filter by class, subject, and sub-subject to manage chapters."
          action={
            <Button onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              Add Chapter
            </Button>
          }
        />

        <CardBody className="border-b border-slate-100 bg-slate-50/50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Class"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Select Class"
              options={CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName }))}
            />

            <SearchableSelect
              label="Subject"
              value={subjectId}
              onChange={(val) => setSubjectId(val)}
              disabled={!classId}
              loading={loadingSubjects}
              placeholder={classId ? "Select Subject" : "Select class first"}
              options={subjects.map((s) => ({
                value: s.subject_id,
                label: s.subject_name,
              }))}
            />

            <SearchableSelect
              label="Sub-Subject"
              value={subsubjectId}
              onChange={(val) => setSubsubjectId(val)}
              disabled={!subjectId}
              loading={loadingSubsubjects}
              placeholder={subjectId ? "Select Sub-Subject" : "Select subject first"}
              options={subsubjects.map((ss) => ({
                value: ss.subsubjectid,
                label: ss.subsubjectname,
              }))}
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Search Chapters
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search chapters..."
                  className="pl-9"
                  disabled={!subsubjectId}
                />
              </div>
            </div>
          </div>
        </CardBody>

        {!subsubjectId ? (
          <EmptyState
            icon={FolderTree}
            title="Select Class, Subject, and Sub-Subject"
            description="Choose the full hierarchy above to view chapters, or click Add Chapter to create one."
          />
        ) : loadingChapters ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredChapters.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No chapters found"
            description={
              searchQuery
                ? "No chapters match your search."
                : "No chapters exist for this sub-subject yet."
            }
            action={
              <Button size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                Add Chapter
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5 w-16">#</th>
                    <th className="py-3 px-5">Chapter ID</th>
                    <th className="py-3 px-5">Chapter Name</th>
                    <th className="py-3 px-5">Hierarchy</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedChapters.map((chapter, idx) => (
                    <tr key={chapter.chapterid} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 text-slate-500 tabular-nums">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                        {chapter.chapterid}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-900 font-odia">
                        {chapter.chaptername}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                          {getClassLabel(classId)} · {selectedSubjectName} · {selectedSubsubjectName}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(chapter)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeleteTarget(chapter)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalItems={filteredChapters.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingChapter ? "Edit Chapter" : "Add Chapter"}
        description={
          editingChapter
            ? "Update chapter name below."
            : "Select class, subject, and sub-subject, then enter chapter name."
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {editingChapter ? (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p>
                <span className="font-semibold text-slate-800">Class:</span>{" "}
                {getClassLabel(formState.class_id)}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Subject:</span>{" "}
                {editingChapter.subject_name}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Sub-Subject:</span>{" "}
                {editingChapter.subsubject_name}
              </p>
            </div>
          ) : (
            <>
              <Select
                label="Class"
                required
                value={formState.class_id}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    class_id: e.target.value,
                    subject_id: "",
                    sub_subject_id: "",
                  }))
                }
                options={CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName }))}
                error={formErrors.class_id}
              />

              <SearchableSelect
                label="Subject"
                required
                disabled={!formState.class_id}
                value={formState.subject_id}
                onChange={(val) =>
                  setFormState((prev) => ({
                    ...prev,
                    subject_id: val,
                    sub_subject_id: "",
                  }))
                }
                placeholder={formState.class_id ? "Select Subject" : "Select class first"}
                options={formSubjects.map((s) => ({
                  value: s.subject_id,
                  label: s.subject_name,
                }))}
                error={formErrors.subject_id}
              />

              <SearchableSelect
                label="Sub-Subject"
                required
                disabled={!formState.subject_id}
                value={formState.sub_subject_id}
                onChange={(val) =>
                  setFormState((prev) => ({
                    ...prev,
                    sub_subject_id: val,
                  }))
                }
                placeholder={formState.subject_id ? "Select Sub-Subject" : "Select subject first"}
                options={formSubsubjects.map((ss) => ({
                  value: ss.subsubjectid,
                  label: ss.subsubjectname,
                }))}
                error={formErrors.sub_subject_id}
              />
            </>
          )}

          <Input
            label="Chapter Name"
            required
            value={formState.chapter_name}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, chapter_name: e.target.value }))
            }
            placeholder="e.g. Light - Reflection and Refraction"
            error={formErrors.chapter_name}
          />

          <Input
            label="Description (Optional)"
            value={formState.description}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, description: e.target.value }))
            }
            placeholder="Short description"
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingChapter ? "Update Chapter" : "Add Chapter"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Chapter"
        message={`Are you sure you want to delete "${deleteTarget?.chaptername}"?`}
      />
    </div>
  );
}
