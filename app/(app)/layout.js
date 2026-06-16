import { redirect } from 'next/navigation';
import AppShell from '@/components/app/app-shell';
import { getWorkspaceData } from '@/lib/workspace';

export default async function ProtectedLayout({ children }) {
  const { user, workspace } = await getWorkspaceData();
  if (!user) redirect('/login');

  return (
    <AppShell salonName={workspace?.salon?.name} userEmail={user.email}>
      {children}
    </AppShell>
  );
}
