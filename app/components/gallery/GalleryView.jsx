"use client";

import { useState } from "react";
import Photo from "@/components/common/Photo";

const Tile = ({ src, className, sizes }) => (
  <div className={`relative overflow-hidden rounded-2xl ${className}`}>
    <Photo src={src} sizes={sizes} />
  </div>
);

const HALF = "(min-width: 768px) 40vw, 80vw", THIRD = "(min-width: 768px) 27vw, 80vw", TWO_THIRDS = "(min-width: 768px) 54vw, 80vw";

// Up to 8 pictures on a wide screen: two large, one wide with two small beside it, then three in a row
const Group = ({ images }) => {
  if (images.length === 1) return <Tile src={images[0]} className="h-72 md:h-96" sizes="80vw" />;

  const few = images.length < 4;
  const lastRow = few ? images.slice(2) : images.slice(5);
  return (
    <div className="w-full space-y-4">
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
        {images.slice(0, 2).map((src) => <Tile key={src} src={src} className="h-72 md:h-96" sizes={HALF} />)}
      </div>
      {!few && (
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          <Tile src={images[2]} className="md:col-span-2 h-[500px]" sizes={TWO_THIRDS} />
          <div className="flex flex-col gap-4">
            {images.slice(3, 5).map((src) => <Tile key={src} src={src} className="h-[240px]" sizes={THIRD} />)}
          </div>
        </div>
      )}
      {lastRow.length > 0 && (
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          {lastRow.map((src) => <Tile key={src} src={src} className="h-[300px]" sizes={THIRD} />)}
        </div>
      )}
    </div>
  );
};

const TABS = [["guest", "Guest"], ["homestay", "Homestay"]];

export default function GalleryView({ gallery }) {
  const [tab, setTab] = useState("guest");
  const images = gallery[tab];
  const groups = Array.from({ length: Math.ceil(images.length / 8) }, (_, i) => images.slice(i * 8, i * 8 + 8));

  return (
    <div className="w-[80%] min-h-screen pt-10 pb-20 flex flex-col items-center mx-auto">
      <h1 className="sr-only">Photo gallery</h1>
      {/* ---- TOGGLE SECTION ---- */}
      <div className="mb-10">
        <div className="inline-flex border border-gray-300 rounded-full">
          {TABS.map(([id, name], i) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-6 py-2 text-sm font-medium transition-colors rounded-full ${i ? "ml-2" : ""}
                ${tab === id ? "bg-black text-white" : "bg-gray-200 text-gray-700"}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {images.length === 0 && (
        <div className="text-center py-10">
          <p>No images available in this gallery</p>
        </div>
      )}

      {/* ---- MOBILE VIEW: one wide, two small, one wide, and again ---- */}
      <div className="w-full md:hidden grid grid-cols-2 gap-4">
        {images.map((src, i) => {
          const small = i % 4 === 1 || i % 4 === 2;
          return <Tile key={src} src={src} className={small ? "aspect-square" : "col-span-2 aspect-[4/3]"} sizes={small ? "40vw" : "80vw"} />;
        })}
      </div>

      {/* ---- DESKTOP VIEW ---- */}
      <div className="hidden md:block w-full space-y-6">
        {groups.map((group) => <Group key={group[0]} images={group} />)}
      </div>
    </div>
  );
}
