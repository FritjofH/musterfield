import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { autoplay } from '../src/sim/autoplay';
import { Bot } from '../src/sim/bots/bot';
import { readCommand } from '../src/sim/command';
import { fingerprint } from '../src/sim/fingerprint';
import { Game } from '../src/sim/game';
import { duel } from './helpers';

const kingdom = (style: 'rush' | 'counter' | 'air' | 'fortress') => ({ faction: 'kingdom', style });

it('whole matches end exactly as they always did', () => {
  // A change here means that two versions cannot play together.
  const ends = [autoplay(1, [kingdom('rush'), kingdom('counter')]), autoplay(2, [kingdom('air'), kingdom('fortress')])].map(({ state }) => fingerprint(state));
  expect(ends).toMatchInlineSnapshot(`
    [
      "58403075",
      "3d7e7724",
    ]
  `);
});

it('a match that was saved goes on as if nothing had happened', () => {
  const play = (game: Game, bots: Bot[], from: number, to: number, log: [number, number, string][]) => {
    for (let t = from; t < to; t++) {
      bots.forEach((bot, i) => { const c = bot.move(); if (c && game.dispatch(i, c) === null) log.push([t, i, JSON.stringify(c)]); });
      game.tick();
    }
  };
  const one = duel(9), bots = [new Bot(one, 0, 'counter'), new Bot(one, 1, 'air')], log: [number, number, string][] = [];
  play(one, bots, 0, 6000, log);
  const saved = JSON.stringify(one.state);
  play(one, bots, 6000, 9000, log);
  const two = new Game(JSON.parse(saved));
  for (let t = 6000; t < 9000; t++) {
    for (const [at, who, c] of log) if (at === t) two.dispatch(who, readCommand(JSON.parse(c))!);
    two.tick();
  }
  expect(fingerprint(two.state)).toBe(fingerprint(one.state));
});

it('no rule of the game uses a function that browsers round differently', () => {
  const files = ['src/sim', 'src/data', 'src/factions'].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((f) => `${dir}/${f}`)).filter((f) => f.endsWith('.ts') && !f.endsWith('looks.ts'));
  expect(files.length).toBeGreaterThan(20);
  for (const file of files) {
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    expect(code, file).not.toMatch(/Math\.(pow|exp|expm1|log\w*|sin|cos|tan|a\w+n2?|sinh|cosh|tanh|cbrt|hypot|random)\b(?<!Math\.abs)|\*\*|Date\b|performance\b/);
  }
});
