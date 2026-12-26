'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

// Shows the admin pages only to an admin. The data itself is protected by the server.
export default function AdminGuard({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const isAdmin = !loading && isAuthenticated && Boolean(user?.isAdmin);

  useEffect(() => {
    if (!loading && !isAdmin) router.push('/admin-login');
  }, [loading, isAdmin, router]);

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-2xl font-semibold">Verifying session...</div>
      </div>
    );
  }
  return <>{children}</>;
}
