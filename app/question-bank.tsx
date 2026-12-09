import { RoleGate } from '@/src/app/navigation/RoleGate';
import { QuestionsScreen } from '@/src/features/questions/screens/QuestionsScreen';
export default function QuestionBankRoute() { return <RoleGate roles={['SUBJECT_ADMIN']}><QuestionsScreen mode="bank" /></RoleGate>; }
