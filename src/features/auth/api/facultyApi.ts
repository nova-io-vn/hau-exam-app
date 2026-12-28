import { api } from '@/src/services/api';
export type PublicFaculty = { id: string; code: string; name: string; active?: boolean };

export const facultyApi = {
  async list() {
    const content: PublicFaculty[] = [];
    for (let page = 0; ; page++) {
      const result = await api.get<{ content: PublicFaculty[]; totalPages?: number }>(
        '/api/v1/public/faculties?active=true&page=' + page + '&size=100'
      );
      content.push(...result.content);
      if (page + 1 >= (result.totalPages ?? 1)) return { content };
    }
  },
};
