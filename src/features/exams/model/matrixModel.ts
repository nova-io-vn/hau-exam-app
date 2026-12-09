import type { Difficulty } from '@/src/features/questions/api/questionApi';
import type { ExamMatrixRule, MatrixInput } from '../api/examApi';

export const levels: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];
export type Counts = Record<Difficulty, number>;
/** One distribution row: a chapter, optionally narrowed to a topic and knowledge item. */
export type MatrixRow = { key: string; chapterId: string; topicId: string | null; knowledgeItemId: string | null } & Counts;

export const rowKey = (chapterId: string, topicId?: string | null, knowledgeItemId?: string | null) => `${chapterId}:${topicId || ''}:${knowledgeItemId || ''}`;
export const rowTotal = (row: Counts) => levels.reduce((sum, level) => sum + (row[level] || 0), 0);
export const matrixTotal = (rows: Counts[]) => rows.reduce((sum, row) => sum + rowTotal(row), 0);
export const levelTotal = (rows: Counts[], level: Difficulty) => rows.reduce((sum, row) => sum + (row[level] || 0), 0);

export function rowsFromRules(rules: ExamMatrixRule[]) {
  const rows = new Map<string, MatrixRow>();
  for (const rule of rules) {
    const key = rowKey(rule.chapterId, rule.topicId, rule.knowledgeItemId);
    if (!rows.has(key)) rows.set(key, { key, chapterId: rule.chapterId, topicId: rule.topicId || null, knowledgeItemId: rule.knowledgeItemId || null, EASY: 0, MEDIUM: 0, HARD: 0 });
    rows.get(key)![rule.difficulty] = rule.questionCount;
  }
  return [...rows.values()];
}

/** Same checks as the web editor; the backend remains the final validator. */
export function matrixPayload(form: { name: string; facultyId?: string | null; subjectId?: string | null; rows: MatrixRow[] }): MatrixInput {
  if (!form.name.trim()) throw new Error('Vui lòng nhập tên ma trận.');
  if (!form.facultyId || !form.subjectId) throw new Error('Vui lòng chọn môn học.');
  const rows = form.rows.filter(row => rowTotal(row) > 0);
  const total = matrixTotal(rows);
  if (total < 1) throw new Error('Hãy phân bổ ít nhất một câu hỏi.');
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.knowledgeItemId && !row.topicId) throw new Error('Đơn vị kiến thức phải thuộc một chủ đề.');
    const key = rowKey(row.chapterId, row.topicId, row.knowledgeItemId);
    if (seen.has(key)) throw new Error('Có hai dòng trùng phạm vi kiến thức.');
    seen.add(key);
  }
  return {
    name: form.name.trim(), facultyId: form.facultyId, subjectId: form.subjectId, totalQuestions: total,
    rules: rows.flatMap(row => levels.filter(level => row[level] > 0).map(difficulty => ({ chapterId: row.chapterId, topicId: row.topicId, knowledgeItemId: row.knowledgeItemId, difficulty, questionCount: row[difficulty] }))),
  };
}
