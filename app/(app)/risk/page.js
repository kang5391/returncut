import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function RiskPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="이탈 위험 고객" description="오늘 바로 연락해야 할 고객을 우선순위로 정렬합니다.">
      <WorkspaceClient page="risk" workspace={workspace} />
    </PageFrame>
  );
}
