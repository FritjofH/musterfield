import type { BuildingLook, Dye, Held, Looks, UnitLook } from '../../render/looks';

const PEOPLE = 'quaternius-animated-characters/', MECH = 'quaternius-mechs/', TIN = 'quaternius-cyberpunk/Enemy_', TURRET = 'quaternius-steampunk-turrets/';
const BRASS = '#c4913f', IRON = '#5a5c64', SOOT = '#33333a', BRICK = '#91543c';
const COLOURS: Record<string, string> = {
  Cloth: 'team', Hem: '#d9c8a0', Brass: BRASS, Gilt: '#e2b659', Copper: '#b0673f', Iron: IRON, Plate: '#7d808a', Soot: SOOT, Brick: BRICK, Clinker: '#74412f', Clay: '#ad6c4e', Stone: '#a39a8c', Cobble: '#7f786e', Oak: '#6e4f35', Rope: '#c9b083', Cream: '#eadfc4',
  Glass: '#ffe3a0', Glow: '#ffe9a0', Fire: '#ff9a35', Spark: '#fff2b0', Fog: '#bfe3cf', Smoke: '#c9c4bd', Gold: '#f0bd3a', Earth: '#7a6046',
};
const OURS: Dye[] = Object.entries(COLOURS).map(([name, to]) => ({ material: new RegExp(`^${name}$`), to }));
const mine = (part: string) => `own/foundry-${part}.gltf`;
/** Something of our own at a bone, this far from it and upright, or lying in the hand as the bone does. */
const wears = (part: string, at: string, upright: [number, number, number] | undefined = [0, 0, 0], size = 1): Held => ({ file: mine(part), at, upright, size, dyes: OURS });
/** Our own parts are all called `part`, so what turns hangs on a tiny tile that has a name of its own. */
type Tile = 'floor' | 'top' | 'floor-large' | 'top-large';
const turning = (part: string, tile: Tile, at: string, upright: [number, number, number], size = 1): Held[] => [{ file: `kenney-conveyor-kit/${tile}.glb`, at, upright, size: 0.01, dyes: [{ to: SOOT }] }, wears(part, tile, [0, 0, 0], size)];
const ROUND = [0, 120, 240, 360];
const rolls = (...tiles: Tile[]) => tiles.map((node) => ({ node, axis: 'x' as const, degrees: ROUND }));
const kick = (node: Tile, by: number) => ({ node, axis: 'x' as const, degrees: [0, 0, -by, -by * 0.4, 0, 0] });

const TINWARE: Dye[] = [{ material: /^Main$|Material.00[12]$/, to: BRASS }, { material: /Main2/, to: BRASS }, { material: /Edge|Material.004|LightGrey/, to: IRON }, { material: /Eye|Material$/, to: '#ffe9a0' }, { material: /Material.003|Dark|Grey/, to: SOOT }];
/** The dark seams of the machines turn to iron, and all their bright paint to brass. */
const PLATES: Dye[] = [{ strong: [0.25, 1], bright: [0.2, 1], to: BRASS }, { bright: [0.45, 1], to: '#b4b6bd' }, { to: '#8b8d97' }];
const worker = (shirt: string): Dye[] => [{ material: /Skin/, to: '#ead8cc' }, { material: /Face|Hair/, to: '#3a2820' }, { material: /Shirt|Top/, to: shirt }, { material: /Vest|Jacket|Scarf/, to: '#6b4a34' }, { to: SOOT }];
const FIRES = { idle: 'Idle', walk: 'Walk_Carry', attack: 'Shoot_OneHanded', death: 'Death' }, FISTS = { idle: 'Idle', walk: 'Walk', attack: 'Punch', death: 'Death' };
/** The same on the left and on the right, along the bone. */
const limbs = (part: string, size: number, ...bones: string[]): Held[] => bones.flatMap((bone) => ['L', 'R'].map((side) => ({ ...wears(part, `${bone}.${side}`), upright: undefined, size })));
/** Our own body of a vehicle, 1 high for each cell, on axles that turn. */
const vehicle = (part: string, height: number, holds: Held[], tiles: Tile[], attack: UnitLook['clips']['attack'], more: Partial<UnitLook> = {}): UnitLook => ({ file: mine(part), dyes: OURS, holds, clips: { walk: { seconds: 1, swings: rolls(...tiles) }, attack } as UnitLook['clips'], height, ...more });

type Extra = NonNullable<BuildingLook['extras']>[number];
const turret = (file: string, width: number, x: number, y: number, z: number, more: Partial<Extra> = {}): Extra => ({ file: `${TURRET}${file}.glb`, dyes: [{ material: /Dark/, to: IRON }, { to: BRASS }], width, at: [x, y, z], ...more });
const built = (part: string, extras: Extra[] = [], width = 1.95): BuildingLook => ({ file: mine(part), dyes: OURS, width, extras });

export const FOUNDRY_LOOKS: Looks = {
  units: {
    buzzer: { file: `${TIN}Flying_Gun.glb`, dyes: TINWARE, holds: [wears('gnat', 'Head', [0, 0.02, 0]), ...turning('blast', 'floor', 'Head', [0, 0.72, 0])], flaps: { seconds: 0.5, swings: [{ node: 'floor', axis: 'y', degrees: [0, 90, 180, 270, 360] }] }, clips: { idle: 'Idle', walk: 'Idle', attack: 'Shoot', death: 'Dead' }, height: 0.8, stride: 0.4, aloft: 1.7, lands: 0.3, shot: 'bolt' },
    bombBarge: { file: mine('barge'), dyes: OURS, holds: [...turning('propeller', 'floor', 'part', [-0.52, 0.5, -0.68]), ...turning('propeller', 'top', 'part', [0.52, 0.5, -0.68])], clips: Object.fromEntries(['idle', 'walk', 'attack'].map((clip) => [clip, { seconds: 0.6, swings: (['floor', 'top'] as const).map((node) => ({ node, axis: 'z', degrees: ROUND })) }])) as unknown as UnitLook['clips'], height: 1.555, stride: 0.5, aloft: 1.7, shot: 'bolt' },
    steamCart: vehicle('steamcart', 1.08, [...turning('bigwheels', 'floor', 'part', [0, 0.36, -0.3]), ...turning('smallwheels', 'top', 'part', [0, 0.21, 0.42]), ...turning('gun', 'top-large', 'part', [-0.1, 0.84, 0.02])], ['floor', 'top'], { seconds: 1, swings: [kick('top-large', 14)] } as never, { stride: 0.5, lands: 0.4, shot: 'stone' }),
    chargeCart: vehicle('chargecart', 1.26, [...turning('midwheels', 'floor', 'part', [0, 0.3, -0.46]), ...turning('roller', 'top', 'part', [0, 0.315, 0.52])], ['floor', 'top'], { seconds: 0.8, swings: rolls('floor', 'top') } as never, { stride: 0.52, lands: 0.4 }),
    buriedCharge: { file: mine('charge'), dyes: OURS, clips: { walk: { seconds: 1, swings: [{ node: 'part', axis: 'y', degrees: [0, 0] }] }, attack: { seconds: 0.5, swings: [{ node: 'part', axis: 'y', degrees: [0, 20, 0] }] } }, height: 0.26 },
    ironWagon: { file: 'quaternius-tanks/Tank.glb', without: /Gun|Tank_body_[23]|Turret_[23]/, triangles: 4600, turns: 2, dyes: [{ material: /Main_Details/, to: '#4a4b52' }, { to: IRON }], holds: [wears('ironwagon', 'Root', [0, 0, 0], 7.4)], clips: { idle: 'Tank_Forward', walk: 'Tank_Forward', attack: 'Tank_Forward' }, height: 0.86, stride: 0.45, lands: 0.3, shot: 'stone' },
    fuseRunner: { file: `${TIN}2Legs.glb`, dyes: TINWARE, holds: [wears('cask', 'Body', [0, 0.16, -0.08])], clips: { idle: 'Idle', walk: 'Run', attack: 'Attack', death: 'Death' }, height: 0.8, stride: 0.7, lands: 0.3 },
    rocketBench: vehicle('rocketbench', 0.724, [...turning('rackwheels', 'floor', 'part', [0, 0.34, 0.06]), ...turning('rack', 'top', 'part', [0, 0.72, 0.02])], ['floor'], { seconds: 1, swings: [kick('top', 12)] } as never, { stride: 0.47, lands: 0.35, shot: 'fire' }),
    torchHand: { file: `${PEOPLE}Worker_Male.gltf`, without: /_4$/, dyes: worker('#c9b083'), holds: [wears('helm', 'Head'), wears('tanks', 'Torso'), { ...wears('nozzle', 'Fist.R', undefined, 0.8), upright: undefined }], clips: FIRES, height: 1.3, stride: 0.65, lands: 0.4 },
    torchMaster: { file: `${PEOPLE}Cowboy_Male.gltf`, without: /_[47]$/, dyes: worker('#6b4a34'), holds: [wears('tophat', 'Head'), wears('coat', 'Torso'), wears('burner', 'Torso'), { ...wears('nozzle', 'Fist.R', undefined, 0.8), upright: undefined }, wears('flask', 'Fist.L', [0.14, -0.68, 0.1], 1.15)], clips: FIRES, height: 1.43, stride: 0.57, lands: 0.4 },
    brassGuard: { file: `${MECH}Mike.glb`, dyes: PLATES, holds: [wears('cuirass', 'Chest'), wears('visor', 'Head'), wears('pauldron', 'UpperArm.L', [0.1, 0.1, 0]), wears('pauldron', 'UpperArm.R', [-0.1, 0.1, 0]), ...limbs('greave', 1, 'LowerLeg'), ...limbs('greave', 0.72, 'LowerArm'), ...limbs('boot', 1, 'Foot').map((boot): Held => ({ ...boot, upright: [0, 0, 0] })), ...turning('key', 'floor', 'Chest', [0, 0.2, -0.7])], flaps: { seconds: 1.2, swings: [{ node: 'floor', axis: 'z', degrees: ROUND }] }, clips: FISTS, height: 1.51, stride: 0.46, lands: 0.4 },
    firstEngine: { file: `${MECH}George.glb`, triangles: 6000, dyes: PLATES, holds: [wears('furnace', 'Chest', [0, 0.35, 0.1]), wears('brow', 'Head', [0, 0.5, 0.1]), wears('pauldron', 'UpperArm.L', [0.25, 0.1, 0], 1.25), wears('pauldron', 'UpperArm.R', [-0.25, 0.1, 0], 1.25), ...limbs('greave', 1.3, 'LowerLeg'), ...limbs('greave', 0.86, 'LowerArm'), ...turning('crown', 'floor', 'Head', [0, 1.0, 0.1])], flaps: { seconds: 3, swings: [{ node: 'floor', axis: 'y', degrees: ROUND }] }, clips: FISTS, height: 2.55, stride: 0.34, lands: 0.4 },
  },
  buildings: {
    castle: { ...built('castle', [turret('Cannon_1', 0.62, -0.66, 0.1, 1.62), turret('Cannon_1', 0.62, 0.66, 0.1, 1.62)], 4.2), triangles: 11000 },
    treasury: built('treasury'),
    rotorShed: built('rotorshed'),
    bombHangar: built('bombhangar'),
    cartWorks: built('cartworks'),
    chargeWorks: built('chargeworks', [], 1.982),
    ironWorks: built('ironworks'),
    fuseShop: built('fuseshop'),
    rocketYard: built('rocketyard', [], 1.976),
    torchShop: built('torchshop'),
    torchHall: built('torchhall', [], 1.965),
    brassSmithy: built('brasssmithy'),
    oldSmithy: built('oldsmithy', [], 2.004),
    arcLamp: { ...built('arclamp', [turret('Upwards_2', 1.05, 0, 0.1, 0)], 1.6), shot: 'bolt' },
    shieldDynamo: built('shielddynamo'),
    twinDynamo: built('twindynamo'),
    repairCrane: built('repaircrane'),
    greatBoiler: built('greatboiler'),
  },
};
