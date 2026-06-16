import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function DashboardPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="대시보드" description="고위험 고객, 회수 가능 매출, 재예약률을 한눈에 확인합니다.">
      <WorkspaceClient page="dashboard" workspace={workspace} />
    </PageFrame>
  );
}
