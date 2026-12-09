import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import preferenceStorage from '@/src/services/storage/preferenceStorage';
import { API_BASE_URL } from '@/src/config/env';
import { api, getAccessToken } from '@/src/services/api';
import { ApiError } from '@/src/services/api/errors';
import { examApi, type ExportType, type Signer } from '../api/examApi';

export const SIGNER_LIMITS = { title: 40, name: 120 } as const;

export function normalizeSigner(value?: Partial<Signer> | null): Signer {
  const clean = (text: unknown, max: number) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  return { title: clean(value?.title, SIGNER_LIMITS.title), name: clean(value?.name, SIGNER_LIMITS.name) };
}

const signerKey = (facultyId?: string | null) => `hau-exam.pdf-signer.${facultyId || 'default'}`;
export async function loadSigner(facultyId?: string | null) {
  try { return normalizeSigner(JSON.parse((await preferenceStorage.getItem(signerKey(facultyId))) || 'null')); } catch { return normalizeSigner(null); }
}
export async function saveSigner(facultyId: string | null | undefined, signer: Signer) {
  try { await preferenceStorage.setItem(signerKey(facultyId), JSON.stringify(normalizeSigner(signer))); } catch { /* Remembering the signer is a convenience only. */ }
}

function exportPath(examId: string, version: number | 'all', type: ExportType, signer: Signer) {
  const query = new URLSearchParams({ type });
  if (version !== 'all') query.set('version', String(version));
  if (signer.title) query.set('deanTitle', signer.title);
  if (signer.name) query.set('deanName', signer.name);
  return `/api/v1/exams/${examId}/pdf${version === 'all' ? '/all' : ''}?${query}`;
}

export function exportFileName(examCode: string | undefined, version: number | 'all', type: ExportType) {
  const base = (examCode || 'de-thi').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'de-thi';
  const suffix = type === 'ANSWER_KEY' ? '-dap-an' : '';
  return version === 'all' ? `${base}${suffix}-tat-ca.zip` : `${base}-ma-${version}${suffix}.pdf`;
}

/**
 * Downloads the server-rendered PDF (or ZIP for all versions) and opens the share sheet.
 * Errors are re-requested as JSON so the user sees the backend's reason.
 */
export async function downloadExamExport(input: { examId: string; examCode?: string; version: number | 'all'; type: ExportType; signer: Signer }) {
  const signer = normalizeSigner(input.signer);
  const path = exportPath(input.examId, input.version, input.type, signer);
  const fileName = exportFileName(input.examCode, input.version, input.type);
  await examApi.getExam(input.examId); // Refreshes an expired access token before the raw download.
  const headers: Record<string, string> = { Accept: '*/*' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  if (Platform.OS === 'web') {
    const response = await fetch(`${API_BASE_URL}${path}`, { headers, credentials: 'include' });
    if (!response.ok) await api.get(path);
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url; link.download = fileName; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return { shared: false, fileName };
  }

  const target = new File(Paths.cache, fileName);
  if (target.exists) target.delete();
  try { await File.downloadFileAsync(`${API_BASE_URL}${path}`, target, { headers, idempotent: true }); }
  catch (cause) {
    await api.get(path); // Throws the backend's ApiError with a readable message.
    throw cause instanceof ApiError ? cause : new ApiError({ kind: 'NETWORK', code: 'EXPORT_DOWNLOAD_FAILED', message: 'Không tải được tệp. Vui lòng thử lại.' });
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(target.uri, { mimeType: input.version === 'all' ? 'application/zip' : 'application/pdf', dialogTitle: fileName, UTI: input.version === 'all' ? 'public.zip-archive' : 'com.adobe.pdf' });
    return { shared: true, fileName };
  }
  return { shared: false, fileName };
}
