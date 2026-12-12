import { useCallback, useEffect, useMemo, useState } from "react";
import { Layers, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useSubjects } from "../hooks/useSubjects";
import { useSubsubjects } from "../hooks/useSubsubjects";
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

export function SubSubjectsPage() {
  const { fetchSubjects } = useSubjects();
  const { fetchSubsubjects, addSubsubject, updateSubsubject, deleteSubsubject } = useSubsubjects();
  const toast = useToast();

  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [subsubjects, setSubsubjects] = useState([]);
  const [loadingSubsubjects, setLoadingSubsubjects] = useState(false);
  const [page, setPage] = useState(1);

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formSubjects, setFormSubjects] = useState([]);
  const [formState, setFormState] = useState({
    class_id: "",
    subject_id: "",
    sub_subject_name: "",
    description: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Load subjects when filter class changes
  useEffect(() => {
    setSubjectId("");
    setSubsubjects([]);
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

  const loadSubsubjects = useCallback(async () => {
    if (!classId || !subjectId) {
      setSubsubjects([]);
      return;
    }
    setLoadingSubsubjects(true);
    try {
      const list = await fetchSubsubjects(classId, subjectId);
      setSubsubjects(list);
    } finally {
      setLoadingSubsubjects(false);
    }
  }, [classId, subjectId, fetchSubsubjects]);

  useEffect(() => {
    setPage(1);
    loadSubsubjects();
  }, [loadSubsubjects]);

  // Load subjects inside modal when form class changes (in Add mode)
  useEffect(() => {
    if (!formOpen || editingItem || !formState.class_id) {
      if (!editingItem) setFormSubjects([]);
      return;
    }
    let cancelled = false;
    fetchSubjects(formState.class_id).then((list) => {
      if (!cancelled) setFormSubjects(list);
    });
    return () => {
      cancelled = true;
    };
  }, [formOpen, editingItem, formState.class_id, fetchSubjects]);

  const selectedSubjectName = useMemo(() => {
    return subjects.find((s) => s.subject_id === subjectId)?.subject_name || "";
  }, [subjects, subjectId]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subsubjects;
    return subsubjects.filter(
      (item) =>
        item.subsubjectname?.toLowerCase().includes(q) ||
        String(item.subsubjectid || "").toLowerCase().includes(q)
    );
  }, [subsubjects, searchQuery]);

  const paginatedList = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, page]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormState({
      class_id: classId || "",
      subject_id: subjectId || "",
      sub_subject_name: "",
      description: "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem({
      ...item,
      class_id: classId,
      subject_id: subjectId,
      subject_name: selectedSubjectName,
    });
    setFormState({
      class_id: classId,
      subject_id: subjectId,
      sub_subject_name: item.subsubjectname || "",
      description: item.description || "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formState.class_id) errors.class_id = "Please select a class.";
    if (!formState.subject_id) errors.subject_id = "Please select a subject.";
    if (!formState.sub_subject_name.trim()) {
      errors.sub_subject_name = "Sub-subject name is required.";
    }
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
        sub_subject_name: formState.sub_subject_name.trim(),
        description: formState.description.trim(),
      };

      const res = editingItem
        ? await updateSubsubject(editingItem.subsubjectid, payload)
        : await addSubsubject(payload);

      if (res.ok) {
        toast.success(res.message);
        setFormOpen(false);
        if (formState.class_id === classId && formState.subject_id === subjectId) {
          await loadSubsubjects();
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
      const res = await deleteSubsubject(deleteTarget.subsubjectid);
      if (res.ok) {
        toast.success(res.message);
        await loadSubsubjects();
      } else {
        toast.error(res.message || "Could not delete sub-subject.");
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
          title="Sub-Subjects"
          description="Filter by class and subject to view, add, edit, or remove sub-subjects."
          action={
            <Button onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              Add Sub-Subject
            </Button>
          }
        />

        <CardBody className="border-b border-slate-100 bg-slate-50/50">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              placeholder={classId ? "Select Subject" : "Select a class first"}
              options={subjects.map((s) => ({
                value: s.subject_id,
                label: s.subject_name,
              }))}
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search sub-subjects..."
                  className="pl-9"
                  disabled={!subjectId}
                />
              </div>
            </div>
          </div>
        </CardBody>

        {!classId || !subjectId ? (
          <EmptyState
            icon={Layers}
            title="Select Class and Subject"
            description="Choose a class and subject above to view its sub-subjects, or click Add Sub-Subject to create one."
          />
        ) : loadingSubsubjects ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredList.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No sub-subjects found"
            description={
              searchQuery
                ? "No sub-subjects match your search."
                : "No sub-subjects exist for this subject yet."
            }
            action={
              <Button size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                Add Sub-Subject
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
                    <th className="py-3 px-5">ID</th>
                    <th className="py-3 px-5">Sub-Subject Name</th>
                    <th className="py-3 px-5">Class / Subject</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedList.map((item, idx) => (
                    <tr key={item.subsubjectid} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 text-slate-500 tabular-nums">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                        {item.subsubjectid}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-900 font-odia">
                        {item.subsubjectname}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                          {getClassLabel(classId)} · {selectedSubjectName}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => openEditModal(item)}>
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeleteTarget(item)}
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
              totalItems={filteredList.length}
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
        title={editingItem ? "Edit Sub-Subject" : "Add Sub-Subject"}
        description={
          editingItem
            ? "Update the sub-subject name."
            : "Select class and subject, then enter the sub-subject name."
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {editingItem ? (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p>
                <span className="font-semibold text-slate-800">Class:</span>{" "}
                {getClassLabel(formState.class_id)}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Subject:</span>{" "}
                {editingItem.subject_name || formState.subject_id}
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
                onChange={(val) => setFormState((prev) => ({ ...prev, subject_id: val }))}
                placeholder={formState.class_id ? "Select Subject" : "Select class first"}
                options={formSubjects.map((s) => ({
                  value: s.subject_id,
                  label: s.subject_name,
                }))}
                error={formErrors.subject_id}
              />
            </>
          )}

          <Input
            label="Sub-Subject Name"
            required
            value={formState.sub_subject_name}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, sub_subject_name: e.target.value }))
            }
            placeholder="e.g. Physics, Algebra"
            error={formErrors.sub_subject_name}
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
              {editingItem ? "Update Sub-Subject" : "Add Sub-Subject"}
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
        title="Delete Sub-Subject"
        message={`Are you sure you want to delete "${deleteTarget?.subsubjectname}"?`}
      />
    </div>
  );
}
