// Static reference data only. Real campaigns always come from the backend
// (`/api/campaigns`) and are created by registered, approved organizations —
// there is no sample/dummy campaign data baked into the frontend anymore.

export const categories = ["All", "Education", "Health", "Disaster Relief", "Environment", "Community", "Other"];

// Illustrative platform-wide stats shown on the marketing homepage.
export const stats = [
  { label: "Campaigns funded",  value: "1,240+" },
  { label: "Total raised (NPR)", value: "Rs 4.8 Cr" },
  { label: "Lives touched",      value: "92,000+" },
  { label: "Districts reached",  value: "65 / 77" },
];
