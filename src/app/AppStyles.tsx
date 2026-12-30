/**
 * The app's stylesheet (Tailwind and the design system). The root layout doesn't import it, so the public
 * website never downloads it: every app segment's layout re-exports this (tests/unit/marketing-site.test.ts).
 */
import "@/styles.css";
import "@/styles/type-scale.css";
import "@/styles/making.css";
import "@/styles/phone-app.css";

export default function AppStyles({ children }: { children: React.ReactNode }) {
  return children;
}
