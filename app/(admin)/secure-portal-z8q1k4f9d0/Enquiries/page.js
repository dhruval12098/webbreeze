"use client";
import React, { useState, useEffect } from "react";
import { Eye, X } from "lucide-react";
import Dialog from "@/components/common/Dialog";
import { loadAll } from "@/app/lib/apiClient";
import { useAuth } from "@/app/context/AuthContext";

// The whole message; the table has room for its first words only
const EnquiryWindow = ({ item, onClose }) => (
    <Dialog label={`Enquiry from ${item.name}`} onClose={onClose} className="w-[calc(100%-2rem)] max-w-lg">
      <div className="bg-white text-gray-800 rounded-2xl p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-semibold text-[#0A3D2E]">{item.name}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100"><X size={20} /></button>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm mb-4">
          <dt className="font-medium">Email</dt><dd><a href={`mailto:${encodeURIComponent(item.email)}`} className="text-[#0A3D2E] underline break-all">{item.email}</a></dd>
          <dt className="font-medium">Phone</dt><dd>{item.phone}</dd>
          <dt className="font-medium">Date wanted</dt><dd>{item.selectedDate}</dd>
          <dt className="font-medium">Guests</dt><dd>{item.numberOfGuests}</dd>
          <dt className="font-medium">Received</dt><dd>{item.date}</dd>
        </dl>
        <p className="whitespace-pre-wrap break-words border-t border-gray-200 pt-4">{item.message}</p>
      </div>
    </Dialog>
);

const EnquiriesPage = () => {
  const { isAdminAuthenticated } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(null);

  useEffect(() => {
    if (!isAdminAuthenticated) return;
    const fetchEnquiries = async () => {
      try {
        const rows = await loadAll('/api/enquiries');
        setEnquiries(rows.map(item => ({
          id: item.id,
          name: item.name,
          email: item.email,
          phone: item.phone || 'N/A',
          message: item.message,
          selectedDate: item.selected_date ? new Date(item.selected_date).toLocaleDateString('en-GB') : 'N/A',
          numberOfGuests: item.number_of_guests || 'N/A',
          date: new Date(item.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          })
        })));
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchEnquiries();
  }, [isAdminAuthenticated]);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-white flex items-center justify-center">
        <div className="text-2xl font-semibold text-[#0A3D2E]">Loading enquiries...</div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white">

      {/* PAGE HEADER */}
      <div className="w-full px-8 py-8 border-b border-[#E5E7EB]">
        <h1 className="text-3xl font-semibold text-[#0A3D2E]">Enquiries</h1>
      </div>

      {/* TABLE SECTION */}
      <div className="w-full px-8 py-8 overflow-x-auto">
        {error && <p role="alert" className="mb-6 p-3 rounded-xl bg-red-50 text-red-700">The enquiries could not be loaded: {error}</p>}
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-left text-[#6B7280] bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <th className="py-3 px-3 font-medium">Name</th>
              <th className="py-3 px-3 font-medium">Email</th>
              <th className="py-3 px-3 font-medium">Phone</th>
              <th className="py-3 px-3 font-medium">Number of Guests</th>
              <th className="py-3 px-3 font-medium">Message</th>
              <th className="py-3 px-3 font-medium">Date</th>
              <th className="py-3 px-3 font-medium text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="text-[#0A3D2E]">
            {enquiries.map((item) => (
              <tr
                key={item.id}
                className="border-b border-[#E5E7EB] hover:bg-[#F8FAFB] transition"
              >
                <td className="py-4 px-3 font-medium">{item.name}</td>
                <td className="px-3">{item.email}</td>
                <td className="px-3">{item.phone}</td>
                <td className="px-3">{item.numberOfGuests}</td>
                <td className="px-3 max-w-xs truncate">{item.message}</td>
                <td className="px-3">{item.date}</td>

                {/* ACTION BUTTON */}
                <td className="px-3 text-right">
                  <button type="button" aria-label={`Read the enquiry from ${item.name}`} onClick={() => setOpened(item)} className="p-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F3F4F6] transition">
                    <Eye size={16} className="text-[#0A3D2E]" />
                  </button>
                </td>
              </tr>
            ))}
            {!enquiries.length && !error && (
              <tr><td colSpan="7" className="py-8 text-center text-[#6B7280]">No enquiries yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {opened && <EnquiryWindow item={opened} onClose={() => setOpened(null)} />}

    </div>
  );
};

export default EnquiriesPage;