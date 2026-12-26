'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

// Google sign-in ends here. The login is already set as a cookie; the page only has to look who it is.
export default function GoogleSuccessPage() {
  const router = useRouter();
  const { verifySession } = useAuth();

  useEffect(() => {
    verifySession('guest').then((user) => router.replace(user ? '/' : '/login?error=google_auth_failed'));
  }, [verifySession, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <h2 className="text-xl font-bold text-gray-800">Completing Google Login</h2>
        <p className="text-gray-600 mt-2">Please wait while we set up your account...</p>
      </div>
    </div>
  );
}
