import type { BuildingLook, Dye, Looks } from '../../render/looks';
import { blanket, cape, crowned, drapes, own, roof, standard, stuff, wears } from '../../render/looks';

const BARBARIAN = 'kaykit-adventurers/Characters/gltf/Barbarian.glb', MAGE = 'kaykit-adventurers/Characters/gltf/Mage.glb', WEAPON = 'kaykit-fantasy-weapons/Assets/gltf/', ANIMAL = 'quaternius-animated-animals/', ROGUE = 'kaykit-adventurers/Characters/gltf/Rogue_Hooded.glb', MONSTER = 'quaternius-ultimate-monsters/', RTS = 'quaternius-fantasy-rts/', SNOW = 'kenney-tower-defense-kit/Models/GLB format/snow-detail-';
const WARRIOR = { idle: 'Idle', walk: 'Walking_A', attack: '2H_Melee_Attack_Chop', death: 'Death_A' }, BEAST = { idle: 'Idle', walk: 'Gallop', attack: 'Attack', death: 'Death' };
/** The people of the north wear grey wool under the cape, so that no blue cloth is taken for the blue team. */
const WOOL: Dye = { part: /Body|Arm/, hue: [0.5, 0.62], bright: [0, 0.55], to: '#8a8783' };
/** A barrel around the body of an animal passes for a blanket. */
const BARREL = 'kaykit-dungeon/Assets/gltf/barrel_small.gltf.glb', CLOTH: Dye[] = [{ strong: [0.25, 1], to: 'team' }, { to: '#e8e4da' }];
const ICE = '#7cc9e8', STEEL: Dye[] = [{ hue: [0.45, 0.7], to: '#a9c4d2' }], GEM: Dye[] = [{ hue: [0.3, 0.75], strong: [0.3, 1], to: '#9be4ff' }];

/** Timber walls on snowy stone, with the team's colour on roofs and flags. */
const TIMBER: Dye[] = [{ material: /Main|Red|Green/, to: 'team' }, { material: /Stone|White/, to: '#e4edf5' }, { material: /Walls/, to: '#94705a' }, { material: /Wood_Light/, to: '#b8946c' }, { material: /Wood/, to: '#86664c' }];
type Extra = NonNullable<BuildingLook['extras']>[number];
const crystal = (x: number, z: number, width: number, turn = 0): Extra => ({ file: `${SNOW}crystal-large.glb`, dyes: [{ hue: [0.6, 0.7], to: '#eef5fb' }, { to: ICE }], at: [x, 0, z], width, turn });
const shard = (x: number, z: number, width: number, turn = 0): Extra => ({ file: `${RTS}Mountain_Single.glb`, dyes: [{ to: ICE }], at: [x, -0.05, z], width, turn });
const pine = (x: number, z: number, width: number): Extra => ({ file: `${SNOW}tree-large.glb`, dyes: [{ hue: [0.4, 0.5], to: '#3f6b66' }, { hue: [0.6, 0.7], to: '#f2f7fb' }], at: [x, 0, z], width });
const rock = (x: number, z: number, width: number, turn = 0): Extra => ({ file: `${RTS}Rock.glb`, dyes: [{ to: '#dbe6ef' }], at: [x, 0, z], width, turn });
const logs = (x: number, z: number, width: number, turn = 0): Extra => ({ file: `${RTS}Logs.glb`, dyes: TIMBER, at: [x, 0, z], width, turn, triangles: 300 });
const flag = (x: number, z: number, width = 0.45): Extra => standard(x, z, width);
const timber = (file: string, extras: Extra[], more: Partial<BuildingLook> = {}): BuildingLook => ({ file: `${RTS}${file}.glb`, dyes: TIMBER, width: 1.95, extras, ...more });

const GLOW = { Glow: '#c8f4ff', Snow: '#eaf3fa' }, GIANT = { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' };
const peak = (x: number, z: number, width: number): Extra => ({ file: `${RTS}MountainLarge_Single.glb`, dyes: [{ material: /Snow/, to: '#eef5fb' }, { material: /Dirt/, to: '#b9cbd8' }, { to: '#8fa9bb' }], at: [x, 0, z], width });
const HURLER: Dye[] = [{ hue: [0.55, 0.75], strong: [0.3, 1], to: 'team' }, { strong: [0, 0.3], to: '#e4edf5' }, { bright: [0.5, 1], to: '#a9835f' }, { to: '#86664c' }];
const hurler = (x: number, y: number, z: number, width: number): Extra[] => [{ file: 'kenney-castle-kit/Models/GLB format/siege-catapult.glb', dyes: HURLER, at: [x, y, z], width }, own('iceblock', width * 0.4, [x - width * 0.42, y + width * 0.2, z], GLOW)];

const GROUND = (name: string): Extra => own('northern-ground', name === 'castle' ? 4.2 : 1.98, [0, 0, 0], { Shade: '#b9cbda', Snow: '#eaf1f7', Frost: '#d5e2ec' });
/** Every building stands on ground of its own, so that its loose pieces are one thing. */
const grounded = (buildings: Looks['buildings'], own: RegExp): Looks['buildings'] => Object.fromEntries(Object.entries(buildings).map(([name, look]) => [name, own.test(name) ? look : { ...look, extras: [...(look.extras ?? []), GROUND(name)] }]));

export const NORTHERN_LOOKS: Looks = {
  units: {
    snowWolf: { file: `${ANIMAL}Wolf.glb`, dyes: [{ material: /Main_Light/, to: 'team' }, { material: /Main/, to: '#f4f4f2' }], holds: [{ file: BARREL, at: 'Torso', size: 0.0108, dyes: CLOTH }], clips: BEAST, height: 0.9, stride: 0.45 },
    rimehorn: { file: `${ANIMAL}Bull.glb`, dyes: [{ material: /Main_Light|Horns/, to: 'team' }, { material: /Main/, to: '#b7a596' }, { material: /Muzzle|Hooves/, to: '#5b4c44' }], holds: [blanket('Torso2', 2.9, [0, 0.35, -0.5])], clips: { ...BEAST, walk: 'Walk', attack: 'Attack_Headbutt' }, height: 1.22, stride: 0.57 },
    axeThrower: { file: BARBARIAN, without: /Axe|Shield|Mug|Hat/, dyes: [{ part: /Cape/, to: 'team' }, WOOL, { part: /Head/, strong: [0, 0.18], bright: [0.3, 1], to: '#c07a34' }], holds: [wears('band'), { file: `${WEAPON}axe_A.gltf`, at: 'handslot.r', dyes: STEEL }], clips: { ...WARRIOR, attack: 'Throw' }, height: 1.25, stride: 0.7, lands: 0.4, shot: 'arrow' },
    oathguard: { file: BARBARIAN, without: /1H|Shield|Mug/, dyes: [{ part: /Cape/, to: 'team' }, WOOL, { part: /Hat/, bright: [0.25, 1], to: '#e3e8ee' }], holds: [drapes('mantle')], clips: WARRIOR, height: 1.5, stride: 0.6 },
    runeSeer: { file: ROGUE, without: /Knife|Crossbow|Throwable/, dyes: [{ part: /Cape|Head/, hue: [0.38, 0.52], to: 'team' }, { hue: [0.38, 0.52], to: '#c9d3dc' }], holds: [{ file: `${WEAPON}staff_B.gltf`, at: 'handslot.r', dyes: GEM }], clips: { ...WARRIOR, attack: 'Spellcast_Shoot' }, height: 1.25, stride: 0.7, lands: 0.4, shot: 'frost' },
    winterWitch: { file: MAGE, without: /Wand|Spellbook|2H_Staff|Hat/, dyes: [{ part: /Cape/, to: 'team' }, { part: /Head/, hue: [0.78, 0.94], to: '#ffffff' }, { hue: [0.65, 0.75], to: '#e4eef6' }, { part: /Body/, hue: [0, 0.1], to: 'team' }], holds: [{ file: 'own/northern-icehat.gltf', at: 'head', upright: [0, 0, 0], dyes: stuff({ Glint: '#c8f4ff', Hem: '#f2f7fb' }) }, { file: `${WEAPON}staff_C.gltf`, at: 'handslot.r', dyes: GEM }], clips: { ...WARRIOR, attack: 'Spellcast_Raise' }, height: 1.45, stride: 0.6, lands: 0.4, shot: 'frost' },
    yeti: { file: `${MONSTER}Big/glTF/Yeti.gltf`, dyes: [{ hue: [0.45, 0.62], strong: [0.2, 1], to: 'team' }, { hue: [0.8, 1], to: '#3a3038' }, { hue: [0.6, 0.7], bright: [0.35, 1], to: '#4c5a68' }, { hue: [0.2, 0.3], to: '#f1f5f9' }], clips: { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, height: 1.8, stride: 0.45 },
    iceBallista: { file: 'kenney-castle-kit/Models/GLB format/siege-ballista.glb', dyes: [{ hue: [0.55, 0.63], strong: [0.45, 1], to: 'team' }, { hue: [0.6, 0.72], to: 'team' }, { bright: [0.5, 1], to: '#a9835f' }, { to: '#86664c' }], clips: { walk: { seconds: 1, swings: [{ node: 'wheel', axis: 'z', degrees: [0, -180, -360] }] }, attack: { seconds: 1, swings: [{ node: 'siege-ballista', axis: 'z', degrees: [0, 0, 7, 3, 0] }] } }, height: 1.1, stride: 0.5, turns: 0, shot: 'frost' },
    frostDrake: { file: `${MONSTER}Flying/glTF/Dragon_Evolved.gltf`, dyes: [{ hue: [0.8, 0.97], to: 'team' }, { hue: [0, 0.15], to: '#d3e2ea' }, { hue: [0.6, 0.7], bright: [0.4, 1], to: '#54687a' }], clips: { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, height: 1.2, stride: 0.35, aloft: 1.9, shot: 'frost' },
    frostGiant: { file: `${MONSTER}Big/glTF/BlueDemon.gltf`, dyes: [{ hue: [0.02, 0.15], strong: [0.3, 1], to: '#8a6a4c' }, { hue: [0.5, 0.65], strong: [0.2, 1], to: '#e2edf2' }], holds: [drapes('rags', { at: 'Torso', size: 1.05, upright: [0, 0.52, 0.02] }), crowned('shards', GLOW, { at: 'Torso', upright: [0, 0.1, 0] })], clips: GIANT, height: 2, stride: 0.42, shot: 'frost' },
    oldWinter: { file: `${MONSTER}Big/glTF/Orc.gltf`, without: /Weapon/, triangles: 5200, dyes: [{ strong: [0, 0.2], bright: [0.4, 1], to: '#f2f7fb' }, { hue: [0.45, 0.65], to: '#c8f4ff' }, { hue: [0.2, 0.42], to: '#b9ccd6' }, { to: '#7f98ac' }], holds: [crowned('winter', GLOW, { at: 'Head', upright: [0, 0, -0.05] }), cape('train', { Hem: '#f2f7fb' }, { at: 'Torso', size: 1.2, upright: [0, 0.3, -0.3] }), crowned('shards', GLOW, { at: 'Torso', upright: [0, 0.15, 0], size: 1.15 })], clips: GIANT, height: 2.55, stride: 0.34, shot: 'frost' },
  },
  buildings: grounded({
    castle: { ...own('northern-castle', 4.3, [0, 0, 0], { Shade: '#b9cbda', Snow: '#eef4f9', Frost: '#d5e2ec', Timber: '#94705a', Beam: '#6b4f3a', Rock: '#aab6c2', Glint: '#c8f4ff', Glow: '#ffc861' }), triangles: 11000, extras: [pine(1.95, 1.45, 0.6), pine(-1.95, 1.45, 0.5)] },
    treasury: timber('Storage_SecondAge_Level1', [{ file: `${RTS}Resource_Gold_2.glb`, at: [0.6, 0, 0.6], width: 0.7, triangles: 400 }]),
    wolfDen: timber('Houses_SecondAge_3_Level1', [rock(0.7, 0.7, 0.5), pine(-0.75, 0.7, 0.5)]),
    oxFold: timber('Farm_SecondAge_Level2', [logs(0.6, 0.75, 0.6)]),
    axeLodge: timber('Archery_SecondAge_Level2', [logs(0.7, 0.75, 0.6)]),
    meadHall: timber('Barracks_SecondAge_Level3', [pine(0.8, 0.8, 0.5)]),
    runeHut: timber('Houses_SecondAge_2_Level2', [crystal(0.7, 0.7, 0.55), shard(-0.75, 0.7, 0.35)]),
    frozenShrine: timber('Temple_SecondAge_Level2', [shard(0.8, 0.75, 0.45), shard(-0.8, 0.75, 0.4, 2)]),
    ballistaShed: timber('Barracks_SecondAge_Level1', [logs(-0.6, 0.8, 0.7)]),
    yetiCave: timber('Mine', [shard(0.75, 0.7, 0.4), flag(-0.7, 0.7), standard(0.4, 0.55, 0.9), standard(-0.5, -0.4, 0.9)]),
    drakeRoost: timber('TowerHouse_SecondAge', [rock(0.75, 0.7, 0.5), shard(-0.75, 0.7, 0.4)]),
    frostWatch: timber('WatchTower_SecondAge_Level2', [shard(0.6, 0.6, 0.35), standard(-0.6, 0.6, 0.7)], { width: 1.6, shot: 'frost' }),
    stormTotem: { ...shard(0, 0, 1.4), width: 1.4, extras: [crystal(0, 0, 1.8), shard(0.6, 0.2, 0.7, 1), shard(-0.55, 0.25, 0.8, 2), flag(0.82, 0.45, 0.6), flag(-0.82, 0.45, 0.6)], shot: 'frost' },
    giantsHollow: timber('Mine', [own('tusks', 1.95, [0, 0, 0.4]), peak(-0.55, -0.45, 1), peak(0.55, -0.45, 1), own('iceblock', 0.7, [0, 1.15, 0.05], GLOW), standard(0.78, 0.55, 0.55), standard(-0.78, 0.55, 0.55), standard(0, -0.85, 0.75)]),
    wintersHall: timber('Mine', [own('tusks', 1.95, [0, 0, 0.45]), own('glacier', 1.95, [0, 0.15, -0.25], GLOW), roof(-0.7, 1.35, 0.1, 0.55), roof(0.7, 1.4, 0.1, 0.55), roof(0, 2.5, -0.2, 0.8)]),
    iceHurler: { ...own('plinth', 1.95, [0, 0, 0], GLOW), aims: true, extras: [...hurler(0.1, 0.28, 0, 1.6), standard(0.1, -0.7, 0.75), shard(0.75, 0.7, 0.35), shard(-0.7, 0.7, 0.3, 1)] },
    glacierHurler: { ...own('plinth', 1.95, [0, 0, 0], GLOW), aims: true, extras: [own('glacier', 1, [0.05, 0.2, 0], GLOW), ...hurler(0.12, 0.28, 0.58, 1.5), ...hurler(0.12, 0.28, -0.58, 1.5), standard(-0.75, 0.05, 0.6)] },
    snowFont: { ...own('snowfont', 1.9, [0, 0, 0], GLOW) },
    snowballer: { ...own('slinger', 1.95, [0, 0, 0], GLOW), aims: true, extras: [flag(0.75, 0.75, 0.5), standard(0.45, -0.7, 0.75)] },
    heartOfWinter: { ...own('winterheart', 1.95, [0, 0, 0], GLOW), extras: [flag(-0.55, 0.85), flag(0.55, 0.85), flag(0, -0.85)] },
  }, /^(castle|iceHurler|glacierHurler|snowFont|snowballer)$/),
};
