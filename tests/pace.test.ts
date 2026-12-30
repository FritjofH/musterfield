import { describe, expect, it } from 'vitest';
import { LocalMatch } from '../src/match';
import { rateFor } from '../src/pacer';

const match = () => new LocalMatch({ seed: 5, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'kingdom' }], bots: [null, 'hard'] });

describe('animations', () => {
  it('keep up with the speed of the match', () => {
    const m = match();
    for (const speed of [1, 2, 3]) { m.speed = speed; expect(m.pace).toBe(speed); }
  });
  it('stand still in a pause, and nobody jumps when it begins', () => {
    const m = match();
    m.advance(0.07);
    const before = m.alpha;
    expect(before).toBeLessThan(1);
    m.paused = true;
    expect(m.pace).toBe(0);
    expect(m.alpha).toBe(before);
  });
  it('go on when the castle has fallen', () => {
    const m = match();
    m.speed = 3;
    m.game.state.winner = 0;
    expect(m.pace).toBe(1);
  });
});

describe('pictures a second', () => {
  const idle = { focused: true, sinceInput: 60 };
  it('are as many as chosen while something moves', () => expect(rateFor('smooth', { ...idle, moving: true })).toBe(60));
  it('do not drop when another window has the focus', () => {
    expect(rateFor('smooth', { ...idle, focused: false, moving: true })).toBe(60);
    expect(rateFor('saving', { ...idle, focused: false, moving: true })).toBe(30);
    expect(rateFor('full', { ...idle, focused: false, moving: true })).toBe(60);
  });
  it('are few when all stands still', () => expect(rateFor('full', { ...idle, moving: false })).toBe(10));
  it('follow the camera in a pause', () => expect(rateFor('smooth', { focused: true, sinceInput: 0.2, moving: false })).toBe(60));
});
