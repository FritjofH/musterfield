import type { BuildingLook, Dye, Looks, ModelLook } from '../../render/looks';
import { cape, crowned, drapes, own, standard } from '../../render/looks';

const SKELETON = 'kaykit-skeletons/Characters/gltf/Skeleton_', BONE_GEAR = 'kaykit-skeletons/Assets/gltf/Skeleton_', ADVENTURER = 'kaykit-adventurers/Characters/gltf/', WEAPON = 'kaykit-fantasy-weapons/Assets/gltf/';
const ZOMBIE = 'quaternius-zombie-apocalypse/Characters/glTF/Zombie_', FLYER = 'quaternius-ultimate-monsters/Flying/glTF/', HEX = 'kaykit-medieval-hexagon/Assets/gltf/buildings/blue/building_', GRAVE = 'kaykit-halloween/Assets/gltf/';
const BONES = { idle: 'Idle_Combat', walk: 'Walking_D_Skeletons', attack: '1H_Melee_Attack_Chop', death: 'Death_C_Skeletons' };
const ROTTEN = { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' };
const FLIES = { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' };
/** Blue roofs and cloth take the colour of the team; stone turns to dusk and wood to old coffins. */
const DUSK: Dye[] = [{ hue: [0.52, 0.7], strong: [0.25, 1], to: 'team' }, { hue: [0.2, 0.5], to: '#5d6350' }, { strong: [0, 0.25], to: '#8d849c' }, { to: '#6b5560' }];
const OLD: Dye[] = [{ strong: [0, 0.25], to: '#a39bae' }];
const TEAM: Dye[] = [{ strong: [0, 0.12], to: '#8d849c' }, { to: 'team' }], PLUM: Dye = { hue: [0.85, 1], strong: [0.3, 1], to: '#5b4a68' }, PALE: Dye = { hue: [0.04, 0.09], strong: [0.6, 1], bright: [0.62, 1], to: '#d3cbd8' };
const CRYPT: Dye[] = [{ hue: [0.02, 0.1], to: 'team' }, ...OLD];
const extra = (file: string, width: number, x: number, z: number, more: Partial<ModelLook & { turn: number }> = {}) => ({ file: `${GRAVE}${file}.gltf`, width, at: [x, 0, z] as [number, number, number], dyes: OLD, triangles: 400, ...more });
const DUNGEON = 'kaykit-dungeon/Assets/gltf/';
type Extra = NonNullable<BuildingLook['extras']>[number];
const stone = (file: string, width: number, x: number, z: number): Extra => ({ file: `${DUNGEON}${file}.gltf.glb`, dyes: OLD, width, at: [x, 0, z], triangles: 500 });
const banner = (x: number, z: number, width: number): Extra => standard(x, z, width, 'tatters');
const YARD = 'kenney-graveyard-kit/Models/GLB format/', RUIN: Dye[] = [{ hue: [0.2, 0.5], to: '#5d6350' }, { hue: [0.02, 0.12], strong: [0.3, 1], to: '#6b5560' }, { to: '#8d849c' }];
const yard = (file: string, width: number, x: number, z: number, y = 0, turn = 0): Extra => ({ file: `${YARD}${file}.glb`, dyes: RUIN, width, at: [x, y, z], turn });
const tatters = (x: number, z: number, width = 0.75): Extra => standard(x, z, width, 'tatters');
/** A pointed tower in the colours of the team. */
const spire = (x: number, z: number, width: number): Extra => ({ file: 'kenney-tower-defense-kit/Models/GLB format/tower-square-build-f.glb', dyes: [{ hue: [0.6, 0.85], strong: [0.3, 1], to: 'team' }, { to: '#7b7289' }], width, at: [x, 0, z] });
const house = (file: string, extras: BuildingLook['extras'] = [], width = 1.95): BuildingLook => ({ file: `${HEX}${file}_blue.gltf`, dyes: DUSK, width, extras });

const DEAD = { Stone: '#8d849c', Glow: '#a4ff6a', Gold: '#c9b26a' }, SOUL = { Glow: '#7dffd0', Gold: '#c9b26a' };
const bone = (kind: 'A' | 'B' | 'C', width: number, x: number, y: number, z: number, turn: number): Extra => ({ ...extra(`bone_${kind}`, width, x, z, { turn, dyes: undefined }), at: [x, y, z] });
const skull = (width: number, x: number, y: number, z: number, turn = 0): Extra => ({ ...extra('skull', width, x, z, { turn, dyes: undefined }), at: [x, y, z] });
/** The crypt that the dead have built on, under ribs as high as its roof. */
const nave = (ribs: number): Extra[] => [yard('crypt-small-roof', 1.05, 0, -0.38, 0.69), yard('crypt-small', 0.62, 0, 0.5, 0.69), own('ribs', ribs, [0, 0, -0.15])];

const GROUND = (name: string): Extra => own('undead-ground', name === 'castle' ? 4.5 : 1.98, [0, 0, 0], { Loam: '#574d62', Clod: '#665b70', Dust: '#776b7e', Stone: '#8d849c' });
/** Every building stands on ground of its own, so that its loose pieces are one thing. */
const grounded = (buildings: Looks['buildings'], own: RegExp): Looks['buildings'] => Object.fromEntries(Object.entries(buildings).map(([name, look]) => [name, own.test(name) ? look : { ...look, extras: [...(look.extras ?? []), GROUND(name)] }]));

const SOUL_STONE = { ...SOUL, Stone: '#a79db4' };
export const UNDEAD_LOOKS: Looks = {
  units: {
    shambler: { file: `${ZOMBIE}Basic.gltf`, dyes: [{ hue: [0.5, 0.62], strong: [0.15, 1], to: 'team' }, { hue: [0.2, 0.3], to: '#8c9a76' }, { hue: [0.12, 0.2], to: '#a08d80' }, { strong: [0, 0.15], bright: [0, 0.2], to: '#5a5058' }, { hue: [0.85, 1.05], to: '#8a4a55' }], holds: [drapes('rags', { at: 'Neck', size: 0.5, upright: [0, 0.06, 0] })], clips: ROTTEN, height: 1.25, stride: 0.7 },
    rotbelly: { file: `${ZOMBIE}Chubby.gltf`, dyes: [{ hue: [0.05, 0.1], to: 'team' }, { hue: [0.6, 0.7], to: '#8a8f72' }, { hue: [0.1, 0.2], to: '#b5a58c' }, { strong: [0, 0.1], bright: [0, 0.2], to: '#7d6a58' }, { hue: [0.85, 1], to: '#8a4a55' }], holds: [drapes('rags', { at: 'Neck', size: 0.62, upright: [0, 0.02, 0] })], clips: ROTTEN, height: 1.5, stride: 0.6 },
    boneArcher: { file: `${SKELETON}Rogue.glb`, dyes: [{ part: /Hood|Cape/, to: 'team' }, PLUM], holds: [{ file: `${BONE_GEAR}Crossbow.gltf`, at: 'handslot.r' }], clips: { ...BONES, walk: 'Walking_A', attack: '2H_Ranged_Shoot' }, height: 1.25, stride: 0.7, lands: 0.3, shot: 'arrow' },
    gravecaller: { file: `${SKELETON}Mage.glb`, without: /Hat/, dyes: [{ hue: [0.85, 1], strong: [0.3, 1], to: 'team' }], holds: [{ file: `${BONE_GEAR}Staff.gltf`, at: 'handslot.r' }], clips: { ...BONES, attack: 'Spellcast_Shoot' }, height: 1.45, stride: 0.6, lands: 0.4, shot: 'soul' },
    risenBones: { file: `${SKELETON}Warrior.glb`, without: /Helmet/, dyes: [{ part: /Cloak/, to: 'team' }, PLUM], holds: [drapes('rags'), { file: `${BONE_GEAR}Blade.gltf`, at: 'handslot.r' }, { file: `${BONE_GEAR}Shield_Small_A.gltf`, at: 'handslot.l', dyes: TEAM }], clips: BONES, height: 1.2, stride: 0.7 },
    wailer: { file: `${FLYER}Ghost_Skull.gltf`, dyes: [{ hue: [0.75, 0.85], to: 'team' }, { to: '#d8cfc0' }], clips: { ...FLIES, attack: 'Punch' }, height: 1.4, stride: 0.4, aloft: 0.25, shot: 'soul' },
    nightkin: { file: `${ADVENTURER}Rogue.glb`, without: /Crossbow|Throwable/, dyes: [{ part: /Cape/, to: 'team' }, { part: /Body|Arm/, hue: [0.4, 0.5], to: 'team' }, PALE, { part: /Head/, hue: [0.02, 0.07], to: '#d6d2de' }, { hue: [0.02, 0.07], to: '#5b4458' }], clips: { idle: 'Idle', walk: 'Running_A', attack: 'Dualwield_Melee_Attack_Slice', death: 'Death_A' }, height: 1.3, stride: 0.5 },
    bloodCountess: { file: `${ADVENTURER}Mage.glb`, without: /Wand|Spellbook|Staff|Hat/, dyes: [{ part: /Cape/, to: 'team' }, PALE, { part: /Body|Arm/, hue: [0.62, 0.72], to: 'team' }, { part: /Body|Arm/, strong: [0, 0.3], to: '#4d3a55' }, { part: /Body/, hue: [0.03, 0.08], to: '#d0a850' }, { part: /Leg/, to: '#4d3a55' }], holds: [{ file: `${WEAPON}sword_E.gltf`, at: 'handslot.r', size: 0.7 }], clips: { idle: 'Idle', walk: 'Running_A', attack: '1H_Melee_Attack_Slice_Diagonal', death: 'Death_A' }, height: 1.55, stride: 0.45 },
    charnelGiant: { file: `${ZOMBIE}Arm.gltf`, dyes: [{ hue: [0.5, 0.62], strong: [0.15, 1], to: 'team' }, { hue: [0.08, 0.16], to: '#9a8078' }, { strong: [0, 0.1], bright: [0, 0.15], to: '#d8c25a' }, { to: '#6a5a60' }], holds: [drapes('rags', { at: 'Neck', size: 0.6, upright: [0, 0.1, 0] }), { file: `${BONE_GEAR}Shield_Large_A.gltf`, at: 'LowerArm.L', size: 0.75, dyes: TEAM }], clips: ROTTEN, height: 1.85, stride: 0.47 },
    barrowWyrm: { file: 'quaternius-animated-monsters/Dragon.glb', dyes: [{ material: /Wings/, to: 'team' }, { material: /Belly|Claws/, to: '#e6dcc4' }, { material: /Eyes/, to: '#9dff7a' }, { to: '#6f6a80' }], clips: { idle: 'Dragon_Flying', walk: 'Dragon_Flying', attack: 'Dragon_Flying', death: 'Dragon_Hit' }, height: 1.3, stride: 0.3, aloft: 1.7, shot: 'frost' },
    boneLord: { file: `${SKELETON}Mage.glb`, without: /Hat/, dyes: [{ hue: [0.85, 1], strong: [0.3, 1], to: '#4d3a55' }], holds: [crowned('horns'), drapes('rags', { size: 1.1 }), { file: `${WEAPON}scythe.gltf`, at: 'handslot.r', dyes: [{ strong: [0, 0.3], bright: [0.35, 1], to: '#a4ff6a' }, { to: '#4a3f52' }] }], clips: { ...BONES, attack: 'Spellcast_Shoot' }, height: 1.6, stride: 0.55, lands: 0.4, shot: 'soul' },
    paleKing: { file: `${SKELETON}Warrior.glb`, without: /Helmet|Cloak/, triangles: 5200, dyes: [PLUM, { part: /Eyes/, to: '#7dffd0' }, { strong: [0, 0.25], to: '#5b5370' }, { to: '#eef2e6' }], holds: [crowned('palecrown', SOUL), cape('train', { Hem: '#e6ecd8' }), { file: `${WEAPON}staff_D.gltf`, at: 'handslot.r', size: 1.2, dyes: [{ material: /glow/, to: '#7dffd0' }, { strong: [0.3, 1], to: '#c9b26a' }, { to: '#4a3f52' }] }], clips: { ...BONES, idle: 'Idle', walk: 'Walking_A', attack: 'Spellcast_Shoot' }, height: 2.4, stride: 0.4, lands: 0.4, shot: 'soul' },
  },
  buildings: grounded({
    castle: { file: `${GRAVE}crypt.gltf`, dyes: CRYPT, width: 2.9, triangles: 9000, extras: [...[-1, 1].flatMap((side) => [own('undead-claw', 1.55, [side * 1.62, 0, -1.35], SOUL_STONE), own('undead-claw', 1.0, [side * 1.6, 0, 1.35], SOUL_STONE)]), own('undead-ribs', 2.7, [0, 0.95, 0.15], DEAD), skull(1.05, 0, 1.5, 1.45), extra('arch_gate', 1.5, 0, 1.95), extra('tree_dead_large', 1.2, -0.2, -1.9)] },
    treasury: { file: `${GRAVE}coffin_decorated.gltf`, dyes: OLD, width: 1.35, turn: 0.5, extras: [{ file: `${DUNGEON}chest_gold.glb`, width: 0.7, at: [0.6, 0, 0.55] }, extra('candle_triple', 0.3, -0.75, 0.7), extra('fence', 1.6, 0, -0.85), banner(-0.7, -0.6, 0.45), tatters(0.1, -0.5, 0.85)] },
    restlessGraves: { file: `${GRAVE}grave_A.gltf`, dyes: OLD, width: 0.75, extras: [extra('grave_B', 0.75, -0.65, -0.45), extra('gravestone', 0.6, 0.65, -0.45), extra('grave_A_destroyed', 0.7, 0.65, 0.55), extra('gravemarker_A', 0.45, -0.65, 0.5), extra('fence', 1.8, 0, -0.9), extra('tree_dead_medium', 1, 0.05, -0.65), banner(-0.8, 0.05, 0.5), tatters(-0.25, -0.55, 0.85)] },
    festeringHouse: { file: 'kaykit-medieval-hexagon/Assets/gltf/buildings/neutral/building_destroyed.gltf', dyes: DUSK, width: 1.8, extras: [extra('coffin', 0.8, 0.6, 0.65, { turn: 0.7 }), extra('gravemarker_A', 0.35, -0.75, 0.75), extra('tree_dead_small', 0.6, -0.7, -0.6), banner(0.1, 0.8, 0.5), tatters(-0.5, 0.4, 0.77), tatters(0.55, -0.4, 0.77)] },
    boneRange: { file: `${GRAVE}ribcage.gltf`, dyes: OLD, width: 1.35, extras: [stone('wall_broken', 1.8, 0, -0.75), extra('post_skull', 0.3, -0.8, 0.7), extra('post_skull', 0.3, 0.8, 0.7), extra('skull', 0.4, 0.1, 0.8), banner(0.6, -0.55, 0.6), tatters(-0.65, -0.55, 0.77), tatters(0.55, -1, 0.8)] },
    callersChapel: { file: `${YARD}crypt-large.glb`, dyes: RUIN, width: 1.65, extras: [
      // The back still has its roof; the bell tower stands in front, and the walls around have fallen.
      yard('crypt-small-roof', 1.05, 0, -0.38, 0.69), yard('crypt-small', 0.62, 0, 0.5, 0.69), { ...yard('crypt-small-roof', 0.72, 0, 0.5, 1.13), dyes: [{ to: 'team' }] }, yard('cross', 0.3, 0, 0.5, 1.55),
      yard('stone-wall-damaged', 0.7, -0.78, 0.75), yard('debris', 0.45, 0.78, 0.35), yard('debris-wood', 0.4, -0.8, 0.1), yard('gravestone-cross-large', 0.3, 0.8, 0.85), extra('tree_dead_small', 0.7, 0.8, -0.65), banner(-0.35, 1, 0.5)] },
    weepingCloister: { file: `${GRAVE}arch_gate.gltf`, dyes: OLD, width: 1.8, extras: [extra('arch', 1.8, 0, -0.75), extra('fence', 1.4, -0.85, -0.35, { turn: Math.PI / 2 }), extra('fence', 1.4, 0.85, -0.35, { turn: Math.PI / 2 }), extra('shrine', 0.45, 0, -0.35), banner(-0.7, 0.35, 0.5), banner(0.7, 0.35, 0.5), tatters(-0.5, -0.1, 0.72), tatters(0.5, -0.1, 0.72)] },
    bloodCrypt: { file: `${GRAVE}crypt.gltf`, dyes: CRYPT, width: 1.7, extras: [extra('lantern_standing', 0.3, 0.8, 0.8), extra('coffin', 0.6, -0.65, 0.75)] },
    nightCourt: { file: `${DUNGEON}wall_archedwindow_gated.gltf.glb`, dyes: OLD, width: 1.7, extras: [spire(-0.65, -0.35, 0.75), spire(0.65, -0.35, 0.75), extra('lantern_standing', 0.35, 0.5, 0.75), extra('lantern_standing', 0.35, -0.5, 0.75), banner(0, 0.75, 0.6)] },
    charnelHouse: { file: `${DUNGEON}wall_broken.gltf.glb`, dyes: OLD, width: 1.8, extras: [extra('ribcage', 1, 0.4, 0.4), extra('skull', 0.6, -0.45, 0.45), extra('bone_A', 0.7, -0.3, 0.85), extra('skull', 0.4, -0.8, 0.15), extra('bone_C', 0.6, 0.5, -0.5), extra('post_skull', 0.35, -0.75, -0.6), banner(0.75, -0.45, 0.55), tatters(-0.75, -0.45, 0.9)] },
    wyrmBarrow: { file: 'kaykit-medieval-hexagon/Assets/gltf/decoration/nature/mountain_A.gltf', dyes: DUSK, width: 1.9, extras: [extra('ribcage', 1.15, 0.35, 0.65), extra('skull', 0.45, -0.6, 0.75), extra('tree_dead_medium', 0.8, -0.75, -0.5), banner(0.85, 0.3, 0.5), tatters(-0.7, 0.2, 0.85), tatters(0.75, -0.2, 0.85)] },
    soulLantern: { file: `${GRAVE}tree_dead_large_decorated.gltf`, dyes: OLD, width: 1.1, extras: [extra('candle_triple', 0.35, 0.5, 0.5), extra('skull_candle', 0.4, -0.5, 0.55), extra('gravemarker_B', 0.35, 0.6, -0.3), banner(-0.45, 0.05, 0.5), tatters(0.5, 0.15, 0.77)], shot: 'soul' },
    blackWell: { ...house('well', [extra('skull_candle', 0.35, 0.65, 0.6), extra('post_skull', 0.3, -0.7, 0.65), extra('bone_B', 0.4, 0.1, 0.8)], 1.5), shot: 'soul' },
    boneCathedral: { file: `${YARD}crypt-large.glb`, dyes: RUIN, width: 1.65, extras: [...nave(1.95), { ...yard('crypt-small-roof', 0.72, 0, 0.5, 1.13), dyes: [{ to: 'team' }] }, skull(0.5, 0, 1.5, 0.55), tatters(-0.75, 0.75, 0.7), tatters(0.75, 0.75, 0.7)] },
    paleThrone: { ...own('throne', 1.7, [0, 0, 0.1], { ...SOUL, Stone: '#7d7490' }), width: 1.7, extras: [own('ribs', 1.95, [0, 0, -0.2]), skull(0.8, 0, 0.74, 0.14), own('palecrown', 0.98, [0, 1.22, 0.14], SOUL), extra('candle_triple', 0.3, -0.42, 0.85), extra('candle_triple', 0.3, 0.42, 0.85), tatters(-0.76, 0.72, 0.7), tatters(0.76, 0.72, 0.7)] },
    bonePile: { ...own('mound', 1.9, [0, 0, 0], { Bone: '#b9ab8c' }), extras: [skull(0.55, 0, 0.55, 0.1, 0.3), skull(0.42, -0.5, 0.25, 0.42, -0.5), skull(0.42, 0.45, 0.22, 0.5, 0.6), skull(0.4, 0.4, 0.3, -0.45, 2.6), skull(0.4, -0.42, 0.32, -0.42, -2.4), bone('C', 0.8, -0.1, 0.32, 0.62, 0.4), bone('C', 0.75, 0.62, 0.28, 0, 1.3), bone('A', 0.6, -0.68, 0.26, -0.05, 1.9), bone('A', 0.6, 0.05, 0.4, -0.6, -0.3), tatters(-0.55, 0, 0.85), tatters(0.55, -0.2, 0.85)] },
    ossuary: { ...own('ossuary', 1.95, [0, 0, 0], { ...DEAD, Bone: '#b9ab8c' }), extras: [...[-0.66, 0, 0.66].flatMap((x) => [skull(0.52, x, 0.12, 0.68), skull(0.52, x, 0.12, -0.68, Math.PI)]), ...[-1, 1].map((s) => skull(0.52, s * 0.68, 0.12, 0, (s * Math.PI) / 2)), ...[-0.33, 0.33].flatMap((x) => [skull(0.52, x, 0.6, 0.34), skull(0.52, x, 0.6, -0.34, Math.PI)]), skull(0.72, 0, 1.08, 0, 0.35), own('palecrown', 0.7, [0, 1.52, 0], DEAD), ...[-1, 1].flatMap((x) => [tatters(x * 0.68, 0.36, 0.55), tatters(x * 0.68, -0.4, 0.55)])] },
    hungryPit: { ...own('pit', 1.95, [0, 0, 0], { ...DEAD, Glow: '#ff5a2a' }) },
    witheringSpire: { ...own('wither', 1.9, [0, 0, 0], { ...DEAD, Stone: '#574c6b' }) },
  }, /^(hungryPit|ossuary)$/),
};
