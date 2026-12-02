# A bit political

An interactive chart of Lok Sabha seats won by the **CPI** and the **CPI(M)** in every Indian general election from 1951–52 to 2024.

- Hover over the chart to compare both parties in a given election.
- Click any marker to open a menu: **Election summary** (seats, votes, vote share, change), **MPs elected** and **Notable events**. The last two are placeholders for now.
- "Show data as a table" lists every number on the chart.

## Run it

It is a static site with no build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `app.js` | The page and the SVG chart |
| `data/lok_sabha.js` | Seats, votes and vote share per election, generated from Wikipedia |
| `data/details.js` | MPs and notable events per party and year (empty for now; fill this in) |
| `scripts/extract_lok_sabha.py` | Regenerates `data/lok_sabha.js` from Wikipedia wikitext |

## Data source

Wikipedia: [Electoral history of the CPI](https://en.wikipedia.org/wiki/Electoral_history_of_the_Communist_Party_of_India) and [Electoral history of the CPI(M)](https://en.wikipedia.org/wiki/Electoral_history_of_the_Communist_Party_of_India_(Marxist)), which cite Election Commission of India reports. You can edit `data/lok_sabha.js` by hand.
