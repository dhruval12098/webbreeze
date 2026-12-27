"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, LogIn, LogOut, Users, X } from "lucide-react";
import { CHECK_IN_TIME, CHECK_OUT_TIME, GST_PERCENT, MAX_GUESTS, MAX_NIGHTS, daysBetween, priceFor, rupees, todayInIndia } from "@/app/lib/booking-rules";
import { CalendarWindow, useBookedNights } from "../home/Calendar";
import Dialog from "@/components/common/Dialog";
import FadingPhotos from "@/components/common/FadingPhotos";
import Photo from "@/components/common/Photo";
import { PauseButton, useSlideshow } from "@/components/common/slideshow";
import PhotoSlider from "./PhotoSlider";
import styles from "./RoomView.module.css";

const heading = { fontFamily: "Playfair Display", color: "#594B00" };
const text = { fontFamily: "Plus Jakarta Sans", color: "#594B00" };
const LIGHT_GREEN = "bg-[#E8F1E3]"; // the lightest shade of the brand green, behind the icons

const AmenityIcon = ({ url }) =>
  url ? (
    <Photo src={url} width={24} height={24} className="w-6 h-6 !object-contain" />
  ) : (
    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
      <span className="text-xs text-gray-500">★</span>
    </div>
  );

const Pictures = ({ images, onOpen, show: { index, setIndex: onPick, playing, toggle } }) => (
  <div className={styles.pictures}>
    <div className={`${styles.picture} ${styles.main}`}>
      <FadingPhotos images={images} index={index} sizes="(min-width: 1024px) 820px, 100vw" alt="Room at Breeze & Grains" fade="duration-700" />
      {images.length > 1 && <PauseButton playing={playing} toggle={toggle} what="the pictures" className="absolute bottom-3 right-3" />}
    </div>
    {images.slice(1, 2).map((img) => (
      <button key={img} type="button" aria-label="Show picture 2" className={`${styles.picture} cursor-pointer hover:opacity-80 active:opacity-80 transition-opacity`} onClick={() => onPick(1)}>
        <Photo src={img} sizes="(min-width: 1024px) 400px, 50vw" />
      </button>
    ))}
    {images[2] && (
      <button type="button" aria-haspopup="dialog" aria-label={`See all ${images.length} pictures`} className={`${styles.picture} ${styles.more}`} onClick={onOpen}>
        <Photo src={images[2]} sizes="(min-width: 1024px) 400px, 50vw" />
        {images.length > 3 && <span>+{images.length - 3}</span>}
      </button>
    )}
  </div>
);

// The title, three words to a line
const threeByThree = (title) => title.trim().match(/(?:\S+\s*){1,3}/g) || [];

const RULES = [
  [Users, "Guests", `Up to ${MAX_GUESTS}`],
  [LogIn, "Check-in", `From ${CHECK_IN_TIME}`],
  [LogOut, "Check-out", `By ${CHECK_OUT_TIME}`],
];

const Facts = ({ room }) => (
  <div>
    <h1 className={styles.title}>{threeByThree(room.title).map((line) => <span key={line}>{line} </span>)}</h1>
    <p className={styles.lead}>{room.description}</p>
    <dl className={styles.rules}>
      {RULES.map(([Icon, name, value]) => (
        <div key={name}>
          <Icon size={20} strokeWidth={1.5} aria-hidden />
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const inShort = (date) => date.split("-").reverse().join("/");
const never = () => () => {};

// Without dates it tells about tonight, with dates about the whole stay
const availability = ({ nights, failed }, from, to) => {
  if (failed) return ["unknown", "Not known"];
  if (!nights || !from) return ["unknown", "Checking…"];
  return nights.some((night) => night === from || (to && night > from && night < to)) ? ["booked", "Booked"] : ["free", "Available"];
};

const Day = ({ name, date, onClick }) => (
  <button type="button" aria-haspopup="dialog" onClick={onClick}>
    <span>{name}</span>
    <span className={date ? styles.chosen : undefined}>{date ? inShort(date) : "Add date"}</span>
  </button>
);

const BookingCard = ({ roomId, price, onBook }) => {
  const today = useSyncExternalStore(never, todayInIndia, () => ""); // the page is built ahead of time, so only the browser knows the day
  const booked = useBookedNights(roomId);
  const [arrival, setArrival] = useState(null);
  const [departure, setDeparture] = useState(null);
  const [open, setOpen] = useState(false);
  const [state, words] = availability(booked, arrival || today, departure);
  const leaving = arrival && !departure; // the next day chosen is the day of departure

  // The first day is the arrival, a later one the departure. After that, a new choice starts again.
  const choose = (date) => {
    if (leaving && date > arrival) {
      setDeparture(date);
      setOpen(false);
    } else {
      setArrival(date);
      setDeparture(null);
    }
  };
  const clear = () => {
    setArrival(null);
    setDeparture(null);
  };

  const nights = departure ? daysBetween(arrival, departure) : 0;
  const cost = priceFor(price, nights);

  return (
    <aside className={styles.card} aria-label="Book your stay">
      <div className={styles.top}>
        {price > 0 && (
          <p className={styles.price}>
            ₹{price.toLocaleString("en-IN")}<span> / per day</span>
          </p>
        )}
        <p role="status" data-state={state} className={styles.state}>{words}{state !== "unknown" && !arrival && " today"}</p>
      </div>

      <div className={styles.days}>
        <Day name="Check-in" date={arrival} onClick={() => setOpen(true)} />
        <Day name="Check-out" date={departure} onClick={() => setOpen(true)} />
      </div>

      <button type="button" className={styles.book} onClick={() => onBook(arrival, departure)}>Book now</button>

      {nights > MAX_NIGHTS ? (
        <p className={styles.small}>Online bookings are for up to {MAX_NIGHTS} nights. Please contact us for longer stays.</p>
      ) : nights > 0 && price > 0 ? (
        <dl className={styles.cost}>
          <div><dt>₹{price.toLocaleString("en-IN")} × {nights} {nights === 1 ? "night" : "nights"}</dt><dd>{rupees(cost.room)}</dd></div>
          <div><dt>GST ({GST_PERCENT}%)</dt><dd>{rupees(cost.gst)}</dd></div>
          <div><dt>Total</dt><dd>{rupees(cost.total)}</dd></div>
        </dl>
      ) : (
        <p className={styles.small}>You can also choose your dates in the next step.</p>
      )}

      {open && (
        <CalendarWindow label="Check-in and check-out dates" arrival={leaving ? arrival : undefined} both={{ from: arrival, to: departure }} roomId={roomId} onDateSelect={choose} onClose={() => setOpen(false)}>
          <div className={styles.hint}>
            <p role="status">{leaving ? "Now choose your check-out date" : arrival ? "Choose a day to start again" : "Choose your check-in date"}</p>
            {arrival && <button type="button" onClick={clear}>Clear dates</button>}
          </div>
        </CalendarWindow>
      )}
    </aside>
  );
};

const Amenities = ({ amenities, onOpen }) => (
  <section className={styles.part}>
    <h2>Amenities</h2>
    <div className={styles.amenities}>
      {amenities.map((amenity) => (
        <button key={amenity.id} type="button" aria-haspopup="dialog" onClick={() => onOpen(amenity)}>
          <span className={styles.icon}><AmenityIcon url={amenity.icon_url} /></span>
          {amenity.title}
        </button>
      ))}
    </div>
  </section>
);

const DOCS = [["Privacy Policy", "/privacy"], ["Terms & Conditions", "/terms"], ["Cancellation Policy", "/cancellation"]];

const Docs = () => (
  <nav aria-labelledby="policies" className={styles.part}>
    <h2 id="policies">Policies</h2>
    <div className={styles.docs}>
      {DOCS.map(([name, href]) => (
        <Link key={href} href={href} prefetch={false}>
          {name}
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      ))}
    </div>
  </nav>
);

const AmenityWindow = ({ amenity, onClose }) => (
  <Dialog label={amenity.title} onClose={onClose} className="w-[calc(100%-2rem)] max-w-md">
    <div className="bg-white rounded-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
      <div className="flex justify-between items-center p-4 text-white bg-[#1F4D00]">
        <h3 className="text-xl font-semibold" style={{ fontFamily: heading.fontFamily }}>
          Amenity Details
        </h3>
        <button type="button" aria-label="Close" onClick={onClose} className="text-white/80 hover:text-white">
          <X size={24} aria-hidden />
        </button>
      </div>

      <div className="p-6 flex-grow overflow-y-auto">
        <div className="flex flex-col items-center mb-6">
          <div className={`w-24 h-24 ${LIGHT_GREEN} rounded-full flex items-center justify-center mb-4`}>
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
  const [openAmenity, setOpenAmenity] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const images = room ? [1, 2, 3, 4, 5].map((n) => room[`image${n}_url`]).filter(Boolean) : [];
  const show = useSlideshow(images.length, 3000);

  // The booking page takes the room chosen on this visit, not one from earlier
  useEffect(() => sessionStorage.removeItem("selectedRoom"), []);

  if (!room) {
    return (
      <div className="section min-h-[50vh] flex items-center justify-center" style={text}>
        The room cannot be booked online at the moment. Please contact us.
      </div>
    );
  }

  const book = (checkInDate, checkOutDate) => {
    const { id, title, price, label, description } = room;
    sessionStorage.setItem("selectedRoom", JSON.stringify({ id, title, price, label, description }));
    if (checkInDate) {
      const saved = JSON.parse(sessionStorage.getItem("bookingData") || "{}");
      sessionStorage.setItem("bookingData", JSON.stringify({ ...saved, checkInDate, checkOutDate }));
    }
    router.push("/booking");
  };

  return (
    <div className="section pt-6 md:pt-8">
      <div className={styles.page}>
        {images.length > 0 && <Pictures images={images} show={show} onOpen={() => setShowAll(true)} />}
        <Facts room={room} />
        <BookingCard roomId={room.id} price={room.price} onBook={book} />
        <div className={styles.rest}>
          <Amenities amenities={amenities} onOpen={setOpenAmenity} />
          <Docs />
        </div>
      </div>
      {showAll && <PhotoSlider images={images} start={2} onClose={() => setShowAll(false)} />}
      {openAmenity && <AmenityWindow amenity={openAmenity} onClose={() => setOpenAmenity(null)} />}
    </div>
  );
}
