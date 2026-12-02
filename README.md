# A bit political

A small site about the **CPI** and the **CPI(M)** in India's Lok Sabha, from 1951–52 to 2024, plus a card game that explains the parliamentary system. It has five tabs:

- **Home** (`index.html`): title page.
- **Seats** (`seats.html`): sub-tabs for the **Lok Sabha** and the **Rajya Sabha**, each with:
  - *All parties*: one stacked column per general election (Janata Party/Janata Dal, INC, BJP with the Jana Sangh before 1977, CPI, CPI(M), independents, all others), every party listed on hover.
  - *CPI & CPI(M)*: the interactive chart; click a marker for the election summary, MPs elected and notable events.
  - *NDA & BJP*: BJP seats from 1984, NDA totals from 1998, and the Bharatiya Jana Sangh (its predecessor) to 1971.
  - *INC*: Congress, counting INC (R) in 1971–77 and INC (Indira) in 1980–91 as INC.
  - For the Rajya Sabha: a yearly history from 1952 (stacked columns, or one line per party) **reconstructed** from Wikipedia's member lists, plus today's house (2 December 2026) as a half-circle. In the CPI & CPI(M), NDA & BJP and INC views, the selected party's seats are highlighted on the half-circle.
- **Vote share** (`votes.html`): the same four sub-tabs for share of the national vote (Lok Sabha only).
- **Seats by state** (`states.html`): Lok Sabha MPs per state and election, from the member lists of every Lok Sabha.
  - *One party*: pick CPI & CPI(M) (default), CPI, CPI(M), BJP (with the Jana Sangh), INC, Janata Party & Janata Dal, or any of about 180 parties; darker cells mean more MPs, hover for their names. Years where the lists don't match the official totals are flagged.
  - *Largest party*: each cell shows the party that won most seats in that state, coloured by party group, with the full result on hover.
  - The lists record members' party as Wikipedia does, which for recent Lok Sabhas can be their current party (e.g. TMC MPs who joined the NCPI in 2026). States keep their names from the time; only renames and spellings are merged.
- **Members** (`members.html`): today's MPs and ministers, in three searchable lists: the **Lok Sabha** (sitting members, vacancies and by-election winners marked), the **Rajya Sabha**, and the **Union Council of Ministers** (rank, portfolios, party, and the house and seat each minister sits in). Filter by state or party; click a column to sort. Built by `scripts/extract_current.py` into `data/current.js` from Wikipedia's current member lists and the "Third Modi ministry" page.
  A fourth view, **Women & gender**, shows the gender split of each house and the ministers today (Wikidata gender records, with a few wrong records corrected in `scripts/fetch_gender.py`), and the share of women in both houses since 1952 from official figures: the Election Commission (Lok Sabha) and the Rajya Sabha Secretariat. Rebuild with `GENDER_CACHE=<file> python3 scripts/fetch_gender.py <dir of Lok Sabha list pages> > data/gender.js`.
- **What's changed** (`changes.html`): a sourced timeline since the 2024 election (by-elections, vacancies, party switches, government and legislation), filterable by kind. Entries live in `data/changes.js`.
- **Promises tracker** (`promises.html`): the 30 headline "Major Promises" of the BJP's 2024 manifesto, each with the manifesto's wording, a status (done, ongoing, in progress, not yet achieved, no evidence found, not measurable), what has happened and sources. Statuses record whether a step happened, not whether it is good policy, and there is no overall score. Edit `data/promises.js` to update.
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
| `seats.html`, `votes.html` | The Seats and Vote share pages, with sub-tabs chosen by the URL hash (e.g. `seats.html#rs-all`, `votes.html#nda`) |
| `app.js` | The CPI & CPI(M) line chart and marker menu (`data-metric` picks seats or vote share) |
| `parties.js`, `parties.css` | The all-party, NDA & BJP, INC and Rajya Sabha views |
| `data/ls_parties.js` | Every party's Lok Sabha seats, votes and vote share per election, generated by `scripts/extract_all_parties.py` |
| `data/rs_history.js` | Estimated Rajya Sabha party strength on 1 August each year since 1952, generated by `scripts/reconstruct_rajya_sabha.py` |
| `data/alliances.js` | NDA totals per election, the names counted as INC, and the current Rajya Sabha party position |
| `states.html`, `states.js`, `states.css` | The Seats by state page |
| `data/mps_all.js` | Every Lok Sabha member (all parties) with constituency and state, generated by `scripts/extract_all_mps.py` |
| `scripts/bump_version.py` | Re-tags every script and stylesheet link with a new version; run it before each deploy so browsers never mix cached and new files |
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

### How the Rajya Sabha history is reconstructed

There is no published year-by-year party table for the Rajya Sabha, so `scripts/reconstruct_rajya_sabha.py` builds one from Wikipedia's 31 "List of Rajya Sabha members from <State>" pages and the list of nominated members:

- every member's term (party, start and end date) is read from the tables; repeats are merged, and nominated members listed on state pages are counted only once;
- by-elections: when a replacement's notes name who left (e.g. "bye - resignation of Misa Bharti"), or the same person reappears under a new party, the earlier term is closed; otherwise nothing is guessed;
- party abbreviations are merged (e.g. TMC/AITC/MAITC, INC (I) as INC); "SP" before 1985 is the Socialist Party, after it the Samajwadi Party; CPI(M) terms before 1964 count as CPI and BJP terms before 1980 as Janata Party, since lists sometimes give a member's later party;
- members are counted on 1 August each year.

Checked against today's official party position, the reconstruction matches BJP (117), INC (30), TMC, DMK, BJD, YSRCP, TDP, JD(U), AIADMK and RJD exactly, and the whole house to within three seats (247 vs 244 listed). Earlier years are less certain: yearly totals range from about 207 to 253 against an actual 216–250.

### Weekly refresh

`scripts/refresh.py` re-downloads Wikipedia's current Lok Sabha and Rajya Sabha lists and the ministry page, rebuilds `data/current.js`, and writes a report of what changed (members joining or leaving, party switches, vacancies, ministry changes) plus proposed timeline entries. It never publishes by itself: a scheduled task runs it every Monday morning (IST) and the changes are reviewed before being committed. After any data change, run `scripts/bump_version.py` so browsers load the new files.

Member photos (`photos/`, `data/photos.js`) are the free-licensed lead images of each member's Wikipedia article, downloaded from Wikimedia Commons by `scripts/fetch_photos.py` with their author and licence; re-run it after the member lists change.

