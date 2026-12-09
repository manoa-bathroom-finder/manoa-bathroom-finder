import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import AdminDashboardClient from '@/components/admin/AdminDashboardClient';
import { getAdminDashboardData } from '@/lib/adminData';

export const dynamic = 'force-dynamic';

interface AdminPageProps {
  searchParams: Promise<{ edit?: string | string[] }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const session = await auth();
  const userWithRole = session?.user as
    | { email?: string; randomKey?: string; role?: string }
    | undefined;
  const role = userWithRole?.randomKey ?? userWithRole?.role;

  if (!session?.user?.email || role !== 'ADMIN') {
    redirect('/auth/signin');
  }

  const { edit } = await searchParams;
  const editId = typeof edit === 'string' ? Number(edit) : NaN;
  const initialEditingRestroomId =
    Number.isInteger(editId) && editId > 0 ? editId : undefined;

  const { restrooms, reviews, requests, users } = await getAdminDashboardData();

  return (
    <AdminDashboardClient
      key={initialEditingRestroomId ?? 'admin'}
      initialRestrooms={restrooms}
      initialReviews={reviews}
      initialRequests={requests}
      initialUsers={users}
      currentAdminEmail={session.user.email}
      initialEditingRestroomId={initialEditingRestroomId}
    />
  );
}