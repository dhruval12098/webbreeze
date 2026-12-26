'use client';

import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { BUSINESS } from '@/app/lib/site';

const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3900.123456789!2d76.3388!3d9.4981!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b082123456789%3A0xabcdef123456789!2sParuvaparamplil+House,+Post,+Chennamkary,+Alappuzha,+Kerala+688501!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin';
const ADDRESS = `${BUSINESS.street}, ${BUSINESS.city}, ${BUSINESS.state} ${BUSINESS.postcode}`;

// Google may set cookies as soon as its map loads, so the map loads only when the visitor asks for it.
export default function MapCard() {
  const [open, setOpen] = useState(false);
  if (open) {
    return <iframe src={EMBED} title={`Map: ${ADDRESS}`} width="100%" height="100%" style={{ border: 0 }} allowFullScreen referrerPolicy="no-referrer-when-downgrade" className="rounded-3xl" />;
  }
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
      <MapPin size={36} aria-hidden />
      <p className="max-w-md">{ADDRESS}</p>
      <button type="button" onClick={() => setOpen(true)} className="px-6 py-3 rounded-full bg-white text-[#173A00] font-medium hover:bg-[#FFFBE6] transition-colors">
        Show the map
      </button>
      <p className="text-sm max-w-md text-white/80">
        The map comes from Google, which may then set cookies. You can also{' '}
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`} target="_blank" rel="noopener noreferrer" className="underline">open it in Google Maps</a>.
      </p>
    </div>
  );
}
