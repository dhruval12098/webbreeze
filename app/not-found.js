import AccountCard from "./components/account/AccountCard";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return <AccountCard title="Page not found" text="This page does not exist, or it has moved." />;
}
