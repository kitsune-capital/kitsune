# Kitsune Capital

Website for the **Kitsune Capital** NFT collection — 3,333 hand-drawn trader foxes on Robinhood Chain. Supply 3,333 · Mint price TBA · Mint date TBD.

## What's here

- **Gallery** of the hand-drawn foxes (Genesis, Trader, Bull and variants)
- **GTD application form** — apply for a guaranteed mint spot (wallet, X handle, and links to bullish replies on the @Kitsune_Capital and @platform_360 posts)
- **Puzzle Vault** — first 500 people who solve the puzzles get a direct GTD slot to mint; solvers complete the same X tasks on a separate claim form
- **Admin panel** — submissions stored, tasks editable, submissions pausable/resumable, export submissions as CSV

## Run it

```bash
bun install
bun run build
```

Built with Bun + TypeScript + React + Tailwind, Drizzle ORM for the submission data. Note: the server imports `@hatch/space-sdk`, which is provided by the Muse space runtime — a plain `bun install` outside that runtime will not resolve it.

## Collection

- Name: Kitsune Capital
- Supply: 3,333 hand-drawn trader foxes
- Chain: Robinhood Chain
- Traits: 200 across 7 layers (Background, Fur, Outfit, Headwear, Eyes, Mouth, Accessory)
- Tagline: Sly by nature, bullish by trade.
