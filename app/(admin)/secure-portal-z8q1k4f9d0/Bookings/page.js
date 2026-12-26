"use client";
import React, { useState, useEffect } from "react";
import { CalendarDays, User2, BedDouble, Eye, Search, X } from "lucide-react";
import Dialog from "@/components/common/Dialog";
import { useAuth } from '@/app/context/AuthContext';
import { toast } from 'react-toastify';
import { callApi } from '@/app/lib/checkout';
import { loadAll } from '@/app/lib/apiClient';
import { CHECK_OUT_TIME, rupees } from '@/app/lib/booking-rules';

const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);

const REFUND_TEXT = {
  refund_due: 'This payment has to be refunded',
  refunding: 'A refund was started, but Razorpay has not confirmed it yet',
  refund_pending: 'Razorpay is processing the refund',
  refund_failed: 'The refund did not go through',
};
const REFUND_REASONS = {
  dates_taken: 'It arrived after the hold had ended and someone else had booked the dates.',
  paid_twice: 'The guest paid twice for the same booking.',
  booking_cancelled: 'It arrived after the booking had been cancelled.',
  wrong_amount: 'The amount does not match the booking.',
};

// Says what really happened to the money, never more than Razorpay has confirmed
const refundResult = (refund) => {
  if (!refund) return '';
  if (refund.status === 'refunded') return ` ${rupees(refund.amount)} refunded.`;
  if (refund.status === 'refund_pending') return ` Refund of ${rupees(refund.amount)} started in Razorpay.`;
  return '';
};

// [field, title, width]
const COLUMNS = [
  ['name', 'Customer', 'w-[120px]'],
  ['room', 'Room', 'w-[150px]'],
  ['date', 'Date', 'w-[160px]'],
  ['checkInTime', 'Check-in Time', 'w-[100px]'],
  ['checkOutTime', 'Check-out Time', 'w-[100px]'],
  ['totalGuests', 'Guests', 'w-[80px]'],
  ['status', 'Status', 'w-[100px]'],
  ['paymentStatus', 'Payment Status', 'w-[100px]'],
  ['transactionId', 'Transaction ID', 'w-[180px]'],
  ['phone', 'Phone', 'w-[120px]'],
  ['specialRequests', 'Special Requests', 'w-[180px]'],
  ['amount', 'Amount', 'w-[100px]'],
  ['paymentDate', 'Payment Date', 'w-[120px]'],
  ['paymentMethod', 'Payment Method', 'w-[120px]'],
];
// These are shown as text, but have to be sorted by the value behind it
const SORT_BY = { date: 'checkIn', amount: 'total', paymentDate: 'paidAt' };
const NO_FILTERS = { search: '', room: '', date: '', status: '', paymentStatus: '' };

const BookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rooms, setRooms] = useState([]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: 'asc'
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // Number of bookings per page
  const [showModal, setShowModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [refundChoice, setRefundChoice] = useState('policy');
  const [problem, setProblem] = useState(''); // shown inside the open window
  const [reload, setReload] = useState(0);
  const { isAdminAuthenticated } = useAuth();

  const openModal = (booking) => {
    setProblem('');
    setSelectedBooking(booking);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedBooking(null);
  };

  const handleCancel = () => {
    setProblem('');
    setRefundChoice('policy');
    setShowCancelConfirm(true);
  };

  // Both actions below end the same way: say what happened, then show the saved state
  const finish = (result, message) => {
    setIsCancelling(false);
    if (result.error) return setProblem(result.error);
    if (['refund_failed', 'refunding'].includes(result.refund?.status)) {
      toast.error(`${message} The refund of ${rupees(result.refund.amount)} is NOT confirmed. Open the booking to try again.`, { autoClose: false });
    } else {
      toast.success(message + refundResult(result.refund));
    }
    setShowCancelConfirm(false);
    closeModal();
    setReload((n) => n + 1);
  };

  const confirmCancel = async () => {
    setProblem('');
    setIsCancelling(true);
    finish(
      await callApi(`/api/admin/bookings/${selectedBooking.id}/cancel`, { refund: refundChoice }),
      'Booking cancelled. The customer is being emailed.'
    );
  };

  const refundPayment = async () => {
    const { refund } = selectedBooking;
    if (!confirm(`Send ${rupees(refund.amount)} back to ${selectedBooking.name}? This cannot be undone.`)) return;
    setProblem('');
    setIsCancelling(true);
    finish(await callApi(`/api/admin/payments/${refund.payment_id}/refund`, {}), 'Done.');
  };

  // Fetch all bookings and rooms for admin view
  useEffect(() => {
    if (isAdminAuthenticated) {
      const fetchAllBookings = async () => {
        try {
          // Transform the booking data to match the table format
          const transformedBookings = (await loadAll('/api/admin/bookings')).map(booking => ({
            id: booking.id,
            name: booking.user_name,
            user_email: booking.user_email,
            room: booking.room_name || booking.room_id,
            date: `${new Date(booking.check_in_date).toLocaleDateString('en-GB')} - ${new Date(booking.check_out_date).toLocaleDateString('en-GB')} (Check-out: ${CHECK_OUT_TIME})`,
            checkIn: booking.check_in_date,
            checkOut: booking.check_out_date,
            total: Number(booking.total_amount) || 0,
            paidAt: booking.payment_date || '',
            checkInTime: booking.check_in_time || 'Flexible',
            checkOutTime: CHECK_OUT_TIME,
            status: capital(booking.booking_status),
            paymentStatus: booking.payment_status ? booking.payment_status.charAt(0).toUpperCase() + booking.payment_status.slice(1) : 'Pending',
            transactionId: booking.transaction_id || '-',
            razorpayOrderId: booking.razorpay_order_id || '-',
            phone: booking.phone || '-',
            specialRequests: booking.special_requests || '-',
            totalGuests: booking.total_guests,
            amount: rupees(booking.total_amount),
            isPaid: booking.booking_status === 'confirmed' && booking.payment_status === 'success',
            paidAmount: booking.payment_amount ?? booking.total_amount,
            refundAmount: booking.refund_amount,
            refundPercent: booking.policy_refund_percent,
            refund: booking.refund,
            paymentDate: booking.payment_date ? new Date(booking.payment_date).toLocaleDateString('en-GB') : '-',
            paymentMethod: booking.payment_method || 'Razorpay'
          }));
          setBookings(transformedBookings);
          
          // Extract unique rooms from bookings
          const uniqueRooms = [...new Set(transformedBookings.map(booking => booking.room))];
          setRooms(uniqueRooms);
        } catch (err) {
          setError('An error occurred while fetching bookings');
          console.error('Error fetching all bookings:', err);
        } finally {
          setLoading(false);
        }
      };

      fetchAllBookings();
    }
  }, [isAdminAuthenticated, reload]);
  
  // A new filter starts again at the first page
  const setFilter = (name, value) => {
    setFilters({ ...filters, [name]: value });
    setCurrentPage(1);
  };

  const getStatusStyle = (status) => {
    if (status === "Confirmed") return "bg-[#E8F6EF] text-[#0A3D2E] border-[#9FD9C3]";
    if (status === "Pending") return "bg-[#FFF8E6] text-[#7A6500] border-[#E8D48F]";
    if (status === "Cancelled") return "bg-[#FDECEC] text-[#B42323] border-[#F3B4B4]";
    if (status === "Completed") return "bg-[#E8F6EF] text-[#0A3D2E] border-[#9FD9C3]";
  };

  const getPaymentStatusStyle = (status) => {
    if (status === "Success") return "bg-[#E8F6EF] text-[#0A3D2E] border-[#9FD9C3]";
    if (status === "Pending") return "bg-[#FFF8E6] text-[#7A6500] border-[#E8D48F]";
    if (status === "Failed") return "bg-[#FDECEC] text-[#B42323] border-[#F3B4B4]";
    if (status === "Refunded") return "bg-[#E6F0FF] text-[#3B82F6] border-[#BDD6FF]";
  };

  // Filter bookings based on search criteria
  const filteredBookings = bookings.filter(booking => {
    const matchesSearch = filters.search === '' || 
      booking.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      booking.room.toLowerCase().includes(filters.search.toLowerCase()) ||
      booking.user_email.toLowerCase().includes(filters.search.toLowerCase());
    const matchesRoom = filters.room === '' || booking.room === filters.room;
    // Bookings with a night, or the departure, on the chosen day
    const matchesDate = filters.date === '' || (booking.checkIn <= filters.date && booking.checkOut >= filters.date);
    const matchesStatus = filters.status === '' || booking.status.toLowerCase().includes(filters.status.toLowerCase());
    
    // Handle payment status filtering - match 'paid' with 'Success' in the data
    let matchesPaymentStatus = true;
    if (filters.paymentStatus) {
      if (filters.paymentStatus === 'paid') {
        matchesPaymentStatus = booking.paymentStatus.toLowerCase() === 'success';
      } else {
        matchesPaymentStatus = booking.paymentStatus.toLowerCase().includes(filters.paymentStatus.toLowerCase());
      }
    }
    
    return matchesSearch && matchesRoom && matchesDate && matchesStatus && matchesPaymentStatus;
  });

  // Sort bookings based on sort configuration
  const sortField = SORT_BY[sortConfig.key] || sortConfig.key;
  const compare = (a, b) => (typeof a === 'number' ? a - b : String(a).localeCompare(String(b)));
  const sortedBookings = sortField
    ? [...filteredBookings].sort((a, b) => compare(a[sortField], b[sortField]) * (sortConfig.direction === 'asc' ? 1 : -1))
    : filteredBookings;
  
  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentBookings = sortedBookings.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedBookings.length / itemsPerPage);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A3D2E] mx-auto mb-4"></div>
          <p className="text-[#0A3D2E]">Loading bookings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full min-h-screen bg-white flex items-center justify-center">
        <div className="text-center p-8 bg-red-50 rounded-lg border border-red-200">
          <p className="text-red-600 mb-4">Error: {error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#0A3D2E] text-white rounded-lg hover:bg-[#0A3D2E]/80 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white">

      {/* HEADER */}
      <div className="w-full px-8 py-8 border-b border-[#E5E7EB]">
        <h1 className="text-3xl font-semibold text-[#0A3D2E]">Bookings</h1>
      </div>

      {/* FILTER BAR */}
      <div className="w-full px-8 py-6 border-b border-[#E5E7EB] flex flex-wrap gap-4 items-center">
        <div className="filter-box">
          <Search size={18} className="icon" />
          <input 
            type="text" 
            placeholder="Search by name, email, or room" 
            aria-label="Search by name, email, or room"
            className="filter-input"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>

        <div className="filter-box">
          <BedDouble size={18} className="icon" />
          <select 
            aria-label="Filter by room"
            className="filter-input appearance-none bg-transparent border-none focus:outline-none text-sm"
            value={filters.room}
            onChange={(e) => setFilter('room', e.target.value)}
          >
            <option value="">All Rooms</option>
            {rooms.map((room, index) => (
              <option key={index} value={room}>{room}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>

        <div className="filter-box">
          <CalendarDays size={18} className="icon" />
          <input 
            type="date" 
            aria-label="Filter by date"
            className="filter-input"
            value={filters.date}
            onChange={(e) => setFilter('date', e.target.value)}
          />
        </div>
        
        <div className="filter-box">
          <select 
            aria-label="Filter by booking status"
            className="filter-input appearance-none bg-transparent border-none focus:outline-none text-sm"
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>
        
        <div className="filter-box">
          <select 
            aria-label="Filter by payment status"
            className="filter-input appearance-none bg-transparent border-none focus:outline-none text-sm"
            value={filters.paymentStatus}
            onChange={(e) => setFilter('paymentStatus', e.target.value)}
          >
            <option value="">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="w-full px-8 py-8 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-xs min-w-[1200px]">
          <thead>
            <tr className="text-[#6B7280] bg-[#F9FAFB] text-left border-b border-[#E5E7EB]">
              {COLUMNS.map(([key, label, width]) => (
                <th
                  key={key}
                  aria-sort={sortConfig.key === key ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`py-3 px-3 font-medium ${width} cursor-pointer hover:bg-gray-100`}
                  onClick={() => setSortConfig({ key, direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                >
                  {label}
                  {sortConfig.key === key && <span className="ml-1">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>}
                </th>
              ))}
              <th className="py-3 px-3 font-medium text-right w-[100px]">Actions</th>
            </tr>
          </thead>

          <tbody className="text-[#0A3D2E]">
            {currentBookings.length === 0 ? (
              <tr>
                <td colSpan="14" className="py-8 px-3 text-center text-gray-500">
                  No bookings found
                </td>
              </tr>
            ) : (
              currentBookings.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[#E5E7EB] hover:bg-[#F8FAFB] transition"
                >
                  <td className="py-3 px-3 font-medium text-xs max-w-[120px] truncate" title={item.name}>{item.name}</td>
                  <td className="px-3 text-xs max-w-[150px] truncate" title={item.room_name || item.room}>{item.room_name || item.room}</td>
                  <td className="px-3 text-xs max-w-[160px] truncate" title={item.date}>{item.date}</td>
                  <td className="px-3 text-xs max-w-[100px] truncate" title={item.checkInTime}>{item.checkInTime}</td>
                  <td className="px-3 text-xs max-w-[100px] truncate" title={item.checkOutTime}>{item.checkOutTime}</td>
                  <td className="px-3 text-xs max-w-[80px] truncate" title={item.totalGuests}>{item.totalGuests}</td>
                  <td className="px-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs border font-medium ${getStatusStyle(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs border font-medium ${getPaymentStatusStyle(
                        item.paymentStatus
                      )}`}
                    >
                      {item.paymentStatus}
                    </span>
                    {item.refund && (
                      <span className="block mt-1 text-[#B42323] font-medium" title={REFUND_TEXT[item.refund.status]}>
                        {item.refund.status === 'refund_pending' ? 'Refund started' : 'Refund needed'}
                      </span>
                    )}
                  </td>
                  <td className="px-3 text-xs text-gray-600 max-w-[180px] truncate" title={item.transactionId}>{item.transactionId || "-"}</td>
                  <td className="px-3 text-xs text-gray-600 max-w-[120px] truncate" title={item.phone}>{item.phone || "-"}</td>
                  <td className="px-3 text-xs text-gray-600 max-w-[180px] truncate" title={item.specialRequests}>{item.specialRequests || "-"}</td>
                  <td className="px-3 font-medium text-xs max-w-[100px] truncate" title={item.amount}>{item.amount}</td>
                  <td className="px-3 text-xs max-w-[120px] truncate" title={item.paymentDate}>{item.paymentDate || "-"}</td>
                  <td className="px-3 text-xs max-w-[120px] truncate" title={item.paymentMethod}>{item.paymentMethod || "-"}</td>

                  {/* ACTION BUTTONS */}
                  <td className="px-3 text-right w-[100px]">
                    <button type="button" aria-label={`Open the booking of ${item.name}`} className="p-2 rounded-lg border border-[#E5E7EB] hover:bg-[#F3F4F6] transition" onClick={() => openModal(item)}>
                      <Eye size={16} className="text-[#0A3D2E]" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="w-full px-8 py-4 flex items-center justify-between border-t border-[#E5E7EB] bg-white">
          <div className="text-sm text-[#6B7280]">
            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, sortedBookings.length)} of {sortedBookings.length} bookings
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1.5 rounded-md border ${currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-[#0A3D2E] hover:bg-gray-50'}`}
            >
              Previous
            </button>
            
            {/* Page numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                // Show all pages if total is 5 or less
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                // Show first 5 pages when current page is 1, 2, or 3
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                // Show last 5 pages when current page is near the end
                pageNum = totalPages - 4 + i;
              } else {
                // Show pages around current page
                pageNum = currentPage - 2 + i;
              }
              
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-10 h-10 rounded-full ${currentPage === pageNum ? 'bg-[#0A3D2E] text-white' : 'border border-[#E5E7EB] text-[#0A3D2E] hover:bg-gray-50'}`}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`px-3 py-1.5 rounded-md border ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-[#0A3D2E] hover:bg-gray-50'}`}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* MODAL */}
      {showModal && selectedBooking && (
        <Dialog label="Booking details" onClose={closeModal} className="w-[calc(100%-2rem)] max-w-2xl">
          <div className="bg-white text-gray-800 rounded-2xl shadow-2xl max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-[#E5E7EB]">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold text-[#0A3D2E]">Booking Details</h2>
                <button type="button" aria-label="Close" onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition">
                  <X size={24} className="text-[#0A3D2E]" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer Info */}
              <div className="bg-[#FFFBE6] rounded-lg p-4">
                <h3 className="font-semibold text-[#594B00] mb-3">Customer Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="font-medium">Name:</span> {selectedBooking.name}</div>
                  <div><span className="font-medium">Email:</span> {selectedBooking.user_email}</div>
                  <div><span className="font-medium">Phone:</span> {selectedBooking.phone}</div>
                </div>
              </div>

              {/* Booking Details */}
              <div className="bg-[#F9FAFB] rounded-lg p-4">
                <h3 className="font-semibold text-[#594B00] mb-3">Booking Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="font-medium">Room:</span> {selectedBooking.room_name || selectedBooking.room}</div>
                  <div><span className="font-medium">Check-in:</span> {selectedBooking.date.split(' - ')[0]} at {selectedBooking.checkInTime}</div>
                  <div><span className="font-medium">Check-out:</span> {selectedBooking.date.split(' - ')[1].split(' (')[0]} at {selectedBooking.checkOutTime}</div>
                  <div><span className="font-medium">Guests:</span> {selectedBooking.totalGuests}</div>
                </div>
                {selectedBooking.specialRequests && (
                  <div className="mt-3">
                    <span className="font-medium">Special Requests:</span> {selectedBooking.specialRequests}
                  </div>
                )}
              </div>

              {/* Payment Info */}
              <div className="bg-[#E8F6EF] rounded-lg p-4">
                <h3 className="font-semibold text-[#0A3D2E] mb-3">Payment Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="font-medium">Amount:</span> {selectedBooking.amount}</div>
                  <div><span className="font-medium">Status:</span> {selectedBooking.paymentStatus}</div>
                  <div><span className="font-medium">Transaction ID:</span> {selectedBooking.transactionId}</div>
                  <div><span className="font-medium">Payment Date:</span> {selectedBooking.paymentDate}</div>
                  {selectedBooking.refundAmount !== null && (
                    <div><span className="font-medium">Refund:</span> {rupees(selectedBooking.refundAmount)}</div>
                  )}
                </div>
                {selectedBooking.refund && (
                  <div className="mt-4 p-3 rounded-lg bg-[#FDECEC] text-sm text-[#B42323]">
                    <p className="font-medium">{REFUND_TEXT[selectedBooking.refund.status]}: {rupees(selectedBooking.refund.amount)}</p>
                    <p>{REFUND_REASONS[selectedBooking.refund.reason]}</p>
                    {selectedBooking.refund.status !== 'refund_pending' && (
                      <button
                        onClick={refundPayment}
                        disabled={isCancelling}
                        className="mt-2 px-4 py-2 bg-orange-700 text-white rounded-lg hover:bg-orange-800 transition"
                      >
                        {isCancelling ? 'Processing...' : 'Refund this payment'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {problem && <p role="alert" className="mx-6 mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{problem}</p>}

            <div className="p-6 border-t border-[#E5E7EB] flex justify-end gap-3">
              <button 
                onClick={closeModal}
                className="px-4 py-2 border border-[#E5E7EB] rounded-lg hover:bg-gray-50 transition"
              >
                Close
              </button>
              {['Confirmed', 'Pending'].includes(selectedBooking.status) && <button 
                onClick={handleCancel}
                className="px-4 py-2 bg-orange-700 text-white rounded-lg hover:bg-orange-800 transition"
              >
                Cancel Booking
              </button>}
            </div>
          </div>
        </Dialog>
      )}

      {/* CANCEL CONFIRMATION MODAL */}
      {showCancelConfirm && selectedBooking && (
        <Dialog label="Cancel this booking" onClose={() => setShowCancelConfirm(false)} className="w-[calc(100%-2rem)] max-w-md">
          <div className="bg-white text-gray-800 rounded-2xl shadow-2xl max-w-md">
            <div className="p-6 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-[#0A3D2E]">Cancel Booking</h2>
                  <p className="text-sm text-gray-600">This action cannot be undone</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to cancel this booking? This will:
              </p>
              <ul className="text-sm text-gray-600 space-y-2 mb-6">
                <li>• Send a cancellation email to the customer</li>
                <li>• Mark the booking as cancelled</li>
                <li>• Make the dates available for new bookings</li>
              </ul>

              {selectedBooking.isPaid ? (
                <fieldset className="text-sm text-gray-700 space-y-2 mb-6">
                  <legend className="font-medium mb-2">Refund through Razorpay</legend>
                  {[
                    ['policy', `Follow the cancellation policy (${selectedBooking.refundPercent}%)`, selectedBooking.refundPercent],
                    ['full', 'Full refund', 100],
                    ['none', 'No refund', 0],
                  ].map(([value, label, percent]) => (
                    <label key={value} className="flex items-center gap-2">
                      <input type="radio" name="refund" checked={refundChoice === value} onChange={() => setRefundChoice(value)} />
                      {label}: {rupees((selectedBooking.paidAmount * percent) / 100)}
                    </label>
                  ))}
                  <p className="text-gray-500">Peak-season rules also apply during Onam and Vishu. Check those dates yourself.</p>
                </fieldset>
              ) : (
                <p className="text-sm text-gray-700 mb-6">This booking has not been paid, so there is nothing to refund.</p>
              )}

              <div className="bg-[#FFFBE6] rounded-lg p-4 mb-6">
                <h3 className="font-medium text-[#594B00] mb-2">Booking Summary</h3>
                <div className="text-sm text-[#594B00]">
                  <div><strong>Customer:</strong> {selectedBooking.name}</div>
                  <div><strong>Room:</strong> {selectedBooking.room_name || selectedBooking.room}</div>
                  <div><strong>Dates:</strong> {selectedBooking.date}</div>
                  <div><strong>Amount:</strong> {selectedBooking.amount}</div>
                </div>
              </div>
            </div>

            {problem && <p role="alert" className="mx-6 mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{problem}</p>}

            <div className="p-6 border-t border-[#E5E7EB] flex justify-end gap-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="px-4 py-2 border border-[#E5E7EB] rounded-lg hover:bg-gray-50 transition"
              >
                Keep Booking
              </button>
              <button
                onClick={confirmCancel}
                className="px-4 py-2 bg-orange-700 text-white rounded-lg hover:bg-orange-800 transition"
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {/* INLINE STYLES */}
      <style>{`
        .filter-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #F9FAFB;
          border: 1px solid #E5E7EB;
          padding: 10px 16px;
          border-radius: 12px;
          position: relative;
        }

        .filter-input {
          background: transparent;
          outline: none;
          font-size: 14px;
          color: #0A3D2E;
          width: 100%;
        }

        .icon {
          color: #6B7280;
        }
      `}</style>
    </div>
  );
};

export default BookingsPage;