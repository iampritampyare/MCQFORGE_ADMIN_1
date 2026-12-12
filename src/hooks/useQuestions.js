import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { questionAPI } from "../services/questionService";

export const useQuestions = () => {
  const { token } = useAuth();

  const fetchQuestionsByChapter = useCallback(
    async (chapterId) => {
      try {
        return await questionAPI.viewQuestionsByChapter(token, chapterId);
      } catch {
        return [];
      }
    },
    [token]
  );

  const saveQuestion = useCallback(
    async (formData, selectedFile = null) => {
      try {
        return await questionAPI.saveQuestion(token, formData, selectedFile);
      } catch {
        return { ok: false, message: "Network error saving question." };
      }
    },
    [token]
  );

  const deleteQuestion = useCallback(
    async (qnum) => {
      try {
        return await questionAPI.deleteQuestion(token, qnum);
      } catch {
        return { ok: false, message: "Network error deleting question." };
      }
    },
    [token]
  );

  const submitCsvQuestions = useCallback(
    async (payload) => {
      try {
        return await questionAPI.submitCsvQuestions(token, payload);
      } catch {
        return { ok: false, message: "Network error submitting questions." };
      }
    },
    [token]
  );

  return { fetchQuestionsByChapter, saveQuestion, deleteQuestion, submitCsvQuestions };
};
