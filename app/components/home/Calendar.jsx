"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Dialog from "@/components/common/Dialog";
import { todayInIndia } from "@/app/lib/booking-rules";

const toDate = (year, month, day) => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
const inWords = (date) => new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const nextDay = (date) => new Date(Date.parse(date) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

// The arrow keys move between the days that can be chosen
const moveFocus = (e) => {
  const step = STEPS[e.key];
  if (!step) return;
  e.preventDefault();
  const days = [...e.currentTarget.querySelectorAll("button")];
  let i = days.indexOf(e.target) + step;
  while (days[i]?.disabled) i += Math.sign(step);
  days[i]?.focus();
};

// The nights that are taken, as dates in order. `nights` is null until they are known.
export const useBookedNights = (roomId) => {
  const [answer, setAnswer] = useState({ nights: null, failed: false });

  useEffect(() => {
    fetch(`/api/bookings/availability${roomId ? `?room_id=${roomId}` : ""}`)
      .then((response) => response.json())
      .then(({ success, data }) => {
        if (!success) throw new Error("no answer");
        const nights = new Set();
        for (const stay of data) {
          for (let d = stay.check_in_date; d < stay.check_out_date; d = nextDay(d)) nights.add(d);
        }
        setAnswer({ nights: [...nights].sort(), failed: false });
      })
      .catch((error) => {
        console.error("Error fetching booked dates:", error);
        setAnswer({ nights: null, failed: true });
      });
  }, [roomId]);

  return answer;
};

// `arrival` is given when choosing the day of departure. Then the stay cannot go past the next booked night,
// but it may end on the day the next guests arrive. With `both`, one calendar takes the two days: an earlier day
// than `arrival` can be chosen as the new arrival, and the days of the stay are marked.
const Calendar = ({ selectedDate, onDateSelect, roomId, arrival, both }) => {
  const today = todayInIndia();
  const [month, setMonth] = useState((selectedDate || both?.from || arrival || today).slice(0, 7));
  const { nights, failed } = useBookedNights(roomId);
  const bookedNights = nights || [];

  const [year, monthNumber] = month.split("-").map(Number);
  const lastDeparture = arrival && bookedNights.find((night) => night > arrival);
  const stateOf = (date) => {
    if (arrival && date <= arrival && !both) return "past";
    if (arrival && lastDeparture && date > arrival && date <= lastDeparture) return "free";
    if (date < today) return "past";
    if (bookedNights.includes(date)) return "booked";
    return lastDeparture && date > arrival ? "beyond" : "free";
  };
  const turn = (by) => setMonth(toDate(year, monthNumber - 1 + by, 1).slice(0, 7));

  return (
    <div className="w-full p-2 sm:p-4 bg-white text-gray-900 rounded-2xl shadow-lg border border-gray-100">
      <div className="flex justify-between items-center mb-4 pr-10">
        <button type="button" aria-label="Previous month" onClick={() => turn(-1)} disabled={month <= today.slice(0, 7)} className="p-1 text-gray-600 hover:text-black disabled:opacity-30 transition">
          <ChevronLeft size={20} aria-hidden />
        </button>
        <h2 className="text-lg font-semibold tracking-wide" aria-live="polite">
          {new Date(`${month}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}
        </h2>
        <button type="button" aria-label="Next month" onClick={() => turn(1)} className="p-1 text-gray-600 hover:text-black transition">
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs text-gray-900 mb-2" aria-hidden>
        {WEEKDAYS.map((name) => <span key={name}>{name}</span>)}
      </div>

      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only adds arrow keys to the buttons inside */}
      <div className="grid grid-cols-7 gap-2" onKeyDown={moveFocus}>
        {Array.from({ length: new Date(`${month}-01`).getUTCDay() }, (_, i) => <span key={`empty-${i}`} />)}
        {Array.from({ length: new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() }, (_, i) => {
          const date = toDate(year, monthNumber - 1, i + 1);
          const state = stateOf(date);
          const chosen = selectedDate === date || both?.from === date || both?.to === date;
          const within = both?.to && date > both.from && date < both.to;
          return (
            <button
              key={date}
              type="button"
              onClick={() => onDateSelect?.(date)}
              disabled={state !== "free"}
              aria-pressed={chosen}
              aria-label={inWords(date) + (state === "booked" ? ", booked" : "")}
              className={`flex items-center justify-center h-10 rounded-full text-sm transition-all ${
                chosen ? "bg-black text-white shadow-md" : within ? "bg-[#E8F1E3] text-gray-900 cursor-pointer" : state === "free" ? "text-gray-800 hover:bg-gray-100 cursor-pointer" : "text-gray-400 cursor-not-allowed"
              }`}
            >
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${state === "booked" ? "bg-red-600 text-white line-through shadow" : ""}`}>
                {i + 1}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-gray-600 text-center" role="status">
        {failed
          ? "The booked days could not be loaded. We check your dates again when you book."
          : lastDeparture
            ? `The room is booked from ${inWords(lastDeparture)}, so that is your last possible check-out day.`
            : "Days in red are booked."}
      </p>
    </div>
  );
};

export const CalendarWindow = ({ label, onClose, children, ...calendar }) => (
  <Dialog label={label} onClose={onClose} className="w-[calc(100%-1.5rem)] max-w-sm">
    <div className="relative">
      <Calendar {...calendar} />
      {children}
      <button type="button" aria-label="Close the calendar" onClick={onClose} className="absolute top-3 right-3 sm:top-5 p-1 text-gray-600 hover:text-black">
        <X size={20} aria-hidden />
      </button>
    </div>
  </Dialog>
);

export default Calendar;
