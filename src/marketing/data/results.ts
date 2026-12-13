/**
 * Figures for the results showcase (ResultsShowcase.tsx).
 *
 * These are EXAMPLE figures that show what Mellox's reports look like. They are not customer results, and the section
 * says so on screen (the "Example data" tag on each card). Keep the tag until these are real, permitted customer numbers.
 */
export const WIN_RATE = 91;

export const ADS = {
  purchases: 892,
  perPurchase: "€38.40",
  spent: "€34,229.10",
  dates: ["Mar 15", "Apr 15", "May 15", "Jun 14", "Jun 29", "Jul 13", "Aug 14"],
};

export const SEARCH = {
  stats: [
    { label: "Total clicks", value: "40k", tone: "a" },
    { label: "Total impressions", value: "455k", tone: "b" },
    { label: "Average CTR", value: "8.8%", tone: "" },
    { label: "Average position", value: "8.3", tone: "" },
  ],
  left: ["2.9k", "1.9k", "966", "0"],
  right: ["30k", "20k", "9.9k", "0"],
  dates: ["01/03", "21/03", "09/04", "29/04", "18/05", "28/05"],
};

export const EMAIL = {
  revenue: 127842.5,
  change: "64.8%",
  rows: [
    { name: "Flows", value: "$102,274", share: "80%", tone: "a" },
    { name: "Campaigns", value: "$25,568", share: "20%", tone: "b" },
  ],
  axis: ["$10K", "$7.5K", "$5K", "$2.5K", "$0"],
  dates: ["Jun 30", "Jul 08", "Jul 16", "Jul 24", "Jul 28"],
};

export const SOCIAL = {
  followers: 56326,
  change: "72.4%",
  axis: ["100k", "75k", "50k", "25k", "0"],
  dates: ["May 01", "May 08", "May 15", "May 22", "May 30"],
};
