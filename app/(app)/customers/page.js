import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function CustomersPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="고객 관리" description="고객 등록, 담당 디자이너 지정, 메모 관리 화면입니다.">
      <WorkspaceClient page="customers" workspace={workspace} />
    </PageFrame>
  );
}
