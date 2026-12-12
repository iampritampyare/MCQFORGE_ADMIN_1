import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { chapterAPI } from "../services/chapterService";

export const useChapters = () => {
  const { token } = useAuth();

  const addChapter = useCallback(
    async (chapterData) => {
      try {
        return await chapterAPI.addChapter(token, chapterData);
      } catch {
        return { ok: false, message: "Network error adding chapter." };
      }
    },
    [token]
  );

  const fetchChapters = useCallback(
    async (subsubject_id) => {
      try {
        return await chapterAPI.viewChapters(token, subsubject_id);
      } catch {
        return [];
      }
    },
    [token]
  );

  const updateChapter = useCallback(
    async (chapter_id, updatedData) => {
      try {
        return await chapterAPI.updateChapter(token, chapter_id, updatedData);
      } catch {
        return { ok: false, message: "Network error updating chapter." };
      }
    },
    [token]
  );

  const deleteChapter = useCallback(
    async (chapter_id) => {
      try {
        return await chapterAPI.deleteChapter(token, chapter_id);
      } catch {
        return { ok: false, message: "Network error deleting chapter." };
      }
    },
    [token]
  );

  return { addChapter, fetchChapters, updateChapter, deleteChapter };
};
