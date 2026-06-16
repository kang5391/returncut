import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function SettingsPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="설정" description="매장명, 시술, 디자이너를 관리합니다.">
      <WorkspaceClient page="settings" workspace={workspace} />
    </PageFrame>
  );
}
