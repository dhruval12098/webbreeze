'use client';

import Link from 'next/link';

export const inputClass = 'w-full px-4 py-3 border border-[#594B00]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594B00] focus:border-transparent bg-[#FFFBE6] text-[#173A00]';
export const buttonClass = 'px-6 py-2 bg-[#594B00] hover:bg-[#173A00] disabled:bg-gray-400 text-white font-semibold rounded-xl transition-colors';

export function Field({ label, hint, ...props }) {
  return (
    <label className="block text-sm font-semibold text-[#173A00]">
      {label}
      <input required className={`${inputClass} mt-2 font-normal text-base`} {...props} />
      {hint && <span className="block mt-1 font-normal text-[#594B00]">{hint}</span>}
    </label>
  );
}

export function Notice({ result }) {
  if (!result) return null;
  return result.error ? (
    <p role="alert" className="p-3 bg-red-100 text-red-700 rounded-lg">{result.error}</p>
  ) : (
    <p role="status" className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg">{result.message}</p>
  );
}

// The small pages people reach from an email or from "Forgot password?"
export default function AccountCard({ title, text, children }) {
  return (
    <div className="min-h-[70vh] bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <h1 className="text-3xl font-bold text-[#173A00]">{title}</h1>
        {text && <p className="text-[#594B00]">{text}</p>}
        {children}
        <p className="text-sm">
          <Link href="/" className="text-[#594B00] font-semibold hover:text-[#173A00]">Back to Home</Link>
        </p>
      </div>
    </div>
  );
}
