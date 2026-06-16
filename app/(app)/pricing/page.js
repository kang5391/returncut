import PageFrame from '@/components/app/page-frame';
import WorkspaceClient from '@/components/app/workspace-client';
import { getWorkspaceData } from '@/lib/workspace';

export default async function PricingPage() {
  const { workspace } = await getWorkspaceData();
  return (
    <PageFrame title="결제 플랜" description="Starter / Growth / Pro 플랜 구조 예시입니다.">
      <WorkspaceClient page="pricing" workspace={workspace || { salon: null, designers: [], customers: [], services: [], visits: [], messageLogs: [], risks: [], designerStats: [] }} />
    </PageFrame>
  );
}
