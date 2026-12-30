# Musterfield

Two castles, and armies that march by themselves. You place buildings, each of them sends out soldiers, and the enemy castle must fall. A browser game after the idea of Castle Fight.

    npm install
    npm run dev        # play at the address it prints
    npm test           # rules, whole matches between bots, random commands
    npm run build      # static files in dist/

## Testing the game without playing it

- `node tools/simulate.mjs 1000 kingdom:counter,undead:counter --units` plays 1000 matches per matchup on all but two cores, with sides swapped every other match. It prints who wins, with the margin of error, how long matches last and what does the damage. Styles are in `src/sim/bots/styles.ts`. A hundred matches say little: the margin is then ten points either way.
- `npm run arena -- 5` lets every kind of soldier fight every other for the same gold and shows who is worth the price: 0 is fair. `npm run arena -- 13 fit` also works out what health and damage would make it so.
- `npm run crowd` measures how long the rules take with 400 soldiers.
- `/?a=hard&b=air&mine=forest&theirs=undead&seed=3&skip=400` shows one certain match from minute 6:40. `a=me` plays it.
- `/?show=undead` lines up everything that a faction has (`npm run dev` only).
- `castle.check()` in the browser console lists broken rules; it should be empty.

## Layout

- `src/sim` is the whole game without graphics: fixed tick, seeded random numbers, and every action goes through `Game.dispatch`. The same seed and commands always give the same match in every browser, so only commands travel over the network. `src/sim/bots` holds the opponents.
- `src/data` holds the damage table, the balance numbers and the board.
- `src/factions` has a folder per faction: `data.ts` with its units and buildings, `looks.ts` with how they are drawn. They hold no rules. To add one, copy a folder, list it in `index.ts` and `looks.ts`, and run `tests/factions.test.ts`.
- `src/render` draws a match and never changes it. `src/ui` is the interface, `src/match.ts` runs the clock, `src/app.ts` ties it together.

## Playing online

    cd relay && npm install && npm run dev     # the relay, on this computer
    npm run dev                                # and the page; it finds the relay by itself

Every browser plays the same match, and only commands go over the network. A small relay (Cloudflare Worker with one Durable Object per room, in `relay`) puts them in one order, tells everybody at which tick they happen, and runs the clock while somebody plays. It knows nothing about the rules. Bots run in every browser alike, and take over for those who leave.

- `relay/src/room.ts` holds the rules of a room without any network, `src/net/lockstep.ts` one copy of a match, `src/net/session.ts` ties both to the page.
- A number made from the rules when the page is built tells whether players have the same version. Every 15 seconds the copies are compared; one that differs plays the match again from the commands.
- The button "Play online" only shows where a relay is known: while developing, or in a page that was built with `VITE_RELAY=https://…`, as `.github/workflows/pages.yml` does. `npm run deploy` in `relay` puts a new relay online.
- `node tools/pairs.mjs 100` plays two against two between bots, and tells how long that takes and how many soldiers there are.
- The relay keeps the name a player picks, a random key and the commands, for a day. No accounts, and no addresses in its log.

## Art

Models and textures are CC0; see [CREDITS.md](CREDITS.md). `npm run art -- <folder with the original files> [faction]` packs each model into one light mesh with its colours and soft shade in the corners. If a file in `public/art` cannot be loaded, the game draws simple shapes instead.
