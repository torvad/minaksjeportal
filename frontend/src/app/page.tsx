"use client";
import dynamic from "next/dynamic";

// The dashboard reads window.location.hash and localStorage on first render,
// so it runs in the browser only.
const App = dynamic(() => import("../App"), { ssr: false });

export default function Page() {
  return <App />;
}
