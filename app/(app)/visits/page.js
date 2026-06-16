import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function VisitsPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="방문 기록" description="방문 기록이 곧 재방문 예측 데이터가 됩니다.">
      <WorkspaceClient page="visits" workspace={workspace} />
    </PageFrame>
  );
}
