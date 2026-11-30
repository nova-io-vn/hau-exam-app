const ranks: Record<string, string> = { PGS: 'PGS', GS: 'GS' };
const degrees: Record<string, string> = { CN: 'CN', KS: 'KS', THS: 'ThS', TS: 'TS' };

export function formatAcademicName(user: { fullName?: string | null; lecturerCode?: string | null; academicRank?: string | null; academicDegree?: string | null }) {
  const name = user.fullName?.trim() || user.lecturerCode?.trim() || 'Giảng viên';
  return [ranks[user.academicRank ?? ''], degrees[user.academicDegree ?? ''], name].filter(Boolean).join(' ');
}
export function initialsFromName(user: { fullName?: string | null; lecturerCode?: string | null }) { return (user.fullName||user.lecturerCode||'GV').trim().split(/\s+/).slice(-2).map(part=>part[0]).join('').toUpperCase(); }
