import { QuestionsScreen } from '@/src/features/questions/screens/QuestionsScreen';
import { SystemScreen } from '@/src/features/admin/screens/SystemScreen';
import { ReviewScreen } from '@/src/features/review/screens/ReviewScreen';
import { useAuth } from '@/src/app/providers/AppProviders';

export default function RoleWorkScreen() {
  const role = useAuth().session?.role;
  if (role === 'SYSTEM_ADMIN') return <SystemScreen />;
  if (role === 'SUBJECT_ADMIN') return <ReviewScreen />;
  return <QuestionsScreen />;
}
