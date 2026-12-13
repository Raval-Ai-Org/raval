import { AE, AU, CA, DE, FR, GB, IT, JP, KR, SA, TW, US } from "country-flag-icons/react/1x1";

const FLAGS = { AE, AU, CA, DE, FR, GB, IT, JP, KR, SA, TW, US };

/** A small round flag for the country pages. */
export function LanguageFlag({ country }: { country: string }) {
  const F = FLAGS[country as keyof typeof FLAGS];
  return (
    <span className="sl-flag" aria-hidden="true">
      {F && <F preserveAspectRatio="xMidYMid slice" />}
    </span>
  );
}
