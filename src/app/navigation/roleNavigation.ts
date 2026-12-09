export type MobileRole = 'SYSTEM_ADMIN' | 'SUBJECT_ADMIN' | 'USER';

export const primaryTabs = ['index', 'questions', 'messages', 'more'] as const;
export type PrimaryTab = (typeof primaryTabs)[number];

const sharedLabels = { index: 'Tổng quan', messages: 'Tin nhắn', more: 'Tài khoản' };

export const tabLabelsByRole: Record<MobileRole, Record<PrimaryTab, string>> = {
  SYSTEM_ADMIN: { ...sharedLabels, questions: 'Hệ thống' },
  SUBJECT_ADMIN: { ...sharedLabels, questions: 'Chờ duyệt' },
  USER: { ...sharedLabels, questions: 'Câu hỏi' },
};
