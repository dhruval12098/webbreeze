"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// A popover, so that it is also visible over an open window
const showOnTop = (element) => {
  if (element && !element.matches(":popover-open")) element.showPopover();
};

// A short notice in the corner. Use: const { toast, showToast } = useToast(); put {toast} in the page.
export default function useToast() {
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setNotice({ message, type });
    timer.current = setTimeout(() => setNotice(null), type === "success" ? 3000 : 6000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const toast = notice && (
    <div
      key={notice.message}
      popover="manual"
      ref={showOnTop}
      role={notice.type === "success" ? "status" : "alert"}
      className={`fixed inset-auto top-4 right-4 m-0 border-0 px-6 py-3 rounded-lg shadow-lg z-50 text-white ${notice.type === "success" ? "bg-green-700" : "bg-red-600"}`}
    >
      {notice.message}
    </div>
  );
  return { toast, showToast };
}
