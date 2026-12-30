import * as THREE from 'three';
import { ticks } from '../data/balance';
import { BUILDINGS } from '../factions';
import { LOOKS } from '../factions/looks';
import type { Building } from '../sim/state';
import { art } from './art';
import { painted } from './figure';
import { TEAM_COLORS } from './looks';
import { MID_X, MID_Z } from './place';
import { simpleBuilding } from './simple';

const MOST = 80, SINKS = 1.4;

/** Parts of a building that take the colour of the team are marked corner by corner. */
export function teamMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTeam;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nfloat grey = dot(color.rgb, vec3(0.3, 0.59, 0.11));\nvColor.rgb = mix(color.rgb, instanceColor.rgb * (0.3 + grey * 0.9), aTeam);\n#endif\nvColor.rgb *= 0.78 + 0.3 * smoothstep(0.0, 1.6, position.y);');
  };
  return material;
}

function shapeOf(kind: string): THREE.BufferGeometry {
  const [plain] = kind.split('@'), packed = art.of(kind) ?? art.of(plain);
  if (!packed) { const g = simpleBuilding(BUILDINGS[plain].role); g.computeVertexNormals(); return g; }
  // Sharp edges, as built things have.
  const sharp = painted(packed).setAttribute('position', new THREE.BufferAttribute(packed.position, 3)).toNonIndexed();
  sharp.computeVertexNormals();
  return sharp;
}

/** Castles and treasuries are the same for all by the rules, but every faction builds its own kind. */
export const styled = (kind: string, faction: string) => (kind === 'castle' || kind === 'treasury' ? `${kind}@${faction}` : kind);

/** Which way a building stands. */
export const turnOf = (kind: string, team: number) => (team !== 0 && LOOKS.buildings[kind]?.aims ? Math.PI : 0);

interface Site { b: Building; height: number; ruined: number }

export class Structures {
  private readonly kinds = new Map<string, { mesh: THREE.InstancedMesh; height: number }>();
  private readonly sites = new Map<number, Site>();
  private readonly tints = TEAM_COLORS.map((c) => new THREE.Color(c));
  private readonly dummy = new THREE.Object3D();
  private readonly material = teamMaterial();
  private moving = 0;
  /** The faction of each player. */
  private factions: string[] = [];
  private time = 0;

  constructor(private readonly scene: THREE.Object3D) {}

  prepare(kinds: string[], factions: string[]): void {
    this.factions = factions;
    for (const kind of kinds) this.kindOf(kind);
    for (const faction of factions) for (const kind of ['castle', 'treasury']) this.kindOf(styled(kind, faction));
  }
  heightAt(b: Building): number { return this.heightOf(this.lookOf(b)); }
  private lookOf(b: Building): string { return styled(b.kind, this.factions[b.owner] ?? ''); }
  heightOf(kind: string): number { return this.kindOf(kind).height; }
  shape(kind: string): THREE.BufferGeometry { return this.kindOf(kind).mesh.geometry; }

  private kindOf(kind: string): { mesh: THREE.InstancedMesh; height: number } {
    let known = this.kinds.get(kind);
    if (known) return known;
    const geometry = shapeOf(kind), mesh = new THREE.InstancedMesh(geometry, this.material, kind.startsWith('castle') ? 2 : MOST);
    geometry.computeBoundingBox();
    mesh.setColorAt(0, this.tints[0]);
    Object.assign(mesh, { frustumCulled: false, castShadow: true, receiveShadow: true, count: 0 });
    this.scene.add(mesh);
    this.kinds.set(kind, (known = { mesh, height: geometry.boundingBox!.max.y }));
    return known;
  }

  ruin(b: Building): void {
    const site = this.sites.get(b.id);
    if (site) site.ruined = this.time;
    this.moving = SINKS;
  }

  clear(): void { this.sites.clear(); this.moving = 1; }

  /** Returns whether anything moved, so that shadows are drawn again. */
  update(list: Building[], dt: number): boolean {
    this.time += dt;
    let changed = false;
    for (const b of list) if (this.follow(b)) changed = true;
    if (changed) this.moving = Math.max(this.moving, 0.4);
    if (this.moving <= 0) return false;
    this.moving -= dt;
    this.draw(dt);
    return true;
  }

  /** Returns whether a building is new here or still grows. */
  private follow(b: Building): boolean {
    const site = this.sites.get(b.id);
    if (!site) { this.sites.set(b.id, { b, height: b.building > 0 ? 0.05 : 1, ruined: 0 }); return true; }
    const other = site.b !== b;
    site.b = b;
    return other || b.building > 0;
  }

  private draw(dt: number): void {
    const counts = new Map<string, number>();
    for (const [id, site] of this.sites) {
      const { b } = site, look = this.lookOf(b), { mesh } = this.kindOf(look), at = counts.get(look) ?? 0, side = turnOf(look, b.team);
      if (site.ruined > 0 && this.time - site.ruined > SINKS) { this.sites.delete(id); continue; }
      const whole = b.building > 0 ? 0.25 + 0.7 * (1 - b.building / ticks(BUILDINGS[b.kind].buildTime || 1)) : 1, gone = site.ruined > 0 ? (this.time - site.ruined) / SINKS : 0;
      site.height += (whole - site.height) * (1 - Math.exp(-dt * 10));
      this.dummy.position.set(b.x - MID_X, -gone * gone * 3, b.y - MID_Z);
      this.dummy.rotation.set(gone * 0.18, side, gone * 0.12);
      this.dummy.scale.set(1, Math.max(0.03, site.height), 1);
      this.dummy.updateMatrix();
      if (at >= mesh.instanceMatrix.count) continue;
      mesh.setMatrixAt(at, this.dummy.matrix);
      mesh.setColorAt(at, this.tints[b.team]);
      counts.set(look, at + 1);
    }
    for (const [kind, { mesh }] of this.kinds) {
      mesh.count = counts.get(kind) ?? 0;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
}
