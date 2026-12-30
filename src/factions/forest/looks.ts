import type { BuildingLook, Dye, Looks, ModelLook } from '../../render/looks';
import { blanket, cape, crowned, drapes, own, roof, standard, wears } from '../../render/looks';

const KAY = 'kaykit-adventurers/Characters/gltf/', HOODED = `${KAY}Rogue_Hooded.glb`, WEAPON = 'kaykit-fantasy-weapons/Assets/gltf/', MONSTER = 'quaternius-ultimate-monsters/', STAG = 'quaternius-animated-animals/Stag.glb';
const WILD = 'kaykit-medieval-hexagon/Assets/gltf/decoration/nature/', PROPS = 'kaykit-medieval-hexagon/Assets/gltf/decoration/props/', MUSHROOM = 'quaternius-stylized-nature-megakit/glTF/Mushroom_Common.gltf';
const WARRIOR = { idle: 'Idle', walk: 'Running_A', attack: '1H_Melee_Attack_Chop', death: 'Death_A' }, BOW = { idle: 'Idle_A', walk: 'Running_A', attack: 'Ranged_Bow_Release', death: 'Death_A' };
const STAGGERS = { idle: 'Idle', walk: 'Gallop', attack: 'Attack_Headbutt', death: 'Death' };

/** Blue roofs take the colour of the team, stone turns mossy and plaster like bark. */
const MOSSY: Dye[] = [{ hue: [0.52, 0.7], strong: [0.25, 1], to: 'team' }, { strong: [0, 0.22], to: '#7d9560' }];
/** Amber instead of staring white. */
const EYES: Dye = { hue: [0.55, 0.75], strong: [0.04, 0.2], bright: [0.4, 0.75], to: '#a8782a' };
const LEAF: Dye[] = [{ hue: [0.2, 0.5], to: '#4f8f3a' }];
const CAP: Dye[] = [{ bright: [0.45, 1], to: 'team' }, { to: '#d8c8a0' }];
type Extra = NonNullable<BuildingLook['extras']>[number];
const tree = (kind: 'A' | 'B', x: number, z: number, width = 0.6): Extra => ({ file: `${WILD}tree_single_${kind}.gltf`, dyes: LEAF, at: [x, 0, z], width });
const rock = (kind: string, x: number, z: number, width = 0.4): Extra => ({ file: `${WILD}rock_single_${kind}.gltf`, dyes: [{ to: '#7f8f6a' }], at: [x, 0, z], width });
const cap = (x: number, z: number, width = 0.4, dyes = CAP): Extra => ({ file: MUSHROOM, dyes, light: 1.15, at: [x, 0, z], width, triangles: 300 });
const flag = (x: number, z: number, y = 0): Extra => ({ file: `${PROPS}flag_blue.gltf`, dyes: MOSSY, at: [x, y, z], width: 0.8 });
const banner = (x: number, z: number, width = 0.5): Extra => ({ file: `${PROPS}flag_blue.gltf`, dyes: MOSSY, at: [x, 0, z], width: width * 1.1, turn: 0.9 });
/** A tent of the team's cloth. */
const tent = (x: number, z: number, width: number, turn = 0, y = 0): Extra => ({ file: `${PROPS}tent.gltf`, dyes: [{ bright: [0.5, 1], to: 'team' }, { to: '#7a6a3c' }], at: [x, y, z], width, turn });
const BARK: Dye[] = [{ material: /Main|Red|Fabric|Yellow/, to: 'team' }, { material: /Green/, to: '#5f9a3e' }, { material: /Stone/, to: '#7f8f6a' }, { material: /Wood_Light/, to: '#b59a5e' }, { material: /Wood/, to: '#7a6a3c' }, { material: /Dirt/, to: '#5e6b34' }];
const lodge = (name: string, extras: Extra[], more: Partial<BuildingLook & ModelLook> = {}): BuildingLook => ({ file: `quaternius-fantasy-rts/${name}.glb`, dyes: BARK, width: 1.9, extras, ...more });

const MOON = { Glow: '#fff3bf', Silver: '#dfe6ee', Hem: '#d9dce2' }, STAR = { Glow: '#ffe884' };

export const FOREST_LOOKS: Looks = {
  units: {
    glenstag: { file: STAG, dyes: [{ material: /003/, to: 'team' }, { part: /Horns/, to: '#d8c49a' }, { bright: [0.3, 1], to: '#a8683a' }], holds: [blanket('Torso2', 1.75, [0, 0.15, -0.4])], clips: STAGGERS, height: 1.5, stride: 0.35 },
    spiritStag: { file: STAG, dyes: [{ part: /Horns/, to: 'team' }, { material: /003/, to: 'team' }, { to: '#a4cfc6' }], holds: [blanket('Torso2', 1.75, [0, 0.15, -0.4])], clips: STAGGERS, height: 1.65, stride: 0.35 },
    thornbow: { file: `${KAY}Rogue.glb`, without: /Knife|Crossbow|Throwable/, dyes: [{ part: /Cape/, to: 'team' }, { part: /Head/, hue: [0.02, 0.06], strong: [0.3, 1], bright: [0, 0.5], to: '#8a4a22' }, { hue: [0.3, 0.6], strong: [0.25, 1], to: '#5f8a3a' }], holds: [wears('cap'), { file: `${WEAPON}bow_A_withString.gltf`, at: 'handslot.l' }], clips: BOW, height: 1.15, stride: 0.55, lands: 0.25, shot: 'arrow' },
    windbow: { file: `${KAY}Mage.glb`, without: /Hat|Wand|Staff|Spellbook/, dyes: [{ part: /Cape/, to: 'team' }, { part: /Head/, bright: [0, 0.3], to: '#efe6cf' }, { hue: [0.55, 0.8], to: '#f2efdc' }], holds: [wears('crown'), { file: `${WEAPON}bow_B_withString.gltf`, at: 'handslot.l', size: 1.25 }], clips: BOW, height: 1.42, stride: 0.5, lands: 0.25, shot: 'leaf' },
    nightblade: { file: HOODED, without: /Crossbow|Throwable/, dyes: [{ part: /Hooded|Cape/, hue: [0.2, 0.6], to: '#3b3352' }, { hue: [0.3, 0.6], strong: [0.25, 1], to: '#4a4066' }], holds: [drapes('scarf')], clips: { ...WARRIOR, attack: 'Dualwield_Melee_Attack_Slice' }, height: 1.25, stride: 0.55 },
    grovekeeper: { file: `${KAY}Mage.glb`, without: /Hat|Wand|Staff|Spellbook/, dyes: [{ part: /Cape/, to: 'team' }, { part: /Head/, bright: [0, 0.3], to: '#c07a3c' }, { hue: [0.55, 0.8], to: '#7fae4c' }], holds: [wears('antlers'), drapes('mantle'), { file: `${WEAPON}staff_C.gltf`, at: 'handslot.r' }], clips: { ...WARRIOR, walk: 'Walking_A', attack: 'Spellcast_Raise' }, height: 1.3, stride: 0.65, lands: 0.45, shot: 'leaf' },
    mosscap: { file: `${MONSTER}Big/glTF/MushroomKing.gltf`, dyes: [{ hue: [0.45, 0.65], strong: [0.3, 1], to: 'team' }, EYES, { hue: [0.02, 0.15], to: '#a08a64' }], clips: { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, height: 1.9, stride: 0.4 },
    dewwing: { file: `${MONSTER}Flying/glTF/Armabee_Evolved.gltf`, dyes: [{ hue: [0.1, 0.18], strong: [0.5, 1], to: 'team' }, { bright: [0, 0.2], to: '#93ad55' }, EYES, { strong: [0, 0.03], bright: [0.4, 0.6], to: '#cfe0a0' }], clips: { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, height: 1.15, stride: 0.35, aloft: 1.9, shot: 'leaf' },
    sporeling: { file: `${MONSTER}Blob/glTF/Mushnub_Evolved.gltf`, dyes: [{ hue: [0.45, 0.65], strong: [0.3, 1], to: 'team' }, EYES, { hue: [0.02, 0.09], to: '#a08a64' }, { hue: [0.09, 0.16], strong: [0.5, 1], to: '#a8975c' }], clips: { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front', death: 'Death' }, height: 1.3, stride: 0.6, lands: 0.4, shot: 'soul' },
    moonArcher: { file: HOODED, without: /Knife|Crossbow|Throwable|Cape/, triangles: 5200, dyes: [{ hue: [0.3, 0.6], strong: [0.15, 1], to: '#e4e5ea' }, { strong: [0, 0.3], to: '#c4c6d0' }, { hue: [0.02, 0.12], bright: [0, 0.5], to: '#5a5f8a' }], holds: [crowned('moonhorns', MOON), cape('train', MOON), drapes('mantle', { size: 0.95 }), { file: 'own/moonbow.gltf', at: 'handslot.l', dyes: [{ material: /Glow/, to: '#fff3bf' }, { to: '#ffffff' }] }], clips: BOW, height: 2.1, stride: 0.35, lands: 0.25, shot: 'arrow' },
  },
  buildings: {
    castle: lodge('Wonder_FirstAge_Level3', [...[-1, 1].flatMap((side) => [roof(side * 1.7, 1.75, -1.62, 1.15), roof(side * 1.7, 1.75, 1.62, 1.15), standard(side * 0.95, 2.15, 0.9)]), roof(0, 2.9, -0.35, 1.9), tree('A', 2.25, 0, 0.9), tree('B', -2.25, 0, 0.9)], { width: 4.2, triangles: 11000 }),
    treasury: lodge('Storage_FirstAge_Level1', [{ file: 'quaternius-fantasy-rts/Resource_Gold_2.glb', width: 0.7, at: [0.6, 0, 0.7], triangles: 400 }, tree('B', -0.75, -0.7), banner(-0.6, 0.75), tent(-0.55, 0.1, 0.75)]),
    stagGlade: lodge('Farm_FirstAge_Level1', [tree('A', 0.7, -0.65, 0.8), tree('B', -0.7, -0.7, 0.8), rock('A', 0.7, 0.7), rock('B', -0.75, 0.6), banner(0, 0.55, 0.6), tent(0, -0.2, 0.8)], { width: 1.6 }),
    spiritGlade: { file: `${WILD}rock_single_E.gltf`, dyes: [{ to: '#8fae9a' }], width: 0.9, extras: [tree('A', 0.7, -0.6, 0.8), tree('A', -0.7, -0.6, 0.8), rock('C', 0.75, 0.5, 0.5), rock('D', -0.75, 0.5, 0.5), cap(0.3, 0.7, 0.45), banner(-0.3, 0.6, 0.55), standard(-0.6, 0.1, 0.7), standard(0.6, 0.1, 0.7)] },
    bowLodge: lodge('Archery_FirstAge_Level2', [tree('A', -0.75, 0.7, 0.5), banner(0.6, 0.75), standard(-0.1, 0.85, 0.65)]),
    windLodge: lodge('Windmill_FirstAge', [tree('B', 0.75, -0.7), tree('A', -0.75, 0.7, 0.45), banner(0.65, 0.65)]),
    duskDen: { file: `${WILD}mountain_A_grass_trees.gltf`, dyes: [{ hue: [0.12, 0.6], strong: [0.2, 1], to: '#5a8a3a' }, { to: '#7d9560' }], width: 1.7, extras: [tree('B', 0.7, 0.65, 0.7), tree('B', -0.75, 0.6), standard(0.3, -0.85, 0.7), banner(0, 0.8, 0.6), tent(0.1, 0.65, 0.75), standard(-0.7, 0.1, 0.7)] },
    sporeGarden: lodge('Houses_FirstAge_1_Level1', [cap(0.62, 0.62, 1), cap(-0.65, 0.6, 0.85), cap(0.7, -0.5, 0.8), cap(-0.7, -0.55, 0.7)], { width: 1.2 }),
    dewTree: lodge('Houses_FirstAge_3_Level2', [tree('A', 0.6, 0.6, 0.95), tree('B', -0.75, -0.6, 0.6), banner(-0.6, 0.7), tent(0.7, -0.35, 0.75), tent(-0.15, 0.75, 0.7)]),
    rootCircle: { file: `${WILD}tree_single_B.gltf`, dyes: LEAF, width: 1.15, extras: [rock('C', 0.75, 0.55), rock('D', -0.75, 0.5), rock('A', 0.8, -0.35), rock('B', -0.8, -0.4), rock('A', 0, 0.8, 0.35), flag(0.35, 0.75), flag(-0.45, 0.8), standard(-0.65, 0.1, 0.7), standard(0.65, 0.1, 0.7)], shot: 'leaf' },
    mossHall: lodge('Barracks_FirstAge_Level3', [cap(0.75, 0.75, 0.8), cap(-0.8, 0.75, 0.7), tree('B', 0.75, -0.75, 0.6), banner(0, 0.85)]),
    wispTower: lodge('WatchTower_FirstAge_Level2', [tree('B', 0.6, 0.45, 0.5), cap(-0.55, 0.5, 0.5), roof(0, 2.75, 0, 1.15), banner(0, 0.65, 0.5)], { width: 1.1, shot: 'soul' }),
    thornStone: { file: 'kaykit-halloween/Assets/gltf/pillar.gltf', dyes: [{ to: '#7f8f6a' }], width: 0.5, extras: [rock('E', -0.55, -0.4, 0.8), rock('C', 0.6, -0.45, 0.6), tree('A', 0.65, 0.45, 0.45), cap(-0.6, 0.55, 0.65), flag(0.2, 0.6)], shot: 'leaf' },
    moonCourt: lodge('Windmill_FirstAge', [own('moonyard', 1.95, [0, 0, 0], MOON), own('moon', 1.15, [0, 2.1, 0], MOON), tree('B', 0.82, 0, 0.4), tree('A', -0.82, 0, 0.4)], { width: 1.7 }),
    motherTree: { ...own('mothertree', 1.95, [0, 0, 0], { Glow: '#ffe884' }) },
    barkCircle: { ...own('barkring', 1.9, [0, 0, 0], { Glow: '#b8ff7a' }) },
    starfall: { ...own('starring', 1.95, [0, 0, 0], STAR) },
  },
};
