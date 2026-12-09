/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useMemo, useState } from 'react';
import { catalogApi, catalogLabel, type Chapter, type Subject, type Topic } from './api/catalogApi';

let subjectCache: { at: number; value: Promise<Subject[]> } | null = null;
const SUBJECT_TTL = 5 * 60 * 1000;

/** Subjects visible to the current user (cached for a few minutes). */
export function loadSubjects(force = false) {
  if (force || !subjectCache || Date.now() - subjectCache.at > SUBJECT_TTL) {
    const value = catalogApi.subjects().catch(error => { subjectCache = null; throw error; });
    subjectCache = { at: Date.now(), value };
  }
  return subjectCache.value;
}
export function invalidateSubjects() { subjectCache = null; }

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  useEffect(() => { let active = true; loadSubjects().then(value => { if (active) setSubjects(value); }).catch(() => undefined); return () => { active = false; }; }, []);
  const nameOf = useMemo(() => {
    const map = new Map(subjects.map(subject => [subject.id, catalogLabel(subject)]));
    return (id?: string | null) => (id ? map.get(id) || 'Môn học không xác định' : '');
  }, [subjects]);
  return { subjects, subjectName: nameOf };
}

/** Chapters and their topics for one subject. */
export function useChapterTree(subjectId?: string | null) {
  const [state, setState] = useState<{ key: string; chapters: Chapter[]; topics: Record<string, Topic[]>; loading: boolean }>({ key: '', chapters: [], topics: {}, loading: false });
  useEffect(() => {
    if (!subjectId) return;
    let active = true;
    setState({ key: subjectId, chapters: [], topics: {}, loading: true });
    (async () => {
      try {
        const chapters = [...await catalogApi.chapters(subjectId)].sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0));
        const entries = await Promise.all(chapters.map(async chapter => [chapter.id, await catalogApi.topics(chapter.id).catch(() => [] as Topic[])] as const));
        if (active) setState({ key: subjectId, chapters, topics: Object.fromEntries(entries), loading: false });
      } catch { if (active) setState(current => ({ ...current, loading: false })); }
    })();
    return () => { active = false; };
  }, [subjectId]);
  const current: { chapters: Chapter[]; topics: Record<string, Topic[]>; loading: boolean } = state.key === subjectId ? state : { chapters: [], topics: {}, loading: Boolean(subjectId) };
  const names = useMemo(() => {
    const map = new Map<string, string>();
    current.chapters.forEach(chapter => map.set(chapter.id, catalogLabel(chapter)));
    Object.values(current.topics).flat().forEach(topic => map.set(topic.id, catalogLabel(topic)));
    return map;
  }, [current.chapters, current.topics]);
  return { ...current, nameOf: (id?: string | null) => (id ? names.get(id) || 'Không xác định' : '') };
}
