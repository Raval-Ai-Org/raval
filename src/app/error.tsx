"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type ErrorViewType from "./ErrorView";

// The view brings the app stylesheet with it. A direct import here would put it on every page, the website too.
const ErrorView = dynamic(() => import("./ErrorView"));

export default function ErrorBoundary(props: ComponentProps<typeof ErrorViewType>) {
  return <ErrorView {...props} />;
}
