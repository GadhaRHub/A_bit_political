# A bit political

An interactive chart of Lok Sabha seats won by the **CPI** and the **CPI(M)** in every Indian general election from 1951–52 to 2024.

- Hover over the chart to compare both parties in a given election.
- Click any marker to open a menu:
  - **Election summary**: seats won and contested, votes, vote share, change from the previous election.
  - **MPs elected**: every MP the party returned, with constituency and state. By-election winners are marked.
  - **Notable events**: what happened around that election and during the Lok Sabha term that followed, each with a link to its Wikipedia source.
- Where the two parties' markers overlap (for example 1971, 2019, 2024), the menu first asks which party you mean.
- "Show data as a table" lists every number on the chart.

## How Parliament works (card game)

`learn.html` is a short card game, linked from the tab bar, that explains India's parliamentary system in five chapters: your vote, forming a government (with a build-a-majority mini-game using the real 2024 results), who's who, how a law is made, and holding the government to account. It has read cards, flip cards, quizzes and an ordering puzzle. Progress is saved in the browser.

All its content is in `data/learn.js`, which explains the card types at the top. Each chapter lists the Wikipedia pages its facts were checked against.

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
| `index.html`, `style.css`, `app.js` | The page and the SVG chart |
| `data/lok_sabha.js` | Seats, votes and vote share per election, generated from Wikipedia |
| `data/mps.js` | MPs per party and Lok Sabha, generated from Wikipedia |
| `learn.html`, `learn.css`, `learn.js` | The card game page and engine |
| `data/learn.js` | The card game's chapters and cards |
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
