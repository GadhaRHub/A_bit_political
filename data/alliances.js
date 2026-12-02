// Alliance totals and the current Rajya Sabha, entered by hand. Edit freely.

// NDA in Lok Sabha general elections.
// Source: Wikipedia, "National Democratic Alliance", Electoral performance table (fetched 2 December 2026).
// Alliance totals vary between sources because membership changed over time.
window.NDA_LS = [
  { year: 1998, seats: 265, pct: 40.90 },
  { year: 1999, seats: 302, pct: 41.12 },
  { year: 2004, seats: 188, pct: 36.34 },
  { year: 2009, seats: 158, pct: 24.30 },
  { year: 2014, seats: 336, pct: 38.66 },
  { year: 2019, seats: 353, pct: 44.90 },
  { year: 2024, seats: 293, pct: 44.29 },
];

// Party names that count as the Indian National Congress in the results (the continuing party after
// the 1969 and 1978 splits was listed as INC (R) and then INC (Indira)).
window.INC_NAMES = ["Indian National Congress", "Indian National Congress (R)", "Indian National Congress (Indira)"];

// Current party position in the Rajya Sabha.
// Source: Wikipedia, "Rajya Sabha", Party position table (fetched 2 December 2026). The page's
// INDIA bloc header says 64, but its party rows add up to 63; the rows are used here.
window.RAJYA_SABHA_NOW = {
  asOf: "2 December 2026",
  total: 245,
  majority: 123,
  groups: [
    { name: "NDA", label: "Government (NDA)", parties: [
      ["Bharatiya Janata Party", 117], ["All India Anna Dravida Munnetra Kazhagam", 4], ["Janata Dal (United)", 4],
      ["Nationalist Congress Party", 4], ["Telugu Desam Party", 4], ["Shiv Sena", 2], ["Asom Gana Parishad", 1],
      ["Janasena Party", 1], ["National People's Party", 1], ["Pattali Makkal Katchi", 1], ["Rashtriya Lok Dal", 1],
      ["Rashtriya Lok Morcha", 1], ["Republican Party of India (Athawale)", 1], ["Independents", 3], ["Nominated", 7],
    ] },
    { name: "INDIA", label: "Opposition (INDIA)", parties: [
      ["Indian National Congress", 30], ["All India Trinamool Congress", 9], ["Samajwadi Party", 4],
      ["Communist Party of India (Marxist)", 3], ["Jammu & Kashmir National Conference", 3], ["Jharkhand Mukti Morcha", 3],
      ["Rashtriya Janata Dal", 3], ["Communist Party of India", 2], ["Indian Union Muslim League", 2],
      ["Kerala Congress (M)", 1], ["Nationalist Congress Party – Sharadchandra Pawar", 1],
      ["Shiv Sena (Uddhav Balasaheb Thackeray)", 1], ["Independents", 1],
    ] },
    { name: "Others", label: "Others", parties: [
      ["Dravida Munnetra Kazhagam", 8], ["Biju Janata Dal", 5], ["YSR Congress Party", 4], ["Aam Aadmi Party", 3],
      ["Bharat Rashtra Samithi", 3], ["United People's Party Liberal", 2], ["Desiya Murpokku Dravida Kazhagam", 1],
      ["Makkal Needhi Maiam", 1], ["Zoram People's Movement", 1],
    ] },
    { name: "Vacant", label: "Vacant", parties: [["Vacant", 1]] },
  ],
};
