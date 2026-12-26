"use client";
import React, { useState } from "react";
import { LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

const Header = () => {
  const router = useRouter();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      // Clear auth data and redirect
      await logout();
      router.push("/admin-login");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="w-full bg-white border-b border-neutral-200 flex items-center justify-between px-6 py-4">
      
      {/* LEFT — Page Title */}
      <h2 className="text-xl font-semibold tracking-tight font-sans text-neutral-800">
        Breeze & Grains Dashboard
      </h2>

      {/* RIGHT SECTION */}
      <div className="flex items-center gap-6">

        {/* Profile Image and Logout */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-neutral-300 text-neutral-600 flex items-center justify-center">
            <User size={20} />
          </div>
          <button 
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="p-2 rounded-lg hover:bg-neutral-100 transition-colors text-neutral-600 disabled:opacity-50"
            title="Logout"
            aria-label="Log out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

    </header>
  );
};

export default Header;