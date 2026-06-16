import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function MessagesPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="재방문 메시지" description="고객별 맞춤 메시지를 생성하고 이력을 저장합니다.">
      <WorkspaceClient page="messages" workspace={workspace} />
    </PageFrame>
  );
}
