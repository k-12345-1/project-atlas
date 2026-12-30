# Project Atlas

Can we deliver 100 expert-written tasks in 30 days? An independent operations case study by Katie Robinson, inspired by Tacit Labs' Benchmark Builder. Not affiliated with Tacit Labs.

**[Open the site](https://project-atlas-operations.vercel.app/)**

- [Executive brief](docs/Executive%20Brief.pdf)
- [Customer update](docs/Customer%20Update.pdf)
- [Financial model](docs/Project%20Economics.xlsx)

## How it is built

- `src/model.js`: every calculation, with no copies elsewhere
- `src/data.js`: 100 invented tasks and 24 invented roles
- `src/docs.js`: the brief, customer update, and weekly update
- `test/`: 25 tests of the calculations
- `scripts/files.py`: builds the Excel model and the PDFs
- `scripts/check.py`: confirms the Excel model matches the site
- `docs/`: the finished site

To run it: `npm install`, `npm test`, and `npm run build`. Then open `docs/index.html`.

## Limits

This is a simulated engagement with illustrative assumptions. Every task takes the average time, and any reviewer can review any task.
