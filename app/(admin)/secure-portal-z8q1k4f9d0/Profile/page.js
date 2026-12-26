"use client";
import React, { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { MIN_ADMIN_PASSWORD } from "@/app/lib/password-rules";

const inputClass = "w-full px-4 py-2.5 rounded-xl border border-gray-300 text-gray-800";

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", newPassword: "", again: "", currentPassword: "" });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const field = (name, label, props = {}) => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input className={`${inputClass} mt-2`} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
    </label>
  );

  const save = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.again) return setMessage({ error: "The new passwords do not match" });
    setSaving(true);
    try {
      const { name, email, newPassword, currentPassword } = form;
      const response = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, newPassword, currentPassword }),
      });
      const result = await response.json();
      if (!result.success) return setMessage({ error: result.error });
      updateUser(result.admin);
      setForm({ name: result.admin.name, email: result.admin.email, newPassword: "", again: "", currentPassword: "" });
      setMessage({ text: "Saved." });
    } catch {
      setMessage({ error: "Could not reach the website. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white px-6 py-8">
      <h1 className="text-3xl font-semibold tracking-tight mb-8 text-[#0A3D2E]">
        Profile Settings
      </h1>

      <form onSubmit={save} className="max-w-3xl bg-white rounded-3xl shadow-[0_4px_18px_rgba(0,0,0,0.05)] p-6 border border-[#0A3D2E15] space-y-6">
        {message && (
          <p role="status" className={`p-3 rounded-xl ${message.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
            {message.error || message.text}
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {field("name", "Name", { required: true, maxLength: 100, autoComplete: "name" })}
          {field("email", "Email Address", { type: "email", required: true, autoComplete: "email" })}
          {field("newPassword", `New password (at least ${MIN_ADMIN_PASSWORD} characters, empty to keep it)`, { type: "password", autoComplete: "new-password" })}
          {field("again", "New password again", { type: "password", autoComplete: "new-password" })}
          {field("currentPassword", "Current password (needed for a new email or password)", { type: "password", autoComplete: "current-password" })}
        </div>
        <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#0A3D2E] text-white font-medium disabled:opacity-60">
          {saving ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;
