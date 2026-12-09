import { api } from '@/src/services/api';

export type SubjectAdminRef = { id: string; fullName: string; lecturerCode: string; avatarUrl?: string | null; facultyId?: string | null };
export type Faculty = { id: string; code: string; name: string; description?: string | null; active: boolean; createdAt?: string; updatedAt?: string; lecturerCount?: number; subjectAdmins?: SubjectAdminRef[] };
export type FacultyInput = { code: string; name: string; description?: string | null; active: boolean };

export type ContactStatus = 'NEW' | 'IN_PROGRESS' | 'REPLIED' | 'CLOSED';
export type ContactRequest = { id: string; name: string; email: string; subject: string; message: string; facultyId?: string | null; status: ContactStatus; adminNote?: string | null; replyMessage?: string | null; createdAt: string; updatedAt?: string; repliedAt?: string | null };

export type AdminJobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'RETRIED';
export type AdminJob = { jobId: string; jobCode?: string | null; type: string; status: AdminJobStatus; progress: number; creator?: { userId: string; lecturerCode?: string; fullName?: string; facultyId?: string } | null; context?: { subjectId?: string; subjectCode?: string; subjectName?: string } | null; generatedCount?: number | null; createdAt: string; startedAt?: string | null; completedAt?: string | null; updatedAt?: string | null; durationSeconds?: number | null; possiblyStuck?: boolean };

export type KuteDocument = { id: string; title: string; originalFileName: string; contentType: string; fileSize: number; status: string; enabled: boolean; chunkCount: number; createdAt: string; updatedAt?: string; processingError?: string | null };

type Page<T> = { items?: T[]; content?: T[]; totalElements?: number; totalPages?: number; page?: number | { totalPages?: number; number?: number } };
const enc = encodeURIComponent;

export const facultyAdminApi = {
  list: (keyword = '', page = 0) => api.get<Page<Faculty>>(`/api/v1/faculties?page=${page}&size=50${keyword ? `&keyword=${enc(keyword)}` : ''}`),
  create: (input: FacultyInput) => api.post<Faculty>('/api/v1/faculties', input),
  update: (id: string, input: FacultyInput) => api.put<Faculty>(`/api/v1/faculties/${id}`, input),
  setActive: (id: string, active: boolean) => api.patch<Faculty>(`/api/v1/faculties/${id}/status`, { active }),
  assignSubjectAdmin: (id: string, userId: string | null) => api.patch<Faculty>(`/api/v1/faculties/${id}/subject-admin`, { userId }),
};

export const contactAdminApi = {
  list: (status?: ContactStatus | null, page = 0) => api.get<Page<ContactRequest>>(`/api/v1/admin/contact?page=${page}&size=30${status ? `&status=${status}` : ''}`),
  get: (id: string) => api.get<ContactRequest>(`/api/v1/admin/contact/${id}`),
  setStatus: (id: string, value: ContactStatus) => api.patch<ContactRequest>(`/api/v1/admin/contact/${id}/status?value=${value}`),
  reply: (id: string, replyMessage: string) => api.post<ContactRequest>(`/api/v1/admin/contact/${id}/reply`, { replyMessage }),
};

export const aiAdminApi = {
  jobs: (page = 0) => api.get<Page<AdminJob>>(`/api/v1/admin/ai/jobs?page=${page}&size=20`),
  cancel: (id: string) => api.post<unknown>(`/api/v1/admin/ai/jobs/${id}/cancel`, {}),
  retry: (id: string) => api.post<unknown>(`/api/v1/admin/ai/jobs/${id}/retry`, {}),
};

const kuteBase = '/api/v1/admin/ai-policy/documents';
export const kuteAdminApi = {
  list: () => api.get<KuteDocument[]>(kuteBase),
  upload: (input: { title: string; description?: string; file: { uri: string; name: string; mimeType: string; webFile?: File } }) => {
    const body = new FormData();
    body.append('title', input.title);
    if (input.description?.trim()) body.append('description', input.description.trim());
    body.append('file', (input.file.webFile ?? { uri: input.file.uri, name: input.file.name, type: input.file.mimeType }) as unknown as Blob);
    return api.post<KuteDocument>(kuteBase, body);
  },
  setEnabled: (id: string, enabled: boolean) => api.patch<KuteDocument>(`${kuteBase}/${id}?enabled=${enabled}`),
  reprocess: (id: string) => api.post<void>(`${kuteBase}/${id}/reprocess`, {}),
  remove: (id: string) => api.delete<void>(`${kuteBase}/${id}`),
};

export function totalPages(value: Page<unknown> | null | undefined) {
  if (!value) return 1;
  if (typeof value.totalPages === 'number') return value.totalPages;
  return typeof value.page === 'object' && value.page?.totalPages ? value.page.totalPages : 1;
}
