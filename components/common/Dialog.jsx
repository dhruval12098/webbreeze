'use client';

import { useLayoutEffect, useRef } from 'react';

// A window over the page. The browser's own <dialog> keeps the keyboard inside it, closes on Escape,
// and gives the focus back to the button that opened it. Render it only while it is open.
export default function Dialog({ label, onClose, className = '', children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    // A click beside the window closes it; with the keyboard, Escape does.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label={label}
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto bg-transparent text-inherit backdrop:bg-black/30 backdrop:backdrop-blur-sm ${className}`}
      {...props}
    >
      {children}
    </dialog>
  );
}
