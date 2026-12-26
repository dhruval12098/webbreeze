"use client";

import { useEffect } from "react";
import AccountCard, { buttonClass } from "./components/account/AccountCard";

// Shown inside the normal page frame when a page stops working
export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <AccountCard title="Something went wrong" text="Sorry, this page stopped working. Please try again. If you were paying, please check your profile before paying again.">
      <button type="button" onClick={() => reset()} className={buttonClass}>Try again</button>
    </AccountCard>
  );
}
