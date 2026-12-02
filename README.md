# A bit political

A small site about the **CPI** and the **CPI(M)** in India's Lok Sabha, from 1951–52 to 2024, plus a card game that explains the parliamentary system. It has five tabs:

- **Home** (`index.html`): title page.
- **Seats won** (`seats.html`): interactive line chart of seats per election. Hover to compare; click a marker for an election summary, the MPs elected and notable events. Where the two parties' markers overlap, the menu first asks which party you mean.
- **Seats by state** (`states.html`): grid of MPs elected per state and election, for CPI, CPI(M) or both. Hover or tap a cell to see the MPs. Built from the MP lists, counting general-election winners only. States keep their names from the time, except that Orissa is shown as Odisha and "Madras"/"Madras State" are merged.
- **Vote share** (`votes.html`): the same chart for share of the national vote.
- **Delimitation** (`delimitation.html`), as of 2 December 2026, in three sub-tabs:
  - *Theory*: what delimitation is, the 1976 freeze and its extension, the 2026 bills, and the debate.
  - *The game*: draw-the-lines, the parliament game, the state-by-state seat table and three check-yourself questions, with their own revision cards.
  - *Seats per state*: every state's and UT's seats today and after delimitation, under the 2026 bill (+50%, 824 seats) or shared by 2011 population (an illustration). Sort by seats, seats added or % increase; hover a state for its share of the house and people per MP.
- **How Parliament works** (`learn.html`): the card game, described below.

## How Parliament works (card game)

`learn.html` is a short card game, linked from the tab bar, that explains India's parliamentary system:

- **Seven chapters**: your vote, forming a government (with a build-a-majority mini-game using the real 2024 results), who's who, the Lok Sabha, the Rajya Sabha, how a law is made, and holding the government to account. Read cards, flip cards, quizzes, an ordering puzzle, and a "Lok Sabha, Rajya Sabha, or both?" sorting game with a side-by-side comparison of the two houses.
- **Revision cards**: each finished chapter unlocks five flip cards in a side panel (below the game on phones).
- **Final test**: unlocked after all seven chapters. 15 new, harder questions, with answers and explanations shown at the end.
The delimitation activities (draw the lines, the parliament game, share the seats) live on the Delimitation tab, using the same game engine in single-chapter mode (`<body data-chapter="delimitation">`), so this page stays about how Parliament works.

Parliament game groupings: South (Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana) vs the rest; Northeast, the Seven Sisters (Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Tripura), vs the rest; South vs UP + Bihar vs the rest; South vs UP + Bihar vs Northeast vs the rest.

Progress is saved in the browser. All content is in `data/learn.js` (card types are explained at the top); state seats, 2011 populations and the region groupings are in `data/delimitation.js`. The "by 2011 population" split is this site's own illustration (largest remainder, at least one seat per state/UT), not an official proposal.

## Run it

It is a static site with no build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Live site

https://gadharhub.github.io/A_bit_political/ (GitHub Pages, served from the repository root of the default branch).

## Files

| File | Purpose |
|---|---|
| `index.html` | Home page |
| `nav.js` | The shared tab bar: add or rename tabs here |
| `seats.html`, `votes.html`, `app.js` | The two line charts (one engine; `data-metric` picks seats or vote share) |
| `states.html`, `states.js`, `states.css` | The seats-by-state grid |
| `delimitation.html`, `delim.js`, `delim.css` | The Delimitation tab (theory, game and seats per state) |
| `style.css` | Shared styles |
| `data/lok_sabha.js` | Seats, votes and vote share per election, generated from Wikipedia |
| `data/mps.js` | MPs per party and Lok Sabha, generated from Wikipedia |
| `learn.html`, `learn.css`, `learn.js` | The card game page and engine |
| `data/learn.js` | The card game's chapters, revision cards and final test |
| `data/delimitation.js` | Seats per state/UT, 2011 census populations, the region groupings for the parliament game, and the seat rules (bill and by-population) used by both the game and the Delimitation tab |
| `data/details.js` | Notable events per party and year, hand-written from Wikipedia, each citing its source page |
| `scripts/extract_lok_sabha.py` | Regenerates `data/lok_sabha.js` from Wikipedia wikitext |
| `scripts/extract_mps.py` | Regenerates `data/mps.js` from the rendered "List of members of the Nth Lok Sabha" pages (needs `beautifulsoup4` and `lxml`) |

## Data source

Wikipedia: [Electoral history of the CPI](https://en.wikipedia.org/wiki/Electoral_history_of_the_Communist_Party_of_India) and [Electoral history of the CPI(M)](https://en.wikipedia.org/wiki/Electoral_history_of_the_Communist_Party_of_India_(Marxist)), which cite Election Commission of India reports. MPs come from the "List of members of the Nth Lok Sabha" pages (for example [the 14th](https://en.wikipedia.org/wiki/List_of_members_of_the_14th_Lok_Sabha)). Both data files can be edited by hand.

Notable events were written by hand from the parties' Wikipedia pages, the pages for each general election, and the pages on the United Front, UPA, Third Front, Indrajit Gupta and Somnath Chatterjee. Each event names the page it came from. Two years have no events yet: CPI 1998 and CPI(M) 1984.

### Known gaps in the MP lists

For 28 of the 33 elections, the MP list matches the party's official seat total exactly. In five it does not, because the Wikipedia member list itself differs. The site shows a note on these:

| Election | Party | Listed | Official |
|---|---|---|---|
| 1951–52 | CPI | 17 | 16 |
| 1971 | CPI(M) | 24 | 25 |
| 1991 | CPI | 16 | 14 |
| 1991 | CPI(M) | 31 | 35 |
| 1996 | CPI(M) | 31 | 32 |
