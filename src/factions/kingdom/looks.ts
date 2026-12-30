import type { BuildingLook, Dye, Looks } from '../../render/looks';
import { cape, crowned, drapes, own, roof, standard, wears } from '../../render/looks';

const KNIGHT = 'kaykit-adventurers/Characters/gltf/Knight.glb', WEAPON = 'kaykit-fantasy-weapons/Assets/gltf/', HEX = 'kaykit-medieval-hexagon/Assets/gltf/buildings/blue/building_', RANGER = 'kaykit-adventurers-2-ranger/';
const WARRIOR = { idle: 'Idle', walk: 'Walking_A', attack: '1H_Melee_Attack_Chop', death: 'Death_A' };
/** Everything blue on the buildings and capes takes the colour of the team. */
const BLUE: Dye[] = [{ hue: [0.52, 0.7], strong: [0.25, 1], to: 'team' }];
const OWN = /Sword|Shield|Offhand/;
const WHITE = { Stone: '#d9dce4' };
type Extra = NonNullable<BuildingLook['extras']>[number];
/** A slim tower of white stone with a pointed roof. */
const turret = (x: number, z: number, high: number, width = 0.42): Extra[] => [{ file: 'kenney-castle-kit/Models/GLB format/tower-square-mid-windows.glb', dyes: [{ to: '#d9dce4' }], at: [x, 0, z], width: width * 0.9 }, { file: 'kenney-castle-kit/Models/GLB format/tower-square-mid-windows.glb', dyes: [{ to: '#d9dce4' }], at: [x, high / 2, z], width: width * 0.9 }, roof(x, high, z, width * 1.5)];

const GROUND = (name: string): Extra => own('kingdom-ground', name === 'castle' ? 4.4 : 1.98, [0, 0, 0], { Kerb: '#8d877c', Cobble: '#aca493', Flag: '#bcb5a5', Sett: '#978f80' });
/** Every building stands on ground of its own, so that its loose pieces are one thing. */
const grounded = (buildings: Looks['buildings'], own: RegExp): Looks['buildings'] => Object.fromEntries(Object.entries(buildings).map(([name, look]) => [name, own.test(name) ? look : { ...look, extras: [...(look.extras ?? []), GROUND(name)] }]));

export const KINGDOM_LOOKS: Looks = {
  units: {
    militia: { file: KNIGHT, without: /Sword|Shield|Offhand|Cape|Helmet/, dyes: [{ part: /Body/, hue: [0.52, 0.72], to: 'team' }], holds: [wears('band'), { file: `${WEAPON}spear_A.gltf`, at: 'handslot.r' }], clips: { ...WARRIOR, attack: 'Melee_1H_Attack_Stab' }, height: 1.2, stride: 0.75 },
    shieldbearer: { file: KNIGHT, without: /2H_Sword|Badge|Round|Spike|Offhand/, dyes: [{ part: /Cape|Rectangle/, to: 'team' }], holds: [wears('crest')], clips: { ...WARRIOR, idle: 'Blocking', attack: 'Block_Attack' }, height: 1.35, stride: 0.7 },
    archer: { file: `${RANGER}Characters/gltf/Ranger.glb`, dyes: [{ part: /Cape/, to: 'team' }], holds: [drapes('mantle'), { file: `${RANGER}Assets/gltf/bow_withString.gltf`, at: 'handslot.l' }], clips: { idle: 'Idle_A', walk: 'Running_A', attack: 'Ranged_Bow_Release', death: 'Death_A' }, height: 1.22, stride: 0.55, lands: 0.25, shot: 'arrow' },
    falconer: { file: 'kaykit-adventurers/Characters/gltf/Rogue.glb', without: /Knife|1H_Crossbow|Throwable/, dyes: [{ part: /Cape/, to: 'team' }], holds: [wears('beret')], clips: { ...WARRIOR, attack: '2H_Ranged_Shoot' }, height: 1.25, stride: 0.7, lands: 0.3, shot: 'arrow' },
    templar: { file: KNIGHT, without: OWN, dyes: [{ part: /Cape/, to: 'team' }, { part: /Knight_(Body|Arm|Leg|Helmet)/, strong: [0, 0.3], to: '#d9c07a' }], holds: [wears('crest', { size: 1.1 }), { file: `${WEAPON}hammer_C.gltf`, at: 'handslot.r', dyes: [{ strong: [0, 0.3], to: '#e8b840' }] }], clips: { ...WARRIOR, attack: '2H_Melee_Attack_Chop' }, height: 1.7, stride: 0.55 },
    trebuchet: { file: 'kenney-castle-kit/Models/GLB format/siege-trebuchet.glb', without: /^(catapult|weight)_1$/, dyes: [{ part: /wheel|arm/, strong: [0.3, 1], to: 'team' }, { strong: [0.3, 1], to: '#8a5c34' }, { to: '#8d8f98' }], clips: { walk: { seconds: 1, swings: [{ node: 'wheel', axis: 'z', degrees: [0, -180, -360] }] }, attack: { seconds: 1.2, swings: [{ node: 'arm', axis: 'z', degrees: [0, 12, -60, -105, -80, -40, 0] }] } }, height: 1.5, stride: 0.5, turns: 0, lands: 0.4, shot: 'stone' },
    skyrider: { file: 'quaternius-animated-animals/Horse_White.glb', dyes: [{ material: /Hair|Main_Light/, to: 'team' }, { material: /Main/, to: '#f4f1ea' }, { material: /Muzzle/, to: '#d8c8bc' }, { material: /Hooves/, to: '#d9b45a' }], holds: [{ file: 'own/wings.gltf', at: 'Torso3', size: 2.1, upright: [0, 0.25, -0.3], dyes: [{ material: /Tip/, to: 'team' }, { to: '#ffffff' }] }], flaps: { seconds: 0.7, swings: [{ node: 'wingLeft', axis: 'z', degrees: [35, 5, -20, 10, 35] }, { node: 'wingRight', axis: 'z', degrees: [-35, -5, 20, -10, -35] }] }, clips: { idle: 'Idle', walk: 'Gallop', attack: 'Attack_Headbutt', death: 'Death' }, height: 1.35, stride: 0.3, aloft: 1.8, shot: 'bolt' },
    magister: { file: 'kaykit-adventurers/Characters/gltf/Mage.glb', without: /1H_Wand|Spellbook_open|Spellbook/, dyes: [{ part: /Hat|Cape/, to: 'team' }], clips: { ...WARRIOR, attack: 'Spellcast_Shoot' }, height: 1.45, stride: 0.6, lands: 0.4, shot: 'fire' },
    justicar: { file: KNIGHT, without: OWN, dyes: [{ part: /Cape/, to: 'team' }, { part: /Knight_(Body|Arm|Leg|Helmet)/, strong: [0, 0.3], to: '#f4f1ea' }, { part: /Knight/, strong: [0.3, 1], to: '#e8b840' }], holds: [crowned('halo'), drapes('mantle'), { file: `${WEAPON}shield_D.gltf`, at: 'handslot.l', dyes: [{ strong: [0.2, 1], to: 'team' }, { to: '#e8b840' }] }, { file: `${WEAPON}sword_G.gltf`, at: 'handslot.r', dyes: [{ strong: [0, 0.3], to: '#f4f1ea' }, { to: '#e8b840' }] }], clips: WARRIOR, height: 1.8, stride: 0.55 },
    dawnChampion: { file: KNIGHT, without: /Sword|Shield|Offhand|Cape/, triangles: 5200, dyes: [{ part: /Knight_(Body|Arm|Leg|Helmet)/, strong: [0, 0.3], to: '#ffc93c' }, { part: /Knight/, strong: [0.3, 1], to: '#fff4cf' }], holds: [crowned('dawncrown'), cape('cape', { Hem: '#ffd257' }), { file: 'own/wings.gltf', at: 'chest', size: 1.05, upright: [0, 0.2, -0.35], dyes: [{ material: /Tip/, to: 'team' }, { to: '#ffffff' }] }, { file: `${WEAPON}hammer_D.gltf`, at: 'handslot.r', size: 1.25, dyes: [{ strong: [0, 0.3], to: '#ffd257' }, { to: '#fff4cf' }] }], clips: { ...WARRIOR, attack: '2H_Melee_Attack_Chop' }, height: 2.45, stride: 0.45 },
  },
  buildings: grounded({
    castle: { file: `${HEX}castle_blue.gltf`, dyes: BLUE, width: 4.3, triangles: 9000 },
    treasury: { file: `${HEX}market_blue.gltf`, dyes: BLUE, width: 1.95, extras: [{ file: 'quaternius-fantasy-rts/Resource_Gold_2.glb', width: 0.7, at: [0.6, 0, 0.6], triangles: 400 }] },
    musterHall: { file: `${HEX}barracks_blue.gltf`, dyes: BLUE, width: 1.95 }, shieldHall: { file: `${HEX}blacksmith_blue.gltf`, dyes: BLUE, width: 1.95 },
    archeryYard: { file: `${HEX}archeryrange_blue.gltf`, dyes: BLUE, width: 1.95 }, falconry: { file: `${HEX}tavern_blue.gltf`, dyes: BLUE, width: 1.95, extras: [standard(-0.75, 0.8, 0.8)] },
    siegeYard: { file: `${HEX}lumbermill_blue.gltf`, dyes: BLUE, width: 1.95 }, eyrie: { file: `${HEX}windmill_blue.gltf`, dyes: BLUE, width: 1.95 },
    priory: { file: `${HEX}church_blue.gltf`, dyes: BLUE, width: 1.95 }, spire: { file: `${HEX}tower_A_blue.gltf`, dyes: BLUE, width: 1.6, shot: 'fire' },
    watchtower: { file: `${HEX}tower_B_blue.gltf`, dyes: BLUE, width: 1.6, shot: 'arrow' }, bombard: { file: `${HEX}tower_catapult_blue.gltf`, aims: true, dyes: BLUE, width: 1.7, turn: Math.PI / 2, extras: [standard(-0.7, 0.75, 0.7), standard(0.7, 0.75, 0.7)], shot: 'stone' },
    chapterHouse: { file: `${HEX}church_blue.gltf`, dyes: BLUE, width: 1.55, extras: [...turret(-0.72, 0.5, 1.25), ...turret(0.72, 0.5, 1.25), own('sun', 0.62, [0, 1.62, 0.1]), standard(-0.7, -0.6, 0.7), standard(0.7, -0.6, 0.7)] },
    dawnSanctum: { file: `${HEX}church_blue.gltf`, dyes: [...BLUE, { strong: [0.25, 1], to: '#e6a82a' }, { to: '#dfe2ea' }], width: 1.6, extras: [...[-0.76, 0.76].flatMap((x) => [...turret(x, 0.62, 1.35, 0.44), ...turret(x, -0.62, 1.75, 0.44)]), own('dome', 0.72, [0, 1.55, -0.25]), own('sun', 1.15, [0, 1.75, 0.42])] },
    warHorn: { ...own('warhorn', 1.95, [0, 0, 0], WHITE), extras: [standard(-0.62, -0.62, 0.75), standard(0.62, -0.62, 0.75)] },
    reliquary: { ...own('reliquary', 1.9, [0, 0, 0], WHITE) },
    heroesHall: { ...own('pantheon', 1.75, [0, 0, 0], WHITE), extras: [own('greatcrown', 1.1, [0, 1.48, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => own('blade', 0.42, [x * 0.88, 0, z * 0.88])))] },
  }, /^(warHorn|reliquary|heroesHall)$/),
};
