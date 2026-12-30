import type { BuildingLook, Dye, Held, Looks, UnitLook } from '../../render/looks';
import { own, stuff, sized } from '../../render/looks';

const CUTE = 'quaternius-cute-monsters/', MONSTER = 'quaternius-ultimate-monsters/', SPACE = 'quaternius-space-kit/', VILLAGE = 'quaternius-medieval-village/';
const VIOLET = '#8a63ab', PLUM = '#5d4374', SAP = '#352a40', SULPHUR = '#e6d54c', FUNGUS = '#dfd2bb', AMBER = '#f2a52e', GLOW = '#fbf08a';
/** What the Blight is made of. Its own dark is lighter than real black, or it would be lost on dark ground. */
const ROT: Record<string, string> = { Violet: VIOLET, Plum: PLUM, Sap: SAP, Sulphur: SULPHUR, Fungus: FUNGUS, Amber: AMBER, Glow: GLOW, Tar: '#1b1523', Stain: '#4b3a5a', Mist: '#c9b8dc' };
const grows = (part: string, at: string, upright: [number, number, number] = [0, 0, 0], size = 1): Held => ({ file: `own/blight-${part}.gltf`, at, size, upright, dyes: stuff(ROT) });

const BITES = { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front', death: 'Death' }, BUZZES = { ...BITES, idle: 'Flying', walk: 'Flying' };
const EYES: Dye = { strong: [0, 0.2], to: SULPHUR };
/** Slow and wide, as moths fly, whatever the clip of the bee does with its shoulders. */
const FLUTTER: UnitLook['flaps'] = { seconds: 0.55, swings: [{ node: 'Wing1L', axis: 'z', degrees: [16, 0, -24, -8, 16] }, { node: 'Wing1R', axis: 'z', degrees: [-16, 0, 24, 8, -16] }] };
const wings = (kind: 'ash' | 'dusk'): Held[] => [grows(`${kind}left`, 'Wing1L', [-0.12, 0.22, 0]), grows(`${kind}right`, 'Wing1R', [0.12, 0.22, 0])];

type Extra = NonNullable<BuildingLook['extras']>[number];
const plant = (file: string, width: number, x: number, z: number, dyes: Dye[], more: Partial<Extra> = {}): Extra => ({ file: `${SPACE}${file}.gltf`, width, at: [x, 0, z], dyes, triangles: 700, ...more });
const LAMP: Dye[] = [{ hue: [0.1, 0.2], to: GLOW }, { to: VIOLET }], BULB: Dye[] = [{ hue: [0.02, 0.15], to: SULPHUR }, { to: SAP }], SPIKES: Dye[] = [{ hue: [0.2, 0.4], to: SULPHUR }, { to: VIOLET }];
const grown = (part: string, extras: Extra[] = [], more: Partial<BuildingLook> = {}): BuildingLook => ({ ...own(`blight-${part}`, 1.94, [0, 0, 0], ROT), width: 1.94, extras, ...more });

const CART = 'quaternius-modular-ruins/Cart.glb', POT = `${VILLAGE}Cauldron.glb`, pots = (soup: string): Dye[] => [{ material: /Soup/, to: soup }, { material: /Orange/, to: SULPHUR }, { material: /Stone/, to: '#a27cc4' }, { to: PLUM }];
/** The pot itself carries the colour of the team. It is dark iron at first, so all of it is made much lighter, and the other colours are asked for darker. */
const TEAMPOT = (soup: string): Dye[] => [{ material: /Soup/, to: soup }, { material: /Orange/, to: '#8a7a1c' }, { material: /Stone/, to: 'team' }, { to: '#2b2135' }];
const beam = (x: number, size: number, z = 0): Held => ({ file: 'quaternius-nature/WoodLog.glb', at: 'Cauldron', size, upright: [x, 0.06, z], dyes: [{ material: /Top/, to: SULPHUR }, { material: /Bottom/, to: FUNGUS }, { to: VIOLET }] });
const axle = (z: number, part = 'wheels'): Held => grows(part, 'Cauldron', [0, 0.1, z], 0.16);
const rolls = (tip: number): UnitLook['clips'] => ({
  walk: { seconds: 1, swings: [{ node: 'part', axis: 'x', degrees: [0, 120, 240, 360] }, { node: 'Cauldron', axis: 'z', degrees: [0, 2.5, 0, -2.5, 0] }] },
  attack: { seconds: 1, swings: [{ node: 'Cauldron', axis: 'x', degrees: [0, -tip * 0.4, tip, tip * 0.4, 0] }] },
});

export const BLIGHT_LOOKS: Looks = {
  units: sized(1.45, {
    rotwood: { file: `${CUTE}Tree.gltf`, dyes: [EYES, { to: PLUM }], light: 1.25, holds: [grows('rotcrown', 'Head3'), grows('rotsteps', 'Body')], clips: { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front' }, height: 1.1, stride: 0.7, lands: 0.55 },
    blackBramble: { file: `${MONSTER}Blob/glTF/Alien.gltf`, dyes: [{ hue: [0.2, 0.45], strong: [0.2, 1], to: '#c3a3dd' }, { strong: [0.2, 1], to: VIOLET }], holds: [grows('thorns', 'Head', [0, 0, -0.28], 0.96), grows('blooms', 'Head2', [0, 0, -0.2])], clips: BITES, height: 1.02, stride: 0.65, lands: 0.55 },
    heartrot: { file: `${CUTE}Tree.gltf`, triangles: 5200, dyes: [{ strong: [0, 0.2], to: AMBER }, { to: SAP }], light: 1.2, holds: [grows('hearthollow', 'Body'), grows('rootcrown', 'Head3'), grows('roottrain', 'Body')], clips: { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front' }, height: 1.47, stride: 0.43, lands: 0.55 },
    gloomWalker: { file: `${CUTE}Alien.gltf`, dyes: [{ strong: [0, 0.2], bright: [0.5, 1], to: GLOW }, { strong: [0.2, 1], to: VIOLET }], holds: [grows('gloomcloak', 'Body')], clips: BITES, height: 0.738, stride: 0.85, lands: 0.55, shot: 'soul' },
    gloomHerald: { file: `${MONSTER}Big/glTF/Alien.gltf`, dyes: [{ hue: [0.2, 0.45], strong: [0.2, 1], to: SULPHUR }, { strong: [0.2, 1], to: VIOLET }], light: 1.3, holds: [grows('heraldhood', 'Torso', [0, 0.5, 0]), grows('sporestaff', 'Index1L')], clips: { ...BITES, attack: 'Punch' }, height: 1.1, stride: 0.55, lands: 0.45, shot: 'soul' },
    ashMoth: { file: `${CUTE}Bee.gltf`, dyes: [{ hue: [0.4, 0.6], to: FUNGUS }, { bright: [0.06, 1], to: '#dccfe2' }], holds: [...wings('ash'), grows('feelers', 'Head2'), grows('ashbody', 'Body')], clips: BUZZES, flaps: FLUTTER, height: 0.6, stride: 0.4, lands: 0.3, aloft: 1.7, shot: 'fire' },
    duskMoth: { file: 'quaternius-platformer/Bee.glb', dyes: [{ material: /Wings/, to: SULPHUR }, { material: /Main/, to: VIOLET }, { material: /Tongue/, to: AMBER }, { material: /Teeth/, to: FUNGUS }], holds: [...wings('dusk'), grows('greatfeelers', 'Head2'), grows('duskbody', 'Body')], clips: BUZZES, flaps: FLUTTER, height: 0.7, stride: 0.35, lands: 0.3, aloft: 1.9, shot: 'fire' },
    tarCart: { file: POT, dyes: TEAMPOT('#0b080e'), light: 5, vivid: 0, holds: [beam(-0.12, 0.2), beam(0.12, 0.2), axle(0)], clips: rolls(14), height: 0.394, stride: 0.74, lands: 0.5, shot: 'stone' },
    tarWagon: { file: POT, dyes: TEAMPOT('#8a4a0c'), light: 5, vivid: 0, triangles: 5400, holds: [{ file: POT, at: 'Cauldron', size: 0.85, upright: [0, 0.03, -0.33], dyes: pots('#ffb347') }, { file: `${SPACE}Tree_Spikes_1.gltf`, at: 'Cauldron', size: 0.07, upright: [0, 0.06, 0.24], dyes: SPIKES }, beam(-0.13, 0.27, -0.02), beam(0.13, 0.27, -0.02), axle(0.1, 'greatwheels'), axle(-0.32, 'greatwheels')], clips: rolls(9), height: 0.409, stride: 0.68, lands: 0.5, shot: 'fire' },
    gnawer: { file: 'quaternius-animated-animals/Husky.glb', dyes: [{ material: /003|001/, to: FUNGUS }, { material: /002/, to: SULPHUR }, { to: PLUM }], light: 1.15, holds: [grows('backcaps', 'Torso2', [0, 0.32, 0]), grows('rumpcaps', 'Back', [0, 0.25, 0]), grows('barkribs', 'Torso', [0, 0.05, 0.2])], clips: { idle: 'Idle', walk: 'Walk', attack: 'Attack', death: 'Death' }, height: 0.95, stride: 0.55, lands: 0.5 },
    hollowProphet: { file: 'quaternius-animated-characters/Wizard.gltf', without: /_4$/, dyes: [{ material: /Hair/, to: FUNGUS }, { material: /Skin/, to: PLUM }, { material: /Clothes/, to: VIOLET }, { material: /Belt/, to: SAP }, { material: /Gold/, to: SULPHUR }, { material: /Face/, to: GLOW }], holds: [grows('prophetcap', 'Head', [0, 0.85, 0]), grows('prophetstole', 'Neck'), grows('gospel', 'FistL', [0.05, 0.1, 0.15])], clips: { idle: 'Idle', walk: 'Walk', attack: 'Shoot_OneHanded', death: 'Death' }, height: 0.95, stride: 0.8, lands: 0.4, shot: 'fire' },
    lostSoul: { file: `${MONSTER}Flying/glTF/Glub.gltf`, dyes: [{ strong: [0.2, 1], to: '#bba8d2' }, { bright: [0.3, 0.9], to: '#d9cde6' }], holds: [grows('veil', 'Torso', [0, 0.95, 0])], clips: { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, height: 0.645, stride: 0.47, lands: 0.45, aloft: 0.35 },
    mireArm: { file: 'quaternius-pirate-kit/Characters_Tentacle.gltf', triangles: 1900, dyes: [{ hue: [0.05, 0.17], to: SULPHUR }, { bright: [0.72, 1], to: FUNGUS }, { to: VIOLET }], holds: [grows('mirearms', 'Root'), grows('armcaps', 'Tentacle3')], clips: { idle: 'Tentacle_Idle', walk: 'Tentacle_Idle', attack: 'Tentacle_Attack' }, height: 1.1, lands: 0.45 },
  }),
  buildings: {
    castle: grown('castle', [plant('Tree_Blob_2', 1.35, -1.25, 0.75, BULB, { triangles: 1400 }), plant('Tree_Spiral_3', 1.3, 1.3, -0.9, [{ hue: [0.85, 1], to: '#b48ad6' }, { to: SAP }], { turn: 0.6 }), plant('Tree_Spikes_1', 0.9, 0.55, 1.55, SPIKES), plant('Tree_Light_1', 0.9, -0.3, -1.6, LAMP)], { width: 4.2, triangles: 9500 }),
    treasury: grown('hoard'),
    rottenGrove: grown('grove'),
    chokedGrove: grown('choked'),
    heartHollow: grown('hollow'),
    dimDoor: grown('door', [plant('Tree_Light_2', 0.5, 0.62, 0.5, LAMP), plant('Tree_Light_2', 0.5, -0.62, -0.5, LAMP, { turn: Math.PI })]),
    darkDoor: grown('greatdoor'),
    mothCocoon: grown('nursery'),
    greatCocoon: grown('hatchery'),
    tarPit: grown('tarpit', [{ file: CART, width: 0.8, at: [0.55, 0.04, 0.6], turn: 0.7, dyes: [{ to: FUNGUS }], light: 1.5, triangles: 600 }]),
    boilingPit: grown('boiler', [{ file: POT, width: 0.8, at: [0, 0.2, 0], dyes: pots('#ffb347'), triangles: 700 }]),
    gnawedYard: grown('kennel'),
    hollowChapel: grown('chapel'),
    weepingEye: grown('eye', [], { shot: 'soul' }),
    griefStone: grown('grief', [], { shot: 'soul' }),
    graspingMire: grown('mire'),
    spreadingStain: grown('spreading'),
  },
};
