import type { BuildingLook, Dye, Held, Looks, UnitLook } from '../../render/looks';
import { own, stuff, sized } from '../../render/looks';

const PEOPLE = 'quaternius-rpg-characters-more-clips/';
const IVORY = '#f3ead6', GOLD = '#dba93c', SAGE = '#aebf98', BLOND = '#ecd08a', SILVER = '#e4e8ee', COPPER = '#b5673a', LINEN = '#d6cfc0';
/** Glass and cloth are of the team; a feather and a blossom are nearly white already. */
const WARES = { Glass: 'team', Ivory: IVORY, Pave: '#d9cdb2', Gold: GOLD, Coin: '#f2c14e', Sage: SAGE, Leafy: '#a3ba80', Prism: '#eaf6ff', Skin: '#f2d2b4', Hair: BLOND, Glow: '#fff3b4', Shade: '#5f6b62', Water: '#a8dcd4', Blossom: '#fff6ea', Feather: '#cfcabf', Beak: '#f0912c', Silver: '#dfe7ec' };
const wares = (hair = BLOND): Dye[] => stuff({ ...WARES, Hair: hair });
const MOVES = { idle: 'Idle', walk: 'Walk', death: 'Death' };
const skinned = (cloth: string, sleeves = cloth): Dye[] => [{ hue: [0.02, 0.09], strong: [0.25, 0.8], bright: [0.5, 1], to: '#d8b090' }, { hue: [0.05, 0.16], strong: [0.35, 1], to: sleeves }, { to: cloth }];
/** What we drew for them: on the head, the shoulders, the hips, or in a hand. */
const on = (at: string, name: string, hair?: string, upright: Held['upright'] | null = [0, 0, 0]): Held => ({ file: `own/elves-${name}.gltf`, at, dyes: wares(hair), ...(upright ? { upright } : {}) });
const head = (name: string, hair?: string) => on('Head', name, hair), torso = (name: string) => on('Torso', name), hips = (name: string) => on('Hips', name), right = (name: string) => on('WeaponR', name, undefined, null), left = (name: string) => on('FistL', name, undefined, null);
const elf = (base: string, attack: string, holds: Held[], more: Partial<UnitLook> = {}): UnitLook => ({ file: `${PEOPLE}${base}.gltf`, light: 1.9, dyes: skinned(LINEN), clips: { ...MOVES, attack }, height: 1.08, stride: 0.75, holds, ...more });
const made = (name: string, width = 1.95, more: Partial<BuildingLook> = {}): BuildingLook => ({ ...own(`elves-${name}`, width, [0, 0, 0], WARES), ...more });

export const ELVES_LOOKS: Looks = {
  units: sized(1.35, {
    silverbow: elf('Ranger', 'Bow_Shoot', [head('tresses'), torso('longcloak'), hips('robe'), right('silverbow')], { without: /Cloak|Bow|Pouch/, lands: 0.35, shot: 'arrow' }),
    heartseeker: elf('Warrior', 'Bow_Shoot', [head('hood'), torso('leafcape'), torso('quiver'), hips('sagerobe'), right('heartbow')], { without: /Sword|Face|Pad/, dyes: skinned('#9fb08a', LINEN), height: 1.1, lands: 0.35, shot: 'arrow' }),
    duelist: elf('Rogue', 'Sword_Attack', [head('finhelm', COPPER), torso('sash'), hips('tails'), right('saberRight'), left('saberLeft')], { without: /Face|Dagger|Pouch|Belt/, lands: 0.6 }),
    grandDuelist: elf('Warrior', 'Sword_Attack2', [head('wingedhelm'), torso('ruff'), hips('tails'), right('longRight'), left('longLeft')], { without: /Sword|Face/, height: 1.12, lands: 0.4 }),
    starReader: elf('Cleric', 'Staff_Attack', [head('silvertresses', SILVER), torso('starmantle'), hips('robe'), right('starstaff')], { without: /Head|Staff|Pads/, lands: 0.6, shot: 'bolt' }),
    lastAstronomer: elf('Wizard', 'Spell2', [head('starcrown', SILVER), torso('startrain'), torso('orbit'), hips('robe'), right('skystaff')], { without: /Face|Staff|Pouch|Pad/, height: 1.78, stride: 0.46, lands: 0.65, shot: 'bolt', triangles: 5200 }),
    ringThrower: elf('Monk', 'Attack2', [head('veil', COPPER), hips('bell'), right('chakram')], { without: /001/, lands: 0.4, shot: 'bolt' }),
    swanRider: {
      file: 'quaternius-fish/Dolphin.glb', dyes: [{ to: '#fbf7ee' }], clips: { idle: 'Swim', walk: 'Swim', attack: 'Swim' }, height: 0.37, aloft: 1.4, lands: 0.4, shot: 'arrow',
      // The small wings are hidden in the body: they bring the two joints on which our own wings beat.
      holds: [on('Spine2', 'swanbody', undefined, [0, -0.41, -1.41]), on('Spine4', 'swanrump'), on('Tail', 'swantail'), on('Spine2', 'rider', undefined, [0, -0.41, -1.6]), { file: 'own/wings.gltf', at: 'Spine2', size: 0.3, upright: [0, 0.3, 0.3], dyes: [{ to: '#fbf7ee' }] }, on('wingLeft', 'wingLeft', undefined, [1.1, 0.2, 0]), on('wingRight', 'wingRight', undefined, [-1.1, 0.2, 0])],
      flaps: { seconds: 0.9, swings: [{ node: 'wingLeft', axis: 'z', degrees: [0, -18, -38, -18, 0] }, { node: 'wingRight', axis: 'z', degrees: [0, 18, 38, 18, 0] }] },
    },
    longLance: {
      file: 'kenney-tower-defense-kit/Models/GLB format/weapon-ballista.glb', without: /arrow/, dyes: [{ to: IVORY }], height: 0.41, stride: 1.1, lands: 0.35, shot: 'arrow',
      holds: [on('weapon-ballista', 'lance'), { file: 'own/wings.gltf', at: 'weapon-ballista', size: 0.03, upright: [0, 0.2, 0], dyes: [{ to: GOLD }] }, on('wingLeft', 'wheel', undefined, [0.45, 0, 0]), on('wingRight', 'wheel', undefined, [-0.45, 0, 0])],
      clips: { walk: { seconds: 1, swings: [{ node: 'wingLeft', axis: 'x', degrees: [0, 120, 240, 360] }, { node: 'wingRight', axis: 'x', degrees: [0, 120, 240, 360] }] }, attack: { seconds: 1, swings: [{ node: 'weapon-ballista', axis: 'x', degrees: [0, 3, 6, -9, -4, 0] }] } },
    },
  }),
  buildings: {
    castle: made('castle', 4.2, { triangles: 9000 }), treasury: made('treasury'), silverRange: made('silverRange'), silverTower: made('silverTower'), fencingCourt: made('fencingCourt'), mastersCourt: made('mastersCourt'), starRoom: made('starRoom'), crownObservatory: made('crownObservatory', 2.05, { triangles: 6000 }),
    ringGarden: made('ringGarden'), swanTerrace: made('swanTerrace'), lanceWorks: made('lanceWorks'), prismTower: made('prismTower', 1.6, { shot: 'bolt' }), hareMirror: made('hareMirror', 1.85), clearLight: made('clearLight', 1.85), secondSpring: made('secondSpring'),
  },
};
