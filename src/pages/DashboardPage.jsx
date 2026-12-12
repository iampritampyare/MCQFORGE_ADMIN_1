import { Link } from "react-router-dom";
import {
  BookOpen,
  Layers,
  FolderTree,
  HelpCircle,
  RefreshCw,
  Plus,
  FileSpreadsheet,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { useDashboardStats } from "../hooks/useDashboardStats";
import { Card, CardBody, CardHeader } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Skeleton, TableSkeleton } from "../components/common/Skeleton";
import { EmptyState } from "../components/common/EmptyState";

export function DashboardPage() {
  const { stats, loading, error, refresh } = useDashboardStats();

  const kpiCards = [
    {
      label: "Total Subjects",
      value: stats.totalSubjects,
      icon: BookOpen,
      tone: "bg-indigo-50 text-indigo-600",
      to: "/dashboard/subjects",
    },
    {
      label: "Total Sub-Subjects",
      value: stats.totalSubsubjects,
      icon: Layers,
      tone: "bg-sky-50 text-sky-600",
      to: "/dashboard/sub-subjects",
    },
    {
      label: "Total Chapters",
      value: stats.totalChapters,
      icon: FolderTree,
      tone: "bg-amber-50 text-amber-600",
      to: "/dashboard/chapters",
    },
    {
      label: "Total Questions",
      value: stats.totalQuestions,
      icon: HelpCircle,
      tone: "bg-emerald-50 text-emerald-600",
      to: "/dashboard/questions",
    },
  ];

  const maxClassQuestions = Math.max(
    1,
    ...stats.byClass.map((item) => item.questionsCount || 0)
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Curriculum Overview</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Live metrics aggregated across Classes 8th, 9th, and 10th.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={refresh} loading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
          <Link to="/dashboard/csv-import">
            <Button variant="secondary" size="sm">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV Import
            </Button>
          </Link>
          <Link to="/dashboard/questions?mode=create">
            <Button size="sm">
              <Plus className="w-3.5 h-3.5" />
              Add Question
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to} className="group block">
              <Card className="p-5 transition-colors hover:border-indigo-300">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {card.label}
                    </p>
                    {loading ? (
                      <Skeleton className="h-8 w-16 mt-2" />
                    ) : (
                      <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                        {card.value}
                      </p>
                    )}
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-indigo-600">
                  <span>Manage</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Questions Grouped by Class + Recently Added Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Questions by Class */}
        <Card className="lg:col-span-1">
          <CardHeader
            title="Questions by Class"
            description="Distribution across 10th, 9th & 8th"
          />
          <CardBody className="space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-2.5 w-full" />
                  </div>
                ))}
              </div>
            ) : (
              stats.byClass.map((cls) => {
                const widthPct =
                  stats.totalQuestions > 0
                    ? Math.max(4, Math.round((cls.questionsCount / maxClassQuestions) * 100))
                    : 0;
                return (
                  <div
                    key={cls.classId}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60"
                  >
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="font-semibold text-slate-900">{cls.fullName}</span>
                      <span className="font-semibold text-indigo-600 tabular-nums">
                        {cls.questionsCount} {cls.questionsCount === 1 ? "question" : "questions"}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                      <span>{cls.subjectsCount} subjects</span>
                      <span>·</span>
                      <span>{cls.subsubjectsCount} sub-subjects</span>
                      <span>·</span>
                      <span>{cls.chaptersCount} chapters</span>
                    </div>
                  </div>
                );
              })
            )}
          </CardBody>
        </Card>

        {/* Recently Added Questions */}
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader
            title="Recently Added Questions"
            description="Latest active questions sorted by question ID"
            action={
              <Link to="/dashboard/questions">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            }
          />
          {loading ? (
            <TableSkeleton rows={5} cols={4} />
          ) : stats.recentQuestions.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No questions found"
              description="Create a question manually or import questions via CSV to see them here."
              action={
                <Link to="/dashboard/questions?mode=create">
                  <Button size="sm">
                    <Plus className="w-4 h-4" />
                    Add First Question
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Question</th>
                    <th className="py-3 px-4">Curriculum</th>
                    <th className="py-3 px-4 text-center">Answer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {stats.recentQuestions.map((q) => (
                    <tr key={q.qnum} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-600 whitespace-nowrap">
                        {q.qnum}
                      </td>
                      <td className="py-3 px-4 text-slate-800 max-w-xs sm:max-w-md">
                        <p className="line-clamp-2 font-odia text-sm leading-snug">{q.question}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                          {q.classLabel} · {q.subject_name}
                        </span>
                        <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[180px]">
                          {q.chapter_name}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs border border-emerald-200">
                          {q.answer}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
