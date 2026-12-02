// Lok Sabha seats per state/UT today (fixed on the 1971 census) and 2011 census population.
// Sources: Wikipedia "Lok Sabha" (seats by state) and "List of states and union territories of India by population"
// (2011 census column). Ladakh and Jammu and Kashmir are split as on that page.
// Used by the delimitation chapter of the card game.
window.DELIMITATION_STATES = [
  { name: "Uttar Pradesh", seats: 80, pop2011: 199812341 },
  { name: "Maharashtra", seats: 48, pop2011: 112374333 },
  { name: "Bihar", seats: 40, pop2011: 104099452 },
  { name: "West Bengal", seats: 42, pop2011: 91276115 },
  { name: "Madhya Pradesh", seats: 29, pop2011: 72626809 },
  { name: "Tamil Nadu", seats: 39, pop2011: 72147030 },
  { name: "Rajasthan", seats: 25, pop2011: 68548437 },
  { name: "Karnataka", seats: 28, pop2011: 61095297 },
  { name: "Gujarat", seats: 26, pop2011: 60439692 },
  { name: "Andhra Pradesh", seats: 25, pop2011: 49577103 },
  { name: "Odisha", seats: 21, pop2011: 41974219 },
  { name: "Telangana", seats: 17, pop2011: 35003674 },
  { name: "Kerala", seats: 20, pop2011: 33406061 },
  { name: "Jharkhand", seats: 14, pop2011: 32988134 },
  { name: "Assam", seats: 14, pop2011: 31205576 },
  { name: "Punjab", seats: 13, pop2011: 27743338 },
  { name: "Chhattisgarh", seats: 11, pop2011: 25545198 },
  { name: "Haryana", seats: 10, pop2011: 25351462 },
  { name: "Delhi", seats: 7, pop2011: 16787941, ut: true },
  { name: "Jammu and Kashmir", seats: 5, pop2011: 12267032, ut: true },
  { name: "Uttarakhand", seats: 5, pop2011: 10086292 },
  { name: "Himachal Pradesh", seats: 4, pop2011: 6864602 },
  { name: "Tripura", seats: 2, pop2011: 3673917 },
  { name: "Meghalaya", seats: 2, pop2011: 2966889 },
  { name: "Manipur", seats: 2, pop2011: 2570390 },
  { name: "Nagaland", seats: 1, pop2011: 1978502 },
  { name: "Goa", seats: 2, pop2011: 1458545 },
  { name: "Arunachal Pradesh", seats: 2, pop2011: 1383727 },
  { name: "Puducherry", seats: 1, pop2011: 1247953, ut: true },
  { name: "Mizoram", seats: 1, pop2011: 1097206 },
  { name: "Chandigarh", seats: 1, pop2011: 1055450, ut: true },
  { name: "Sikkim", seats: 1, pop2011: 610577 },
  { name: "Dadra and Nagar Haveli and Daman and Diu", seats: 2, pop2011: 585764, ut: true },
  { name: "Andaman and Nicobar Islands", seats: 1, pop2011: 380581, ut: true },
  { name: "Ladakh", seats: 1, pop2011: 274000, ut: true },
  { name: "Lakshadweep", seats: 1, pop2011: 64473, ut: true },
];

// Groupings for the parliament board game. Each mode lists its groups in order; a group with
// `rest: true` takes every state or UT not named in another group of that mode.
(function () {
  const SOUTH = ["Andhra Pradesh", "Karnataka", "Kerala", "Tamil Nadu", "Telangana", "Puducherry", "Lakshadweep"];
  const NORTHEAST = ["Assam", "Arunachal Pradesh", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Sikkim", "Tripura"];
  const EAST_NO_BIHAR = ["West Bengal", "Odisha", "Jharkhand", ...NORTHEAST, "Andaman and Nicobar Islands"];
  const UPB = ["Uttar Pradesh", "Bihar"];
  window.DELIMITATION_MODES = [
    { id: "ns", label: "South vs the rest", groups: [
      { name: "South", states: SOUTH },
      { name: "Rest of India", rest: true, note: "North, central, west and east" },
    ] },
    { id: "east", label: "East vs the rest", groups: [
      { name: "East", states: ["Bihar", ...EAST_NO_BIHAR] },
      { name: "Rest of India", rest: true },
    ] },
    { id: "three", label: "South vs UP + Bihar vs the rest", groups: [
      { name: "South", states: SOUTH },
      { name: "UP + Bihar", states: UPB },
      { name: "Rest of India", rest: true },
    ] },
    { id: "four", label: "South vs UP + Bihar vs other north vs east", groups: [
      { name: "South", states: SOUTH },
      { name: "UP + Bihar", states: UPB },
      { name: "Other north, central and west", rest: true },
      { name: "East", states: EAST_NO_BIHAR },
    ] },
  ];
})();
