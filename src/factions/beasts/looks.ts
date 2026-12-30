import type { BuildingLook, Dye, Held, Looks } from '../../render/looks';
import { own as part, stuff, sized } from '../../render/looks';

const ANIMAL = 'quaternius-animated-animals/', EASY = 'quaternius-easy-enemies/', NATURE = 'quaternius-nature/';
const BEAST = { idle: 'Idle', walk: 'Walk', attack: 'Attack', death: 'Death' }, HEADBUTT = { ...BEAST, attack: 'Attack_Headbutt' };
const small = (name: string) => ({ idle: `${name}_Idle`, walk: `${name}_Walk`, attack: `${name}_Attack`, death: `${name}_Death` });

/** Fur, straw, dry moss, bone. Nothing here is blue or red but what the team wears. */
const WILD = { Coat: '#7c5a3a', Under: '#5f4430', Shag: '#6a4a30', Muzzle: '#c9a67c', Fawn: '#c08a50', Hide: '#8d6b4e', Claw: '#e8dcc0', Tusk: '#efe4c8', Old: '#dcc798', Amber: '#e2ad3a', Pale: '#eadfc6', Dark: '#2e241f', Silk: '#f3f0e6', Web: '#cfcabb', Heart: '#f2c14a', Weave: '#d9b566', Straw: '#d8b461', Twig: '#8a6238', Bark: '#7a5a3e', Wood: '#caa36c', Paper: '#b89a6c', Moss: '#77803c', Lichen: '#9a9a4e', Earth: '#8f7350', Stone: '#a69a86', Dust: '#dcc79a', Water: '#4c6a62', Shine: '#7f9c86', Glow: '#ffe45c' };
const wild = (other: Record<string, string> = {}): Dye[] => stuff({ ...WILD, ...other });
type P = [number, number, number];
/** What an animal wears is drawn in the place where it sits on the whole model, so the place of the bone is taken off again. */
const rigged = (bones: Record<string, P>, other?: Record<string, string>) => (file: string, at: string, x = 0): Held => { const [a, b, c] = bones[at]; return { file: `own/beasts-${file}.gltf`, at, upright: [x - a, -b, -c], dyes: wild(other) }; };
type Worn = ReturnType<typeof rigged>;
const legs = (on: Worn, x: number, parts: [file: string, bone: string][]): Held[] => parts.flatMap(([file, bone]) => [on(file, `${bone}L`, x), on(file, `${bone}R`, -x)]);
/** Bones of the same name on the left, given once. */
const pairs = (bones: Record<string, P>): Record<string, P> => Object.fromEntries(Object.entries(bones).flatMap(([name, [x, y, z]]) => [[`${name}L`, [x, y, z]], [`${name}R`, [-x, y, z]]]));

const DOG = { Torso2: [0, 1.73, 0.33] as P, Head: [0, 2.65, 1.82] as P, ...pairs({ FrontUpperLeg: [0.33, 1.42, 0.98], FrontLowerLeg: [0.33, 1.07, 0.89], BackLeg: [0.37, 1.69, -0.61], BackUpperLeg: [0.37, 1.23, -0.32], BackLowerLeg: [0.38, 0.59, -1.23] }) };
const bear = (on: Worn, coat: string, head: string): Held[] => [on(coat, 'Torso2'), on(head, 'Head'), ...legs(on, 0.56, [['bearfore', 'FrontUpperLeg'], ['bearpaw', 'FrontLowerLeg'], ['bearthigh', 'BackLeg'], ['bearshank', 'BackUpperLeg'], ['bearfoot', 'BackLowerLeg']])];
const DONKEY = { Torso2: [0, 2.2, 0.07] as P, Head: [0, 3.16, 2.15] as P, ...pairs({ FrontUpperLeg: [0.34, 1.94, 1.04], FrontLowerLeg: [0.34, 0.97, 1.11], BackLeg: [0.34, 2.37, -1.22], BackUpperLeg: [0.34, 1.71, -0.82], BackLowerLeg: [0.33, 1.09, -1.55] }) };
const mammoth = rigged(DONKEY);
const RAT = { Body: [0, 0.91, -0.01] as P, Head: [-0.01, 1.41, 1.31] as P, ...Object.fromEntries(Object.entries({ FrontLowLeg: [0.43, 0.36, 0.53], BackLowLeg: [0.55, 0.94, -1.29] }).flatMap(([n, [x, y, z]]) => [[`${n}L`, [x, y, z] as P], [`${n}R`, [-x, y, z] as P]])) };
const rat = rigged(RAT, { Coat: '#54402f', Muzzle: '#b8916a' }), fox = rigged({ Torso2: [0, 1.86, 0.26], Head: [0, 2.12, 2.01] }), cow = rigged({ Torso2: [0, 3.02, -0.1], Neck1: [0, 3.05, 1.89], Head: [0, 3.85, 3.98] }, { Coat: '#a8713c', Shag: '#8f5a2e' });
const badger = rigged({ Head: [0, 2.12, 0.05], Torso: [0, 1.51, 0.03], Hips: [0, 0.9, 0.05] }, { Coat: '#8f8678', Pale: '#f1ece0' }), ape = rigged({ Torso: [0, 1.26, -0.23], Head: [0, 1.87, 0.19] }, { Coat: '#5e4838' });
/** The body that comes with the wings has a few corners that hang on no bone, so only its wings and feet are used. */
const hornet = rigged({ Abdomen: [0.33, 2.32, -0.05], Abdomen2: [-0.15, 1.96, -0.05], Abdomen3: [-0.31, 1.25, -0.07], Thorax: [0.53, 2.62, -0.03], Head: [1.26, 2.83, -0.03] });
const spider = (other: Record<string, string>) => rigged({ Abdomen: [0.05, 0.93, -0.87] }, other);
const PALE = { Coat: '#f0e8d8', Under: '#d3c4a8' }, DUSKY = { Coat: '#5d4433', Under: '#46332a' };

type Extra = NonNullable<BuildingLook['extras']>[number];
const own = (file: string, width: number, x = 0, y = 0, z = 0, other?: Record<string, string>, turn = 0): Extra => ({ ...part(`beasts-${file}`, width, [x, y, z], {}, turn), dyes: wild(other) });
const den = (file: string, extras: Extra[] = [], width = 2, other?: Record<string, string>, triangles?: number): BuildingLook => { const { at: _, ...look } = own(file, width, 0, 0, 0, other); return { ...look, extras, triangles }; };
const MOSSY: Dye[] = [{ hue: [0.2, 0.45], to: '#8a9147' }, { to: '#b0a08a' }], SNOWY: Dye[] = [{ hue: [0.2, 0.45], to: '#ffffff' }, { to: '#a4a3a2' }];
const rock = (kind: number, width: number, x: number, z: number, turn = 0, y = 0, dyes = MOSSY): Extra => ({ file: `${NATURE}Rock_Moss_${kind}.glb`, dyes, width, at: [x, y, z], turn });

export const BEASTS_LOOKS: Looks = {
  units: sized(1.15, {
    paleSpider: { file: `${EASY}Spider.glb`, dyes: [{ material: /001/, to: '#8a3a20' }, { to: '#e9e0d0' }], light: 1.45, holds: [spider(PALE)('palespider', 'Abdomen')], clips: small('Spider'), height: 0.42, stride: 0.83, triangles: 2200 },
    silkSpider: { file: `${EASY}Spider.glb`, dyes: [{ material: /001/, to: '#f2c14a' }, { to: '#5d4433' }], light: 1.3, holds: [spider(DUSKY)('silkspider', 'Abdomen'), spider(DUSKY)('silksack', 'Abdomen')], clips: small('Spider'), height: 0.544, stride: 0.75, triangles: 2800 },
    spiderling: { file: `${EASY}Spider.glb`, dyes: [{ material: /001/, to: '#8a3a20' }, { to: '#e9e0d0' }], light: 1.45, holds: [spider(PALE)('palespider', 'Abdomen')], clips: small('Spider'), height: 0.288, stride: 1.1, triangles: 2200 },
    burrowHealer: { file: 'quaternius-animated-characters/Pug.gltf', without: /_[567]$/, dyes: [{ to: '#6b6056' }], light: 1.4, holds: [badger('badgerhead', 'Head'), badger('leafcape', 'Torso'), badger('herbs', 'Hips'), { file: 'own/beasts-stick.gltf', at: 'Fist.R', upright: [0, 0, 0.05], dyes: wild() }], clips: { idle: 'Idle', walk: 'Walk', attack: 'Shoot_OneHanded', death: 'Death' }, height: 1.15, stride: 0.7, lands: 0.35, shot: 'fire' },
    rockApe: { file: 'quaternius-ultimate-monsters/Big/glTF/Monkroose.gltf', dyes: [{ hue: [0.2, 0.45], strong: [0.2, 1], to: '#6a5040' }, { hue: [0.02, 0.12], strong: [0.3, 1], to: '#8d6b4e' }], holds: [ape('apeback', 'Torso'), ape('apehead', 'Head'), { file: 'own/beasts-boulder.gltf', at: 'Index1.R', upright: [0.1, 0.1, 0.35], dyes: wild() }], clips: { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' }, height: 1.39, stride: 0.57, lands: 0.45, shot: 'stone', triangles: 3200 },
    quillback: { file: `${EASY}Rat.glb`, without: /_2$/, dyes: [{ to: '#54402f' }], holds: [rat('quills', 'Body'), rat('quillhead', 'Head'), ...legs(rat, 0.5, [['quillpaw', 'FrontLowLeg'], ['quillfoot', 'BackLowLeg']])], clips: small('Rat'), height: 0.662, stride: 0.87, lands: 0.4, shot: 'arrow', triangles: 4400 },
    thicketElder: { file: `${ANIMAL}Fox.glb`, dyes: [{ material: /Main_Light/, to: '#efe2c4' }, { material: /Main/, to: '#a08a66' }, { material: /Grey/, to: '#5f4a36' }], holds: [fox('elderback', 'Torso2'), fox('twigs', 'Head')], clips: BEAST, height: 1.2, stride: 0.5, lands: 0.4, shot: 'leaf' },
    walkingStump: { file: 'quaternius-ultimate-monsters/Blob/glTF/GreenBlob.gltf', dyes: [{ hue: [0.2, 0.45], strong: [0.2, 1], to: '#3a2c22' }], holds: ['stump', 'caps'].map((file) => rigged({ Head: [0, 0.48, 0] })(file, 'Head')), clips: { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front', death: 'Death' }, height: 0.85, stride: 0.8, triangles: 2500 },
    herdMother: { file: `${ANIMAL}Cow.glb`, without: /_[37]$/, dyes: [{ material: /Main_Light/, to: '#ead9b8' }, { material: /Main/, to: '#a8713c' }], holds: [cow('motherhair', 'Torso2'), cow('mothermane', 'Neck1'), cow('motherflowers', 'Torso2'), cow('greathorns', 'Head')], clips: HEADBUTT, height: 1.58, stride: 0.38, lands: 0.45, shot: 'leaf', triangles: 5800 },
    caveBear: { file: `${ANIMAL}ShibaInu.glb`, without: /_[13456]$/, dyes: [{ to: '#5f4430' }], holds: bear(rigged(DOG), 'bear', 'bearhead'), clips: BEAST, height: 1.1, stride: 0.5 },
    winterBear: { file: `${ANIMAL}ShibaInu.glb`, without: /_[13456]$/, dyes: [{ to: '#7c7872' }], holds: bear(rigged(DOG, { Coat: '#aaa69e', Under: '#7c7872', Pale: '#f0f1ee', Muzzle: '#e3ddd0' }), 'winterbear', 'winterhead'), clips: BEAST, height: 1.35, stride: 0.42 },
    oldTusker: { file: `${ANIMAL}Donkey.glb`, without: /_[134678]$/, dyes: [{ to: '#6a4a30' }], holds: [mammoth('mammoth', 'Torso2'), mammoth('mammothhead', 'Head'), ...legs(mammoth, 0.62, [['mammothfore', 'FrontUpperLeg'], ['mammothshin', 'FrontLowerLeg'], ['mammoththigh', 'BackLeg'], ['mammothshank', 'BackUpperLeg'], ['mammothfoot', 'BackLowerLeg']])], clips: HEADBUTT, height: 1.42, stride: 0.42, triangles: 4600 },
    marshHornet: { file: `${EASY}Wasp.glb`, without: /_[13]$/, dyes: [{ material: /LightBlue/, to: 'team' }, { to: '#2e241f' }], holds: [hornet('hornetchest', 'Thorax'), hornet('hornethead', 'Head'), hornet('hornettop', 'Abdomen'), hornet('hornetmid', 'Abdomen2'), hornet('hornettail', 'Abdomen3')], clips: { idle: 'Wasp_Flying', walk: 'Wasp_Flying', attack: 'Wasp_Attack', death: 'Wasp_Death' }, height: 0.9, stride: 0.4, turns: 0, aloft: 1.7, shot: 'bolt' },
    fireflySwarm: { file: 'own/beasts-swarm.gltf', dyes: wild(), holds: [{ file: 'own/beasts-swarmtwo.gltf', at: 'part', upright: [0, 0.35, 0], dyes: wild() }], clips: { walk: { seconds: 1.6, swings: [{ node: 'part', axis: 'y', degrees: [0, 90, 180, 270, 360] }] }, attack: { seconds: 0.7, swings: [{ node: 'part', axis: 'y', degrees: [0, 120, 240, 360] }] } }, height: 0.45, stride: 0.5, aloft: 0.5 },
  }),
  buildings: {
    castle: den('castlemound', [
      rock(6, 3.1, 0, -0.6), rock(7, 1.9, 0, -0.75, 0.2, 1.7), rock(7, 1.8, -1.3, -0.2, 0.5), rock(3, 1.6, 1.35, -0.3, -0.4), rock(2, 0.8, -1.6, 1.05), rock(1, 0.7, 1.6, 1.15),
      own('wreath', 1.85, 0, 2.45, -0.75), own('crag', 1.5, 0, 2.6, -0.75), own('nest', 1.6, 0, 2.98, -0.75), own('clutch', 0.95, 0, 3.22, -0.75), own('greatskull', 2.6, 0, 0.05, 0.85), own('greatarch', 3.4, 0, 0, 0.95),
      own('crownlet', 2.35, 0, 1.68, -0.72), own('nest', 0.9, -1.4, 1.18, -0.3), own('crownlet', 0.9, -1.4, 1.5, -0.3), own('totem', 0.95, -0.8, 0, -2.15), own('totem', 0.95, 0.9, 0, -2.1), own('totem', 0.95, 1.45, 1.1, -0.2), own('totem', 0.9, -1.8, 0, 0.75), own('totem', 0.9, 1.85, 0, 0.7)], 4.2, undefined, 9000),
    treasury: den('hoard'),
    eggHollow: den('eggden'),
    silkHollow: den('silkden'), herbBurrow: den('burrow'),
    apeLedge: den('earth', [rock(3, 1.65, -0.05, -0.2), own('boulders', 0.75, 0.15, 1.05, -0.45), own('fruit', 0.8, -0.78, 0, 0.35), own('cairn', 0.5, 0.75, 0, 0.6), own('vines', 1.7, 0, 0.2, 0.52)]),
    quillThicket: den('quillbush'), elderThicket: den('elderbush'), heartThicket: den('heartbush'),
    bearCave: den('earth', [rock(7, 1.75, 0, -0.2), own('scratched', 1.5, 0.03, 0.86, -0.3), own('cave', 1.05, 0, 0, 0.8), own('overcave', 1.55, 0, 0.08, 0.76), own('vines', 1.9, 0, 0.44, 0.34), own('vines', 1.3, 0.05, 0.8, 0.05), own('scratched', 0.6, 0.65, 0.05, 0.8, undefined, 0.5)]),
    winterCave: den('earth', [rock(7, 1.7, -0.1, -0.25, 0, 0, SNOWY), rock(3, 0.78, 0.58, -0.1, 0.6, 0, SNOWY), own('wreath', 1.5, -0.07, 0.82, -0.44), own('bonecave', 1.12, 0, 0, 0.74), own('icepeak', 1.05, -0.07, 0.75, -0.5, { Rime: '#a9dcee' })], 2, { Moss: '#f6f8f8' }),
    hornetNest: den('hive'),
    tuskerValley: den('earthtwo', [rock(4, 1.4, -0.65, -0.3, 0.3), rock(4, 1.4, 0.65, -0.35, 2.6), own('crownlet', 0.85, -0.72, 0.76, -0.32), own('crownlet', 0.85, 0.66, 0.76, -0.35), own('valley', 1.9, 0, 0, 0.3)]),
    rocPerch: { ...den('perchtree', [own('nest', 1.3, 0, 1.4, 0), own('roc', 2.3, 0, 1.5, 0.05)], 1.8), shot: 'stone' },
    dustDevilDen: den('whirl'), poppyMeadow: den('poppies'), fireflyMarsh: den('marsh', [], 2.1),
  },
};
