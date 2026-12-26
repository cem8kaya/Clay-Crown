import {
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import type { MakeMaterials } from '../types'
import skyCode from './atmosphere_sky.glsl?raw'
import airCode from './fog_haze.glsl?raw'
import terrainCode from './terrain.glsl?raw'
import waterCode from './water.glsl?raw'

// One deterministic, mipmapped field for fine sediment, foam and turbulent air.
// Sampling this at multiple scales keeps details stable on distant tiles.
function grain() {
  const data = new Uint8Array(256 * 256 * 4)
  let seed = 1792
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const texture = new DataTexture(data, 256, 256)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const terrainVaryings = 'varying vec3 vLand; varying float vWet; varying float vRock;'
export const createMaterials: MakeMaterials = () => {
  const uniforms = {
    uClock: { value: 0 },
    uSun: { value: new Vector3(-0.6, 0.75, -0.3).normalize() },
    uFocus: { value: new Vector3() },
    uGrain: { value: grain() },
  }
  const terrain = new MeshStandardMaterial({
    name: 'Alluvium',
    roughness: 0.96,
    vertexColors: true,
    side: DoubleSide,
    // The atmosphere is applied in linear light, so disable built-in sRGB fog.
    fog: false,
  })
  terrain.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = `attribute float moisture;
      ${terrainVaryings}
      ${shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vLand = (modelMatrix * vec4(transformed,1.)).xyz;
        vWet = moisture;
        vRock = 1. - abs(normal.y);
      `,
      )}`
    shader.fragmentShader = `${terrainVaryings}
      ${airCode}
      ${terrainCode}
      ${shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          diffuseColor.rgb = floodplain(diffuseColor.rgb, vLand, vWet, vRock);
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          outgoingLight = aerial(outgoingLight, vLand, vWet);
          #include <opaque_fragment>
        `,
        )}`
  }

  function water(stream: boolean) {
    return new ShaderMaterial({
      name: stream ? 'Stream' : 'Gulf',
      uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...uniforms },
      defines: stream ? { STREAM: 1 } : {},
      lights: true,
      transparent: stream,
      forceSinglePass: true,
      side: DoubleSide,
      vertexShader: `
        #include <common>
        #include <shadowmap_pars_vertex>
        varying vec3 vGround;
        varying vec2 vStream;
        #ifdef STREAM
          attribute float riverAlpha;
          varying float vRiverAlpha;
        #endif
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.);
          vGround = worldPosition.xyz;
          vStream = uv;
          #ifdef STREAM
            vRiverAlpha = riverAlpha;
          #endif
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
          #include <beginnormal_vertex>
          #include <defaultnormal_vertex>
          #include <shadowmap_vertex>
        }`,
      fragmentShader: airCode + '\n' + waterCode,
    })
  }
  // Project the sky at the far clip plane, even when the orbit camera is
  // orthographic. A virtual 50° lens supplies rays for the distant hemisphere.
  const sky = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      name: 'Daylight',
      uniforms,
      vertexShader: `
      varying vec3 vRay;
      void main() {
        float size = isOrthographic ? .466 * projectionMatrix[1][1] : 1.;
        vec2 xy = size * position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        vRay = vec3(xy, -1.) * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
      fragmentShader: skyCode,
      depthWrite: false,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 9999
  return {
    terrain,
    river: water(true),
    sea: water(false),
    sky,
    update(time, sun, target) {
      uniforms.uClock.value = time
      uniforms.uSun.value.copy(sun).normalize()
      uniforms.uFocus.value.copy(target)
    },
  }
}
