"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Calendar, X } from "lucide-react";
import { CalendarWindow } from "../home/Calendar";
import Dialog from "@/components/common/Dialog";
import FadingPhotos from "@/components/common/FadingPhotos";
import Photo from "@/components/common/Photo";
import { PauseButton, useSlideshow } from "@/components/common/slideshow";

const heading = { fontFamily: "Playfair Display", color: "#594B00" };
const text = { fontFamily: "Plus Jakarta Sans", color: "#594B00" };

const AmenityIcon = ({ url }) =>
  url ? (
    <Photo src={url} width={32} height={32} className="w-8 h-8 !object-contain" />
  ) : (
    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
      <span className="text-xs text-gray-500">★</span>
    </div>
  );

// The page has one arrangement for phones and one for wide screens. Both are made of these parts.
const Pictures = ({ images, show: { index, setIndex: onPick, playing, toggle } }) => (
  <div className="border rounded-2xl p-4">
    {images.length > 0 && (
      <div className="w-full h-80 rounded-xl relative overflow-hidden">
        <FadingPhotos images={images} index={index} sizes="(min-width: 768px) 50vw, 100vw" alt="Room at Breeze & Grains" fade="duration-700" />
        {images.length > 1 && <PauseButton playing={playing} toggle={toggle} what="the pictures" className="absolute bottom-3 right-3" />}
      </div>
    )}
    <div className="grid grid-cols-3 gap-4 mt-4">
      {images.slice(1, 4).map((img, i) => (
        <button
          key={img}
          type="button"
          aria-label={`Show picture ${i + 2}`}
          className="h-28 rounded-xl relative overflow-hidden cursor-pointer hover:opacity-80 active:opacity-80 transition-opacity"
          onClick={() => onPick(i + 1)}
        >
          <Photo src={img} sizes="(min-width: 768px) 16vw, 33vw" />
        </button>
      ))}
    </div>
  </div>
);

const Facts = ({ room, className }) => (
  <>
    <h1 className={`${className} italic`} style={heading}>{room.title}</h1>
    <p className="text-sm mt-3 leading-relaxed" style={text}>{room.description}</p>
    <div className="flex items-center gap-3 mt-6">
      {room.price > 0 && <p className="text-3xl font-bold" style={{ color: "#594B00" }}>₹{room.price.toLocaleString("en-IN")}/-</p>}
      {room.label && <span className="px-3 py-1 bg-[#594B00] text-white text-xs rounded-full">{room.label}</span>}
    </div>
  </>
);

const PaymentNote = () => (
  <div className="mt-6 p-4 bg-[#FFFBE6] rounded-lg border border-[#594B00]/30">
    <p className="text-xs text-[#173A00] font-sans text-center" style={{ fontFamily: "Plus Jakarta Sans" }}>
      <strong>Note:</strong><br />
      • In case of payment issues, connect to the owner with payment screenshot or call them<br />
      • If payment stops and you&apos;re back to steps, complete payment from the profile page
    </p>
  </div>
);

const Buttons = ({ onCalendar, onBook }) => (
  <div className="mt-7 w-full md:w-[340px] space-y-4">
    <button
      className="w-full bg-[#594B00] text-white py-4 rounded-full flex justify-between items-center px-6 text-sm"
      style={{ fontFamily: "Plus Jakarta Sans" }}
      onClick={onCalendar}
    >
      CHECK AVAILABILITY
      <div className="w-8 h-8 bg-white text-[#594B00] rounded-full flex items-center justify-center">
        <Calendar className="w-4 h-4" />
      </div>
    </button>
    <button
      className="w-full border border-[#594B00] text-[#594B00] py-4 rounded-full flex justify-between items-center px-6 text-sm bg-transparent hover:bg-[#F9F6F0] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
      style={{ fontFamily: "Plus Jakarta Sans" }}
      onClick={onBook}
    >
      BOOK NOW
      <div className="w-8 h-8 bg-[#594B00] text-white rounded-full flex items-center justify-center">
        <ArrowUpRight className="w-4 h-4" />
      </div>
    </button>
  </div>
);

const Amenities = ({ amenities, onOpen, className, gap, circle }) => (
  <div className={`border rounded-2xl bg-white overflow-hidden ${className}`}>
    <h2 className="text-xl font-semibold border-b p-4 italic" style={{ ...heading, backgroundColor: "#FFFBE6" }}>
      Amenities
    </h2>
    <div className="p-5 flex-1 overflow-auto">
      <div className={`grid grid-cols-4 ${gap}`}>
        {amenities.map((amenity) => (
          <button key={amenity.id} type="button" aria-haspopup="dialog" className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => onOpen(amenity)}>
            <div className={`${circle} bg-[#FFFBE6] rounded-full flex items-center justify-center`}>
              <AmenityIcon url={amenity.icon_url} />
            </div>
            <span className="text-xs mt-2 text-center" style={text}>{amenity.title}</span>
          </button>
        ))}
      </div>
    </div>
  </div>
);

const DOCS = [["PRIVACY POLICY", "/privacy"], ["TERMS & CONDITIONS", "/terms"], ["CANCELLATION POLICY", "/cancellation"]];

const Docs = ({ className = "" }) => (
  <div className={`border rounded-2xl overflow-hidden ${className}`}>
    <h2 className="text-xl font-semibold border-b p-4 italic" style={heading}>
      Docs
    </h2>
    <div className="divide-y flex-1 overflow-auto" style={{ fontFamily: "Plus Jakarta Sans" }}>
      {DOCS.map(([name, href]) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          className="p-4 flex justify-between items-center hover:bg-gray-50 active:bg-gray-50 transition-colors"
          style={{ color: "#173A00" }}
        >
          {name}
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      ))}
    </div>
  </div>
);

const AmenityWindow = ({ amenity, onClose }) => (
  <Dialog label={amenity.title} onClose={onClose} className="w-[calc(100%-2rem)] max-w-md">
    <div className="bg-white rounded-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
      <div className="flex justify-between items-center border-b p-4" style={{ backgroundColor: "#FFFBE6" }}>
        <h3 className="text-xl font-semibold" style={heading}>
          Amenity Details
        </h3>
        <button type="button" aria-label="Close" onClick={onClose} className="text-gray-600 hover:text-gray-800">
          <X size={24} aria-hidden />
        </button>
      </div>

      <div className="p-6 flex-grow overflow-y-auto">
        <div className="flex flex-col items-center mb-6">
          <div className="w-24 h-24 bg-[#FFFBE6] rounded-full flex items-center justify-center mb-4">
            <AmenityIcon url={amenity.icon_url} />
          </div>
          <h4 className="text-2xl font-semibold text-center" style={{ color: "#594B00" }}>
            {amenity.title}
          </h4>
        </div>
        <p className="text-gray-700 leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans" }}>
          {amenity.description}
        </p>
      </div>

      <div className="p-4 border-t">
        <button
          onClick={onClose}
          className="w-full py-3 bg-[#594B00] text-white rounded-full font-medium"
          style={{ fontFamily: "Plus Jakarta Sans" }}
        >
          Close
        </button>
      </div>
    </div>
  </Dialog>
);

export default function RoomView({ room, amenities }) {
  const router = useRouter();
  const [showCalendar, setShowCalendar] = useState(false);
  const [openAmenity, setOpenAmenity] = useState(null);

  const images = room ? [1, 2, 3, 4, 5].map((n) => room[`image${n}_url`]).filter(Boolean) : [];
  const show = useSlideshow(images.length, 3000);

  // The booking page takes the room chosen on this visit, not one from earlier
  useEffect(() => sessionStorage.removeItem("selectedRoom"), []);

  if (!room) {
    return (
      <div className="w-[98%] mx-auto rounded-3xl bg-white min-h-screen px-4 py-12 flex items-center justify-center" style={text}>
        The room cannot be booked online at the moment. Please contact us.
      </div>
    );
  }

  const book = () => {
    const { id, title, price, label, description } = room;
    sessionStorage.setItem("selectedRoom", JSON.stringify({ id, title, price, label, description }));
    router.push("/booking");
  };
  const pictures = <Pictures images={images} show={show} />;
  const buttons = <Buttons onCalendar={() => setShowCalendar(true)} onBook={book} />;

  return (
    <>
      <div className="w-[98%] mx-auto rounded-3xl bg-white min-h-screen px-4 md:px-8 lg:px-12 py-12">
        {/* WIDE SCREENS */}
        <div className="hidden md:grid md:grid-cols-2 gap-14 items-stretch">
          <div className="flex flex-col">
            <Facts room={room} className="text-4xl md:text-5xl" />
            {buttons}
            <PaymentNote />
            <Amenities amenities={amenities} onOpen={setOpenAmenity} className="mt-10 flex flex-col flex-1" gap="gap-6" circle="w-16 h-16" />
          </div>
          <div className="flex flex-col">
            {pictures}
            <Docs className="mt-8 flex flex-col flex-1" />
          </div>
        </div>

        {/* PHONES */}
        <div className="md:hidden space-y-8">
          {pictures}
          <div>
            <Facts room={room} className="text-4xl" />
            <PaymentNote />
            {buttons}
          </div>
          <Amenities amenities={amenities} onOpen={setOpenAmenity} className="" gap="gap-4" circle="w-14 h-14" />
          <Docs />
        </div>
      </div>

      {openAmenity && <AmenityWindow amenity={openAmenity} onClose={() => setOpenAmenity(null)} />}

      {showCalendar && <CalendarWindow label="Days when the room is free" roomId={room.id} onDateSelect={() => setShowCalendar(false)} onClose={() => setShowCalendar(false)} />}
    </>
  );
}
