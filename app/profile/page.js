'use client';

import { useState, useEffect, useCallback } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { callApi } from '@/app/lib/checkout';
import BookingHistory from '../components/profile/BookingHistory';
import AccountSecurity, { ConfirmEmail } from '../components/profile/AccountSecurity';
import YourData from '../components/profile/YourData';
import styles from '../components/profile/profile.module.css';

const TABS = [['bookings', 'Bookings'], ['account', 'Account']];

const Page = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('bookings');
  const router = useRouter();
  const { user, logout, updateUser, loading: authLoading, isAdminAuthenticated, isUserAuthenticated } = useAuth();

  const fetchUserData = useCallback(async () => {
    const result = await callApi('/api/auth/profile');
    if (result.error) setError(result.error);
    else updateUser(result.user);
    setLoading(false);
  }, [updateUser]);

  useEffect(() => {
    // Wait for auth context to finish loading
    if (authLoading) {
      return; // Don't do anything while auth is loading
    }

    // Redirect admin users to admin dashboard first
    if (isAdminAuthenticated) {
      router.push('/secure-portal-z8q1k4f9d0');
      return;
    }
    
    // Redirect to login if not authenticated as a user
    if (!isUserAuthenticated) {
      router.push('/login');
      return;
    }
    
    // Always fetch fresh user data from the API
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only changes state after the server has answered
    fetchUserData();
  }, [authLoading, isAdminAuthenticated, isUserAuthenticated, router, fetchUserData]);

  // Effect to handle auth state when user data fetch fails
  useEffect(() => {
    if (error && error.includes('Session has expired')) {
      logout();
      router.push('/login');
    }
  }, [error, logout, router]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
    router.refresh();
  };

  // Show loading while either auth or profile data is loading
  if (authLoading || loading) {
    return (
      <div className={styles.wait} role="status">
        <div />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.wait}>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => router.push('/login')} className={`${styles.button} ${styles.main}`}>Go to Login</button>
      </div>
    );
  }

  return (
    <div className="section">
      <div className={styles.page}>
        <header className={styles.head}>
          <span className={styles.initial} aria-hidden>{(user?.name || user?.email || 'G').charAt(0).toUpperCase()}</span>
          <div className={styles.who}>
            <h1>{user?.name || 'Your profile'}</h1>
            <p>{user?.email}</p>
          </div>
          <button type="button" onClick={handleLogout} className={styles.button}>
            <LogOut size={16} aria-hidden /> Logout
          </button>
        </header>

        <div className={styles.tabs}>
          {TABS.map(([tab, name]) => (
            <button key={tab} type="button" aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>{name}</button>
          ))}
        </div>

        <ConfirmEmail />
        {activeTab === 'bookings' ? <BookingHistory /> : (
          <>
            <AccountSecurity />
            <YourData />
          </>
        )}
      </div>
    </div>
  );
};

export default Page;
