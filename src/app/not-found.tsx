"use client";

import dynamic from "next/dynamic";

// The view brings the app stylesheet with it. A direct import here would put it on every page, the website too.
const NotFoundView = dynamic(() => import("./NotFoundView"));

export default function NotFound() {
  return <NotFoundView />;
}
