import { api } from '@/src/services/api';
import type { Difficulty } from '@/src/features/questions/api/questionApi';

export type ExamMatrixRule = { id: string; chapterId: string; topicId: string | null; knowledgeItemId?: string | null; difficulty: Difficulty; questionCount: number };
export type ExamMatrix = { id: string; name: string; facultyId: string; subjectId: string; totalQuestions: number; rules: ExamMatrixRule[]; createdAt: string; updatedAt: string };
export type MatrixRuleInput = { chapterId: string; topicId: string | null; knowledgeItemId?: string | null; difficulty: Difficulty; questionCount: number };
export type MatrixInput = { name: string; facultyId: string; subjectId: string; totalQuestions: number; rules: MatrixRuleInput[] };
export type ExamQuestionReference = { id: string; questionId: string; position: number; matrixRuleId: string };
export type ExamVersion = { id: string; version: number; versionCode: number; generationSeed?: number; questionCount?: number; maxOverlapRate?: number; questions: ExamQuestionReference[]; createdAt: string };
export type ReuseStatistics = { uniqueQuestionCount: number; totalQuestionSelections: number; reuseCount: number; reuseRate: number; warning: boolean; warningMessage: string | null };
export type GeneratedExam = { id: string; name: string; examCode?: string; durationMinutes?: number; facultyId: string; subjectId: string; matrixId: string; templateId: string | null; versionStartCode?: number; versionEndCode?: number; shuffleQuestions?: boolean; shuffleAnswers?: boolean; allowQuestionReplacement?: boolean; versions: ExamVersion[]; reuse?: ReuseStatistics | null; createdAt: string; updatedAt: string };
export type GenerateInput = { name: string; examCode: string; durationMinutes: number; matrixId: string; templateId: string | null; startCode: number; endCode: number; shuffleQuestions: boolean; shuffleAnswers: boolean; allowQuestionReplacement: boolean };
export type BucketCapacity = { ruleId: string; chapterId: string; topicId: string | null; difficulty: Difficulty; required: number; available: number; missing: number };
export type CapacityAnalysis = { matrixId: string; startCode: number; endCode: number; numberOfVersions: number; questionsPerVersion: number; maxVersionCount: number; approvedCandidateCount: number; canGenerate: boolean; completeUniquenessPossible: boolean; estimatedReuseRate: number; warning: string | null; buckets: BucketCapacity[]; shortages: BucketCapacity[] };
export type ExportType = 'STUDENT_EXAM' | 'ANSWER_KEY';
export type Signer = { title: string; name: string };

export const examApi = {
  listMatrices: () => api.get<ExamMatrix[]>('/api/v1/exam-matrices'),
  getMatrix: (id: string) => api.get<ExamMatrix>(`/api/v1/exam-matrices/${id}`),
  saveMatrix: (id: string | null, input: MatrixInput) => id ? api.put<ExamMatrix>(`/api/v1/exam-matrices/${id}`, input) : api.post<ExamMatrix>('/api/v1/exam-matrices', input),
  capacity: (id: string, startCode: number, endCode: number) => api.get<CapacityAnalysis>(`/api/v1/exam-matrices/${id}/capacity?startCode=${startCode}&endCode=${endCode}`),
  generate: (input: GenerateInput) => api.post<GeneratedExam>('/api/v1/exams/generate', input),
  listExams: () => api.get<GeneratedExam[]>('/api/v1/exams'),
  getExam: (id: string) => api.get<GeneratedExam>(`/api/v1/exams/${id}`),
  newVersion: (id: string) => api.post<GeneratedExam>(`/api/v1/exams/${id}/versions`),
};

export function versionCode(version: ExamVersion) { return version.versionCode ?? version.version; }
