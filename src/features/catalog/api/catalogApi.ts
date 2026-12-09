import { api } from '@/src/services/api';
import type { Difficulty } from '@/src/features/questions/api/questionApi';

export type Subject = { id: string; facultyId?: string; managingFacultyId?: string; participatingFacultyIds?: string[]; code: string; name: string; createdAt?: string; updatedAt?: string };
export type Chapter = { id: string; subjectId: string; code: string; name: string; ordinal: number };
export type Topic = { id: string; chapterId: string; code: string; name: string };
export type KnowledgeItem = { id: string; topicId: string; code: string; name: string; ordinal: number; targetEasy: number; targetMedium: number; targetHard: number };

export type CoverageSummary = { coveragePercentage: number; approvedQuestionCount: number; coveredKnowledgeItems: number; totalKnowledgeItems: number; difficultyTarget?: { percentage: number | null; approvedQuestionCount: number; targetQuestionCount: number; configuredKnowledgeItems: number; satisfiedKnowledgeItems: number } | null };
export type ItemCoverage = { knowledgeItemId: string; knowledgeItemCode: string; knowledgeItemName: string; approvedQuestionCount: number; coverageStatus: 'COVERED' | 'MISSING'; easyCount: number; mediumCount: number; hardCount: number; targetEasy: number; targetMedium: number; targetHard: number; difficultyTargetStatus: 'SATISFIED' | 'MISSING' | 'NOT_CONFIGURED'; missingDifficultyTargets: string[] };
export type TopicCoverage = { topicId: string; topicCode: string; topicName: string; coverage: CoverageSummary; knowledgeItems: ItemCoverage[] };
export type ChapterCoverage = { chapterId: string; chapterCode: string; chapterName: string; coverage: CoverageSummary; topics: TopicCoverage[] };
export type MissingKnowledge = { knowledgeItemId: string; knowledgeItemName: string; chapterId: string; chapterName: string; topicId: string; topicName: string; approvedQuestionCount: number; missingDifficultyTargets: string[] };
export type SubjectCoverage = { subjectId: string; subjectCode: string; subjectName: string; overall: CoverageSummary; chapters: ChapterCoverage[]; missingKnowledge: MissingKnowledge[]; legacyQuestionsWithoutKnowledgeItem: number; formula?: string };

export type SubjectInput = { code: string; name: string; managingFacultyId?: string | null; participatingFacultyIds?: string[] };
export type ChapterInput = { subjectId: string; code: string; name: string; ordinal: number };
export type TopicInput = { chapterId: string; code: string; name: string };
export type KnowledgeItemInput = { topicId: string; code: string; name: string; ordinal: number; targetEasy: number; targetMedium: number; targetHard: number };

const enc = encodeURIComponent;
export const catalogApi = {
  subjects: () => api.get<Subject[]>('/api/v1/subjects'),
  createSubject: (input: SubjectInput) => api.post<Subject>('/api/v1/subjects', input),
  updateSubject: (id: string, input: SubjectInput) => api.put<Subject>(`/api/v1/subjects/${id}`, input),
  deleteSubject: (id: string) => api.delete<void>(`/api/v1/subjects/${id}`),
  chapters: (subjectId: string) => api.get<Chapter[]>(`/api/v1/chapters?subjectId=${enc(subjectId)}`),
  createChapter: (input: ChapterInput) => api.post<Chapter>('/api/v1/chapters', input),
  updateChapter: (id: string, input: ChapterInput) => api.put<Chapter>(`/api/v1/chapters/${id}`, input),
  deleteChapter: (id: string) => api.delete<void>(`/api/v1/chapters/${id}`),
  topics: (chapterId: string) => api.get<Topic[]>(`/api/v1/topics?chapterId=${enc(chapterId)}`),
  createTopic: (input: TopicInput) => api.post<Topic>('/api/v1/topics', input),
  updateTopic: (id: string, input: TopicInput) => api.put<Topic>(`/api/v1/topics/${id}`, input),
  deleteTopic: (id: string) => api.delete<void>(`/api/v1/topics/${id}`),
  knowledgeItems: (topicId: string) => api.get<KnowledgeItem[]>(`/api/v1/knowledge-items?topicId=${enc(topicId)}`),
  createKnowledgeItem: (input: KnowledgeItemInput) => api.post<KnowledgeItem>('/api/v1/knowledge-items', input),
  updateKnowledgeItem: (id: string, input: KnowledgeItemInput) => api.put<KnowledgeItem>(`/api/v1/knowledge-items/${id}`, input),
  deleteKnowledgeItem: (id: string) => api.delete<void>(`/api/v1/knowledge-items/${id}`),
  coverage: (subjectId: string) => api.get<SubjectCoverage>(`/api/v1/coverage/subjects/${subjectId}`),
};

export const difficulties: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

/** Display name for catalog items: "CODE · Name" when a code exists. */
export function catalogLabel(item?: { code?: string; name: string } | null) {
  if (!item) return '';
  return item.code && !item.name.startsWith(item.code) ? `${item.code} · ${item.name}` : item.name;
}
