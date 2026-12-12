import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { subjectAPI } from "../services/subjectService";
import { subsubjectAPI } from "../services/subsubjectService";
import { chapterAPI } from "../services/chapterService";
import { questionAPI } from "../services/questionService";
import { CLASS_OPTIONS } from "../utils/classes";

export function useDashboardStats() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    totalSubjects: 0,
    totalSubsubjects: 0,
    totalChapters: 0,
    totalQuestions: 0,
    byClass: [],
    recentQuestions: [],
  });

  const loadStats = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");

    try {
      // 1. Fetch subjects per class
      const subjectsPerClass = await Promise.all(
        CLASS_OPTIONS.map(async (cls) => {
          const subjects = await subjectAPI.viewSubjects(token, cls.id);
          return { cls, subjects: Array.isArray(subjects) ? subjects : [] };
        })
      );

      const allSubjects = subjectsPerClass.flatMap(({ cls, subjects }) =>
        subjects.map((s) => ({ ...s, class_id: s.class_id || cls.id, classLabel: cls.label }))
      );

      // 2. Fetch subsubjects per subject
      const subsubjectResults = await Promise.all(
        allSubjects.map(async (subj) => {
          const list = await subsubjectAPI.viewSubsubject(token, subj.class_id, subj.subject_id);
          return (Array.isArray(list) ? list : []).map((ss) => ({
            ...ss,
            subject_id: subj.subject_id,
            subject_name: subj.subject_name,
            class_id: subj.class_id,
            classLabel: subj.classLabel,
          }));
        })
      );
      const allSubsubjects = subsubjectResults.flat();

      // 3. Fetch chapters per subsubject
      const chapterResults = await Promise.all(
        allSubsubjects.map(async (ss) => {
          const list = await chapterAPI.viewChapters(token, ss.subsubjectid);
          return (Array.isArray(list) ? list : []).map((ch) => ({
            ...ch,
            subsubject_id: ss.subsubjectid,
            subsubject_name: ss.subsubjectname,
            subject_id: ss.subject_id,
            subject_name: ss.subject_name,
            class_id: ss.class_id,
            classLabel: ss.classLabel,
          }));
        })
      );
      const allChapters = chapterResults.flat();

      // 4. Fetch questions per chapter
      const questionResults = await Promise.all(
        allChapters.map(async (ch) => {
          const list = await questionAPI.viewQuestionsByChapter(token, ch.chapterid);
          return (Array.isArray(list) ? list : []).map((q) => ({
            ...q,
            class_id: ch.class_id,
            classLabel: ch.classLabel,
            subject_name: ch.subject_name,
            subsubject_name: ch.subsubject_name,
            chapter_name: ch.chaptername,
          }));
        })
      );
      const allQuestions = questionResults.flat();

      // Group by class
      const byClass = CLASS_OPTIONS.map((cls) => {
        const classSubjects = allSubjects.filter((s) => s.class_id === cls.id);
        const classSubsubjects = allSubsubjects.filter((ss) => ss.class_id === cls.id);
        const classChapters = allChapters.filter((ch) => ch.class_id === cls.id);
        const classQuestions = allQuestions.filter((q) => q.class_id === cls.id);
        return {
          classId: cls.id,
          label: cls.label,
          fullName: cls.fullName,
          subjectsCount: classSubjects.length,
          subsubjectsCount: classSubsubjects.length,
          chaptersCount: classChapters.length,
          questionsCount: classQuestions.length,
        };
      });

      // Sort questions by qnum descending (sequential IDs A000000..Z999999 -> newest first)
      const recentQuestions = [...allQuestions]
        .sort((a, b) => String(b.qnum || "").localeCompare(String(a.qnum || "")))
        .slice(0, 8);

      setStats({
        totalSubjects: allSubjects.length,
        totalSubsubjects: allSubsubjects.length,
        totalChapters: allChapters.length,
        totalQuestions: allQuestions.length,
        byClass,
        recentQuestions,
      });
    } catch (err) {
      console.error("Failed to load dashboard stats:", err);
      setError("Could not load dashboard metrics from the backend.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return { stats, loading, error, refresh: loadStats };
}
