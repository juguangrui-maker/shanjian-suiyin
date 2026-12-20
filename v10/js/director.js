import * as T from './three.module.js'

const { sin, cos, atan, atan2, hypot, tan, PI } = Math
const { clamp, lerp, smoothstep, degToRad, radToDeg } = T.MathUtils
const wrap = angle => atan2(sin(angle), cos(angle))
const throne = new T.Vector3(0, 3, -8.2)
const hallLimit = 15.3
const walkRadius = 4.85
const walkPitch = .115

const cutaway = `
  float gardenHeight = cameraPosition.y + vGardenOffset.y;
  float gardenDepth = -dot(vGardenOffset.xz, gardenSight.xy);
  float gardenGap = gardenSight.z - gardenDepth;
  if (gardenSight.z > 0.0 && gardenGap > 0.0 && gardenHeight > gardenFloor) {
    float side = abs(dot(vGardenOffset.xz, vec2(gardenSight.y, -gardenSight.x)));
    float nearLens = 1.0 - smoothstep(0.7, 2.8, gardenDepth);
    float width = 0.92 + 1.55 * nearLens + gardenSight.w * gardenDepth;
    float fade = 1.0 - smoothstep(width, width + 0.68, side);
    fade *= smoothstep(0.0, 0.32, gardenGap) * smoothstep(gardenFloor, gardenFloor + 0.12, gardenHeight);
    fade *= 1.0 - smoothstep(2.2, 2.95, gardenHeight - max(0.0, cameraPosition.y - 1.8) * gardenGap / gardenSight.z);
    float threshold = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (threshold < fade) discard;
  }`

function installCutaway(scene, blocks) {
  const sight = { value: new T.Vector4(0, 0, 0, 0) }
  const floor = { value: .13 }
  const garden = scene.getObjectByName('听雨山居') || scene
  const materials = new Set()
  for (const mesh of garden.children) {
    if (!mesh.isMesh || mesh.isSkinnedMesh || !mesh.material.colorWrite) continue
    if (/^(层峦|涧水|庭园行走面|shade · |glow · )/.test(mesh.name)) continue
    if (!mesh.isInstancedMesh && !/^(庭园 · |风中愿带)|透光绡/.test(mesh.name)) continue
    const material = mesh.material
    if (materials.has(material)) continue
    materials.add(material)
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    const land = mesh.name === '庭园 · land'
    material.customProgramCacheKey = () => key + (land ? '/garden-eaves' : '/garden-cut')
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.gardenSight = sight
      shader.uniforms.gardenFloor = floor
      const varying = 'varying vec3 vGardenOffset;\n'
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n vGardenOffset = mvPosition.xyz * mat3(viewMatrix);')
      shader.fragmentShader = varying + 'uniform vec4 gardenSight; uniform float gardenFloor;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' +
        (land ? 'if (cameraPosition.y + vGardenOffset.y > 2.6) {' + cutaway + '}' : cutaway))
    }
    material.needsUpdate = true
  }

  const structures = blocks.filter(block => block.r >= .55)
  return (player, yaw, distance, rest=0) => {
    floor.value = Math.max(.13,player.y+.085+rest*.71)
    const across = sin(yaw), back = cos(yaw)
    let coverage = 0
    if (distance > 0) {
      for (const block of structures) {
        const left = block.x - player.x, depth = block.z - player.z
        const along = clamp(left * across + depth * back, 0, distance)
        const clearance = hypot(left - along * across, depth - along * back) - block.r
        coverage = Math.max(coverage, 1 - smoothstep(-.15, .75, clearance))
      }
    }
    sight.value.set(across, back, distance, coverage * 1.15)
  }
}

function roomBehind(player, bearing) {
  const radial = player.x * sin(bearing) + player.z * cos(bearing)
  const remaining = hallLimit ** 2 - player.x ** 2 - player.z ** 2
  return Math.sqrt(Math.max(0, radial * radial + remaining)) - radial
}

export function makeDirector(camera, gardenScene, blocks = []) {
  const fadeGarden = installCutaway(gardenScene, blocks)
  let yaw = 0, heading = 0, orbit = 0
  let pitch = walkPitch, elevation = pitch
  let radius = walkRadius, distance = radius
  let manual = false, turning = false, previousMode

  function turn(deltaYaw, deltaPitch) {
    if (!turning) heading = orbit
    heading = wrap(heading + deltaYaw)
    pitch = clamp(pitch + deltaPitch, -.09, 1.03)
    manual = turning = true
  }

  function zoom(delta) {
    radius = clamp(radius + delta, 3.25, 9)
  }

  function face(angle) {
    heading = wrap(angle)
    turning = false
    manual = true
  }

  function reset() {
    face(0)
    radius = walkRadius
    pitch = walkPitch
    manual = false
  }

  function frame(player, bearing, depth, height, aim, tilt, lens) {
    yaw = wrap(bearing)
    camera.position.set(player.x + depth * sin(yaw), player.y + height, player.z + depth * cos(yaw))
    camera.rotation.set(tilt, aim, 0, 'YXZ')
    const fov = radToDeg(2 * atan(lens))
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }

  function walk(dt, player, point, snap, rest) {
    if (!point) manual = false
    if (point && !manual && hypot(player.x - point.x, player.z - point.z) > 1.1) {
      heading = atan2(player.x - point.x, player.z - point.z)
      turning = false
    }
    const damp = speed => snap ? 1 : 1 - Math.exp(-speed * dt)
    const gap = wrap(heading - orbit)
    const step = gap * damp(turning ? 23 : 5)
    orbit = wrap(orbit + (snap || turning ? step : clamp(step, -2.8 * dt, 2.8 * dt)))
    elevation = lerp(elevation, pitch, damp(18))
    distance = lerp(distance, radius, damp(12))
    const gate = smoothstep(player.z, 19.5, 24) * (1 - smoothstep(Math.abs(player.x), 1, 5))
      * smoothstep(cos(orbit), .55, .95)
    const boom = distance - .44 * gate
    const depth = lerp(boom * cos(elevation),3.84,rest)
    const height = lerp(Math.max(.58, .92 + boom * sin(elevation) - .28 * gate),1.64,rest)
    const narrow = 1 - smoothstep(camera.aspect, .5, 1)
    const lens = tan(degToRad(33.5 + 4.5 * gate - rest*(4-5*narrow)))
    const tilt = atan((.56-rest*.15) * lens) - atan2(height, depth)
    frame(player, orbit, depth, height, orbit + rest*(.076+.047*narrow), tilt, lens)
    fadeGarden(player, yaw, rest===1 ? 0 : depth,rest)
  }

  function hall(mode, player, focus, progress) {
    const entry = mode === 'entry' ? 1 - smoothstep(progress, 0, 1) : 0
    const settle = mode === 'ring' ? 1 : mode === 'sit' ? smoothstep(progress, 0, 1) : 0
    const chime = mode === 'ring' ? .085 * sin(PI * progress) ** 2 : 0
    const left = player.x - focus.x, back = player.z - focus.z
    const side = Math.sign(left) * smoothstep(Math.abs(left), 0, 2.32)
    const angle = Math.abs(atan2(left, back))
    const narrow = 1 - smoothstep(camera.aspect, .55, 1)
    const bearing = side * (camera.aspect < 1.3 ? .42 + .17 * smoothstep(angle, .63, .95) : -.415)
    const aisle = narrow * (1 - Math.abs(side))
    const start = 5.85 + .55 * entry + .72 * aisle
    const track = start - 1.02 * settle - chime
    const clearance = Math.min(1, roomBehind(player, bearing) / start)
    const depth = clearance * track
    const height = 2.74 - .41 * entry - .78 * settle + .18 * aisle + .55 * (1 - clearance)
    const toThrone = atan2(left + depth * sin(bearing), back + depth * cos(bearing))
    const pan = wrap(toThrone - bearing) * .52
    const aim = bearing + pan
    const reach = depth * cos(pan)
    const lens = tan(degToRad(27.5)) * track / reach * (1 + .1 * narrow + .08 * aisle) * lerp(.55, 1, clearance)
    const tilt = atan((.58 - .025 * settle) * lens) - atan2(height, reach)
    frame(player, bearing, depth, height, aim, tilt, lens)
    fadeGarden(player, yaw, 0)
  }

  function portrait(player, point) {
    const bearing = (point ? atan2(point.x - player.x, point.z - player.z) : orbit) + .16
    const depth = point ? Math.min(2.08, roomBehind(player, bearing)) : 2.5
    const eyes = point ? .86 : 1.12
    const lens = Math.max(.55, .37 / camera.aspect)
    frame(player, bearing, depth, eyes + .07, bearing, -atan2(.19, depth), lens)
    fadeGarden(player, yaw, point ? 0 : depth)
  }

  function update(dt, { mode = 'walk', player, point, progress = 0, snap = false }) {
    if (mode === 'walk' || mode === 'waterside') walk(dt, player, point, snap || !previousMode,mode==='waterside'?smoothstep(progress,0,1):0)
    else if (mode === 'portrait') portrait(player, point)
    else hall(mode, player, point || throne, clamp(progress, 0, 1))
    previousMode = mode
  }

  return { update, turn, zoom, reset, face, clearCutaway(position){fadeGarden(position,0,0)},get yaw() { return yaw } }
}
