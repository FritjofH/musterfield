import { ShaderChunk } from 'three';

/**
 * Softens the edge of a shadow with two lookups in place of the five turning ones of three.js. Those took over
 * a third of the time of a picture, for a difference of a few centimetres on the ground.
 */
const FIVE = /float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/;
const TWO = `vec2 aside = radius * vec2( 0.5, 0.25 );
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + aside, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy - aside, shadowCoord.z ) )
				) * 0.5;`;
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(FIVE, TWO);
