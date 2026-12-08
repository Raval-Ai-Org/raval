import { OpeningPill } from "@/components/ui/page-loader";

// The app shell stays on screen; only a small pill shows while a route's
// window downloads.
export default function WorkspaceRouteLoading() {
  return <OpeningPill label="Opening…" />;
}
