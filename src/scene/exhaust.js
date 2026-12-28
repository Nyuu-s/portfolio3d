import * as THREE from 'three'

const COUNT = 320

const vertexShader = `
uniform float time;
uniform float power;
uniform float screenHeight;
attribute vec4 seed;
varying float vAge;
varying float vSeed;

void main(){
    // Every particle goes from the nozzle (0) to the end of the trail (1), again and again
    vAge = fract(seed.x + time * (1.1 + seed.y * 0.8));
    vSeed = seed.y;
    float angle = seed.z * 6.2832;
    float spread = (0.05 + 0.22 * vAge) * sqrt(seed.w);
    vec3 particle = vec3(cos(angle) * spread, -vAge * 1.5 * power, sin(angle) * spread);

    vec4 viewPosition = modelViewMatrix * vec4(particle, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    // Same size in units with both kinds of camera
    float unit = length(modelViewMatrix[1].xyz) * projectionMatrix[1][1] / gl_Position.w;
    gl_PointSize = (0.09 + 0.2 * vAge) * (0.4 + 0.6 * power) * unit * screenHeight * 0.5;
}
`

const fragmentShader = `
uniform float power;
varying float vAge;
varying float vSeed;

void main(){
    float disc = smoothstep(0.5, 0.05, distance(gl_PointCoord, vec2(0.5)));
    // Fire, then smoke
    vec3 color = mix(vec3(1.0, 0.95, 0.7), vec3(1.0, 0.55, 0.1), smoothstep(0.0, 0.25, vAge));
    color = mix(color, vec3(0.9, 0.2, 0.05), smoothstep(0.2, 0.5, vAge));
    color = mix(color, vec3(0.4 + 0.15 * vSeed), smoothstep(0.4, 0.7, vAge));
    float opacity = mix(0.85, 0.28, smoothstep(0.2, 0.6, vAge)) * (1.0 - vAge);
    gl_FragColor = vec4(color, disc * opacity * smoothstep(0.0, 0.15, power));
}
`

// Fire and smoke under the rocket. 1 unit is the height of the rocket, (0, 0, 0) is its nozzle.
export function createExhaust() {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
  geometry.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: COUNT * 4 }, Math.random), 4))

  const uniforms = { time: { value: 0 }, power: { value: 0 }, screenHeight: { value: 1 } }
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false,
  }))
  points.frustumCulled = false // the shader moves the particles, three doesn't know where they are
  points.renderOrder = 2

  const size = new THREE.Vector2()
  points.onBeforeRender = (renderer) => { uniforms.screenHeight.value = renderer.getDrawingBufferSize(size).y }

  return {
    points,
    power: uniforms.power, // 0: off, 1: full
    update: (delta) => { uniforms.time.value += delta },
  }
}
