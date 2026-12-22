import {
  AE,
  AU,
  CA,
  DE,
  ES,
  FR,
  GB,
  IE,
  IN,
  IT,
  JP,
  KR,
  NL,
  NZ,
  PK,
  QA,
  SA,
  SG,
  TW,
  US,
} from "country-flag-icons/react/1x1";

const FLAGS = { AE, AU, CA, DE, ES, FR, GB, IE, IN, IT, JP, KR, NL, NZ, PK, QA, SA, SG, TW, US };

/** A small round flag for the country pages. */
export function LanguageFlag({ country }: { country: string }) {
  const F = FLAGS[country as keyof typeof FLAGS];
  return (
    <span className="sl-flag" aria-hidden="true">
      {F && <F preserveAspectRatio="xMidYMid slice" />}
    </span>
  );
}
