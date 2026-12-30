import type { BuildingLook, Dye, Held, Looks, UnitLook } from '../../render/looks';
import { stuff } from '../../render/looks';

const PEOPLE = 'quaternius-animated-characters/', MONSTER = 'quaternius-ultimate-monsters/', BEAST = 'quaternius-dinosaurs/', CATAPULT = 'kenney-tower-defense-kit/Models/GLB format/weapon-catapult.glb';
const SKIN = '#93904a', HIDE = '#b5834f', RUST = '#a4532c', BONE = '#e6d9b8', WOOD = '#5c442e';
/** What our own parts are made of. */
const CLAN = { Hide: HIDE, Rust: RUST, Ochre: '#c17a45', Bone: BONE, Wood: WOOD, Skin: SKIN, Rope: '#cdb185', Soot: '#3a2c25', Earth: '#7a5e42', Mud: '#94754f', Pebble: '#8f8271', Rock: '#857563', Straw: '#c9a85a', Parch: '#e8d2a6', Smoke: '#d8d0c4', Venom: '#6fae2c', Acid: '#b6e04a', Glow: '#ffd76a' };

const WALKS = { idle: 'Idle', walk: 'Walk', attack: 'SwordSlash', death: 'Death' };
const gait = (animal: string): UnitLook['clips'] => ({ idle: `${animal}_Idle`, walk: `${animal}_Walk`, attack: `${animal}_Attack`, death: `${animal}_Death` });
/** Something of ours on a bone, straight as we drew it. */
const worn = (part: string, at: string, upright: [number, number, number] = [0, 0, 0], size = 1, other?: Record<string, string>): Held => ({ file: `own/clans-${part}.gltf`, at, upright, size, dyes: stuff({ ...CLAN, ...other }) });
const held = (part: string, size = 1): Held => ({ file: `own/clans-${part}.gltf`, at: 'Fist.R', size, dyes: stuff(CLAN) });
/** The skin of some models is nearly black, and needs a paler colour to end up the same. */
const orcs = (skin: string, more: Dye[] = []): Dye[] => [...more, { material: /Skin/, to: skin }, { material: /Pants/, to: '#8a6040' }, { material: /Hair/, to: '#4a3830' }, { material: /Teeth/, to: BONE }, { material: /Shirt|Main/, to: '#b98a58' }, { material: /Light/, to: RUST }];
const DARK_SKIN = '#c4c075';
const TRIBAL: Dye[] = [{ hue: [0.98, 1.06], strong: [0.4, 1], to: '#b98f60' }, { hue: [0.1, 0.16], strong: [0.5, 1], to: RUST }, { hue: [0.25, 0.5], strong: [0.3, 1], to: BONE }, { hue: [0.55, 0.7], bright: [0.35, 1], to: 'team' }];

type Extra = NonNullable<BuildingLook['extras']>[number];
const own = (part: string, width: number, [x, y, z]: [number, number, number] = [0, 0, 0], turn = 0, other?: Record<string, string>): Extra => ({ file: `own/clans-${part}.gltf`, dyes: stuff({ ...CLAN, ...other }), width, at: [x, y, z], turn });
const banner = (x: number, z: number, width = 0.5, turn = 0): Extra => own('banner', width, [x, 0, z], turn);
/** On trodden earth of its own. */
const yard = (...extras: Extra[]): BuildingLook => ({ ...own('earth', 1.95), extras });
const alone = (part: string, extras: Extra[] = [], other?: Record<string, string>): BuildingLook => ({ ...own(part, 1.95, undefined, 0, other), extras });
/** One of those that are bred here, and looks over the fence. */
const beast = (animal: string, width: number, x: number, z: number, dyes: Dye[]): Extra => ({ file: `${BEAST}${animal}.glb`, dyes, width, at: [x, 0.05, z], turn: Math.PI / 2, triangles: 900 });
/** Totems stand in their own shade, and need paler wood. */
const CARVED = { Ochre: '#dc9a5e', Hide: '#d6a672' };
export const CLANS_LOOKS: Looks = {
  units: {
    pitBrawler: { file: `${PEOPLE}Goblin_Male.gltf`, dyes: orcs(SKIN), holds: [worn('orc', 'Head'), worn('ruff', 'Neck'), worn('skirt', 'Hips'), held('club')], clips: WALKS, height: 1.3, stride: 1.17, lands: 0.42 },
    redhand: { file: `${MONSTER}Big/glTF/Orc_Skull.gltf`, vivid: 0, dyes: [{ hue: [0.85, 0.99], strong: [0.3, 1], to: 'team' }, { hue: [0.3, 0.4], to: RUST }, { hue: [0.17, 0.25], strong: [0.25, 1], to: '#c0632f' }, { hue: [0.05, 0.1], to: BONE }], holds: [worn('mane', 'Head', [0, 0.1, 0.02], 1.05), worn('greatruff', 'Neck', [0, 0, -0.3])], clips: { ...WALKS, attack: 'Punch' }, height: 1.5, stride: 1.1, lands: 0.5 },
    smokeSpeaker: { file: `${MONSTER}Big/glTF/Tribal.gltf`, dyes: TRIBAL, holds: [worn('smokepole', 'Torso')], clips: { ...WALKS, attack: 'Punch' }, height: 1.4, stride: 1.4, lands: 0.5, shot: 'fire' },
    charmThief: { file: `${PEOPLE}Goblin_Female.gltf`, without: /_3$/, dyes: orcs(SKIN), holds: [worn('cowl', 'Head'), worn('loot', 'Torso', [0, 0.2, 0])], clips: { ...WALKS, attack: 'Punch' }, height: 1.32, stride: 1.18, lands: 0.5, shot: 'soul' },
    spearRunner: { file: `${PEOPLE}Viking_Male.gltf`, without: /_4$/, dyes: orcs(DARK_SKIN), holds: [worn('orc', 'Head'), worn('mane', 'Head'), worn('quiver', 'Torso'), held('spear')], clips: WALKS, height: 1.42, stride: 1.1, lands: 0.42, shot: 'arrow' },
    netHunter: { file: `${PEOPLE}VikingHelmet.gltf`, triangles: 5000, dyes: orcs(DARK_SKIN, [{ material: /Helmet/, to: '#c98a5a' }, { material: /Horns/, to: BONE }]), holds: [worn('netcloak', 'Neck'), held('spear')], clips: WALKS, height: 1.5, stride: 1.18, lands: 0.42, shot: 'arrow' },
    netMother: { file: `${PEOPLE}Viking_Female.gltf`, triangles: 6200, dyes: orcs(DARK_SKIN), holds: [worn('orc', 'Head'), worn('tuskcrown', 'Head'), worn('nettrain', 'Neck'), worn('greatquiver', 'Torso'), held('spear', 1.25)], clips: WALKS, height: 2.2, stride: 0.71, lands: 0.42, shot: 'arrow' },
    kiteRider: { file: `${MONSTER}Flying/glTF/Tribal.gltf`, dyes: TRIBAL, holds: [worn('rider', 'Torso', [0, 2.75, 0.2], 2.75)], clips: { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', death: 'Death' }, height: 1.2, stride: 0.4, aloft: 1.8, shot: 'arrow' },
    drumBeast: { file: `${BEAST}Parasaurolophus.glb`, dyes: [{ material: /^Green/, to: '#b39a6c' }, { material: /LightGreen/, to: '#d8c08c' }, { material: /Red/, to: '#7f4426' }], holds: [worn('wardrum', 'Torso', [0, 1.0, -0.7])], clips: gait('Parasaurolophus'), height: 1.35, stride: 0.83, lands: 0.5 },
    hideBeast: { file: `${BEAST}Triceratops.glb`, dyes: [{ material: /LightBrown/, to: BONE }, { material: /Purple/, to: '#9a7452' }, { material: /Brown/, to: '#6d4c34' }], holds: [worn('saddle', 'Torso')], clips: gait('Triceratops'), height: 1.15, stride: 0.73, lands: 0.6 },
    fireSlinger: { file: CATAPULT, dyes: [{ hue: [0.55, 0.7], to: BONE }, { bright: [0.62, 1], to: '#a87c4e' }, { to: '#7d5a3b' }], holds: [worn('sledge', 'weapon-catapult')], clips: { walk: { seconds: 1, swings: [{ node: 'catapult', axis: 'x', degrees: [0, 5, 0] }] }, attack: { seconds: 1, swings: [{ node: 'catapult', axis: 'x', degrees: [0, 60, 0] }] } }, height: 0.75, stride: 0.5, lands: 0.5, shot: 'fire' },
  },
  buildings: {
    castle: { ...own('camp', 4.2), triangles: 11000, extras: [own('greattent', 3.05, [0, 0.05, -0.3]), own('tentcrown', 0.95, [0, 2.32, -0.3]), own('gate', 2.1, [0, 0.04, 1.4]), own('tall', 1.6, [-1.5, 0.04, -1.05], 0, CARVED), own('tall', 1.6, [1.5, 0.04, -1.05], 0, CARVED), own('yurt', 1.0, [-1.35, 0.05, 0.85], 0.5), own('yurt', 1.0, [1.35, 0.05, 0.85], -0.5), own('bonfire', 0.6, [0, 0.05, 1.75])] },
    treasury: alone('sack', [banner(-0.6, -0.55, 0.6)]),
    brawlersPit: alone('pit', [banner(0, -0.72, 0.6)]),
    redHall: yard(own('hall', 1.6, [0, 0.03, -0.05], 0.55), banner(-0.62, 0.68, 0.45), banner(0.74, -0.5, 0.45)),
    smokeTent: yard(own('yurt', 1.65, [0, 0.04, -0.12]), own('smoke', 0.75, [0.12, 1.05, -0.12]), own('pot', 0.42, [0.7, 0.05, 0.62]), own('bonfire', 0.35, [-0.68, 0.05, 0.62])),
    thievesTent: yard(own('tent', 1.45, [0.05, 0.03, -0.2], 0.5, { Hide: '#4f3d48', Rust: '#4f3d48' }), own('charms', 1.6, [0, 0.03, 0.68]), own('sack', 0.6, [-0.66, 0, 0.1])),
    spearCamp: yard(own('tent', 1.35, [-0.25, 0.03, -0.25], -0.25), own('rack', 1.1, [0.45, 0.03, 0.62], 0.2), banner(0.7, -0.35, 0.5)),
    netCamp: yard(own('tent', 1.25, [0.1, 0.03, -0.35], Math.PI / 2, { Rust: HIDE }), own('drying', 1.6, [0, 0.03, 0.55]), banner(-0.7, -0.5, 0.45)),
    greatHuntLodge: yard(own('lodge', 1.8, [0, 0.03, -0.1]), own('lodgenet', 1.2, [0.47, 0.36, 0.14]), own('gate', 1.6, [0, 0.03, 0.62]), own('rack', 0.7, [-0.62, 0.03, 0.5], 0.7), banner(0.74, 0.55, 0.42)),
    kiteMast: yard(own('mast', 1.35), own('flown', 1.9, [0, 1.05, 0.05], 0.2), banner(-0.6, 0.55, 0.5), banner(0.55, -0.6, 0.5), own('pot', 0.3, [0.6, 0.05, 0.6])),
    beastPen: alone('pen', [beast('Parasaurolophus', 1.8, 0.05, 0.02, [{ material: /^Green/, to: '#ffe2a6' }, { material: /LightGreen/, to: '#fff0cc' }, { material: /Red/, to: 'team' }]), own('drum', 0.72, [0.4, 0.05, -0.5]), banner(-0.72, 0.62, 0.62), banner(0.74, 0.6, 0.62)]),
    hidePen: alone('pen', [beast('Triceratops', 1.6, 0.05, 0.12, [{ material: /LightBrown/, to: BONE }, { material: /Purple/, to: '#e0b28a' }, { material: /Brown/, to: '#e0b28a' }]), own('stretched', 0.95, [-0.05, 0.06, -0.62]), banner(0.74, 0.62, 0.62)]),
    slingerYard: yard({ file: CATAPULT, dyes: [{ hue: [0.55, 0.7], to: BONE }, { bright: [0.62, 1], to: '#a87c4e' }, { to: '#7d5a3b' }], width: 1.2, at: [-0.25, 0.05, 0.1], turn: 2.3 }, own('firepot', 0.42, [0.62, 0.05, 0.6]), own('firepot', 0.36, [0.25, 0.05, 0.74]), own('pot', 0.36, [0.72, 0.05, 0.2]), own('shed', 1.35, [0.05, 0.04, -0.48]), banner(-0.76, 0.5, 0.42)),
    spearRack: { ...alone('scaffold'), shot: 'arrow' },
    venomSpring: alone('spring'),
    carvedPole: yard(own('pole', 1.6, undefined, 0, CARVED), banner(-0.66, 0.5, 0.42), banner(0.66, 0.5, 0.42)),
    ancestorDrum: alone('ancestor', [], CARVED),
    stunningDrum: alone('stunning', [], { Parch: '#6b3423' }),
    racingDrum: alone('racing', [], { Parch: '#dba766' }),
  },
};
