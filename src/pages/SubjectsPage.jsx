import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useSubjects } from "../hooks/useSubjects";
import { useToast } from "../hooks/useToast";
import { CLASS_OPTIONS, getClassLabel } from "../utils/classes";
import { Card, CardBody, CardHeader } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { Select } from "../components/common/Select";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { EmptyState } from "../components/common/EmptyState";
import { TableSkeleton } from "../components/common/Skeleton";
import { Pagination } from "../components/common/Pagination";

const PAGE_SIZE = 10;

export function SubjectsPage() {
  const { fetchSubjects, addSubject, updateSubject, deleteSubject } = useSubjects();
  const toast = useToast();

  const [classFilter, setClassFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formState, setFormState] = useState({ class_id: "", subject_name: "", description: "" });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    try {
      if (classFilter === "ALL") {
        const results = await Promise.all(
          CLASS_OPTIONS.map(async (cls) => {
            const list = await fetchSubjects(cls.id);
            return list.map((item) => ({ ...item, class_id: item.class_id || cls.id }));
          })
        );
        setSubjects(results.flat());
      } else {
        const list = await fetchSubjects(classFilter);
        setSubjects(list.map((item) => ({ ...item, class_id: item.class_id || classFilter })));
      }
    } finally {
      setLoading(false);
    }
  }, [classFilter, fetchSubjects]);

  useEffect(() => {
    setPage(1);
    loadSubjects();
  }, [loadSubjects]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.subject_name?.toLowerCase().includes(q) ||
        String(s.subject_id || "").toLowerCase().includes(q)
    );
  }, [subjects, searchQuery]);

  const paginatedSubjects = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredSubjects.slice(start, start + PAGE_SIZE);
  }, [filteredSubjects, page]);

  const openAddModal = () => {
    setEditingSubject(null);
    setFormState({
      class_id: classFilter !== "ALL" ? classFilter : "",
      subject_name: "",
      description: "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (subject) => {
    setEditingSubject(subject);
    setFormState({
      class_id: subject.class_id || "",
      subject_name: subject.subject_name || "",
      description: subject.description || "",
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formState.class_id) errors.class_id = "Please select a class.";
    if (!formState.subject_name.trim()) errors.subject_name = "Subject name is required.";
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
        subject_name: formState.subject_name.trim(),
        description: formState.description.trim(),
      };

      const res = editingSubject
        ? await updateSubject(editingSubject.subject_id, payload)
        : await addSubject(payload);

      if (res.ok) {
        toast.success(res.message);
        setFormOpen(false);
        await loadSubjects();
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
      const res = await deleteSubject(deleteTarget.subject_id);
      if (res.ok) {
        toast.success(res.message);
        setDeleteTarget(null);
        await loadSubjects();
      } else {
        toast.error(res.message || "Could not delete subject.");
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Subjects"
          description="Manage curriculum subjects across classes 8th, 9th, and 10th."
          action={
            <Button onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              Add Subject
            </Button>
          }
        />

        {/* Filters */}
        <CardBody className="border-b border-slate-100 bg-slate-50/50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Select
              label="Filter by Class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              placeholder="All Classes"
              options={[
                { value: "ALL", label: "All Classes (8th, 9th, 10th)" },
                ...CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName })),
              ]}
            />
            <div className="sm:col-span-1 lg:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Search Subjects
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by subject name or ID..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardBody>

        {/* Table */}
        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredSubjects.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No subjects found"
            description={
              searchQuery
                ? "Try clearing your search filter or switching class."
                : "Add your first subject to start organizing sub-subjects and chapters."
            }
            action={
              <Button size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                Add Subject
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
                    <th className="py-3 px-5">Subject ID</th>
                    <th className="py-3 px-5">Subject Name</th>
                    <th className="py-3 px-5">Class</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedSubjects.map((subject, idx) => (
                    <tr
                      key={`${subject.class_id}-${subject.subject_id}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 text-slate-500 tabular-nums">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                        {subject.subject_id}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-900 font-odia">
                        {subject.subject_name}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                          {getClassLabel(subject.class_id)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(subject)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeleteTarget(subject)}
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
              totalItems={filteredSubjects.length}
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
        title={editingSubject ? "Edit Subject" : "Add Subject"}
        description={
          editingSubject
            ? "Update subject details below."
            : "Select a class and enter the subject name."
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Class"
            required
            disabled={!!editingSubject}
            value={formState.class_id}
            onChange={(e) => setFormState((prev) => ({ ...prev, class_id: e.target.value }))}
            options={CLASS_OPTIONS.map((c) => ({ value: c.id, label: c.fullName }))}
            error={formErrors.class_id}
          />

          <Input
            label="Subject Name"
            required
            value={formState.subject_name}
            onChange={(e) => setFormState((prev) => ({ ...prev, subject_name: e.target.value }))}
            placeholder="e.g. Science, Mathematics"
            error={formErrors.subject_name}
          />

          <Input
            label="Description (Optional)"
            value={formState.description}
            onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Short description"
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingSubject ? "Update Subject" : "Add Subject"}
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
        title="Delete Subject"
        message={`Are you sure you want to delete "${deleteTarget?.subject_name}"?`}
      />
    </div>
  );
}
