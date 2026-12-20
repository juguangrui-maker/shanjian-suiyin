import * as T from './three.module.js'
import { paint } from './textile.js'
import { street } from './fair.js'
import { outdoor } from './outdoor.js'
import { buildThreshold } from './threshold.js'
import { retreats,benches } from './layout.js'
import { grounds,mainTent,mainRadius,marketGate,theatre,crossings,gateDepth,pavilionSite,pond,wishTree } from './layout.js'

const pi = Math.PI
const turn = 2 * pi
const sides = [-1, 1]
const up = new T.Vector3(0, 1, 0)
const vec = (left, height, depth) => new T.Vector3(left, height, depth)
const polar = (radius, angle, height) => vec(radius * Math.sin(angle), height, radius * Math.cos(angle))
const mix = T.MathUtils.lerp
const clamp = value => T.MathUtils.clamp(value, 0, 1)
const tint = (color, value) => new T.Color(color).multiplyScalar(value)
const blend = (start, end, ratio) => new T.Color(start).lerp(new T.Color(end), clamp(ratio))

function foliageShape(outline) {
  const shape = new T.Shape(outline.map(([left, depth]) => new T.Vector2(left, depth)))
  return new T.ShapeGeometry(shape).rotateX(-pi / 2)
}

function sampler(seed) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return mix(low, high, seed / 4294967296)
  }
}

function texture(size, sample) {
  const pixels = new Uint8Array(size * size * 4)
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const [value, alpha = 1] = sample(col, row, col / size, row / size)
      const offset = 4 * (row * size + col)
      pixels.fill(Math.round(clamp(value) * 255), offset, offset + 3)
      pixels[offset + 3] = Math.round(clamp(alpha) * 255)
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function finishes() {
  const random = sampler(719)
  const grain = texture(256, (col, row, across, along) => {
    const warp = Math.sin(turn * along) * .8 + Math.cos(turn * (2 * along - across))
    const vein = Math.sin(turn * across * 13 + warp * 2.1)
    return [random(.81, .98) - .15 * vein ** 6 - .06 * Math.cos(turn * across * 4 + warp)]
  })
  const weave = texture(128, (col, row, across, along) => {
    const thread = ((col >> 1) + (row >> 1)) % 2 ? col : row
    const diamond = Math.cos(turn * across * 2) + Math.cos(turn * along * 2)
    return [random(.86, .96) - (thread % 4 === 0 ? .19 : 0) - (Math.abs(diamond) < .19 ? .12 : 0)]
  })
  const stone = texture(256, (col, row, across, along) => {
    let value = random(.79, 1)
    for (const frequency of [2, 5, 13, 32]) {
      value += .046 * Math.cos(turn * (across * frequency + along)) * Math.sin(turn * (along * frequency - across * 3))
    }
    return [value]
  })
  const tiles = texture(128, (col, row, across, along) => {
    const roll = .5 + .5 * Math.cos(turn * across)
    return [random(.84, .95) - .28 * roll ** 4 + .08 * Math.sin(turn * across) - .32 * along ** 12]
  })
  const falloff = texture(64, (col, row, across, along) =>
    [1, Math.max(0, 1 - 2 * Math.hypot(across - .5, along - .5)) ** 1.8])
  const flat = { side: T.DoubleSide, roughness: .91 }
  const cloth = new T.MeshStandardMaterial({ ...flat, map: weave, transparent: true, opacity: .87, depthWrite: false })
  const pool = { map: falloff, transparent: true, depthWrite: false, toneMapped: false }
  return {
    stone: new T.MeshStandardMaterial({ roughness: .92, map: stone }),
    wood: new T.MeshStandardMaterial({ roughness: .77, map: grain }),
    gold: new T.MeshStandardMaterial({ roughness: .39, metalness: .36, emissive: 0x39210a }),
    leaf: new T.MeshStandardMaterial({ ...flat, flatShading: true }),
    land: new T.MeshStandardMaterial({ ...flat, map: stone }),
    roof: new T.MeshStandardMaterial({ ...flat, map: tiles }),
    silk: new T.MeshStandardMaterial({ ...flat, map: weave }),
    cloth,
    light: new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
    shade: new T.MeshBasicMaterial({ ...pool, opacity: .78 }),
    glow: new T.MeshBasicMaterial({ ...pool, blending: T.AdditiveBlending, opacity: .76 })
  }
}

export function makeGarden(scene, residents, fair) {
  const garden = new T.Group()
  garden.name = '听雨山居'
  const wide = !residents && fair==null
  const ground = new T.Mesh(new T.PlaneGeometry(wide?grounds.east-grounds.west:50,wide?grounds.south-grounds.north:54), new T.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, side: T.DoubleSide
  }))
  ground.name = '庭园行走面'
  ground.rotation.x = -pi / 2
  ground.position.z = wide?(grounds.north+grounds.south)/2:0
  ground.updateMatrixWorld()
  garden.add(ground)

  const blocks = []
  const spots = []
  const random = sampler(37217)
  const pick = values => values[Math.floor(random(0, values.length))]
  const mat = finishes()
  const ink = 0x263e40
  const jade = 0x346563
  const oak = 0x63382a
  const dark = 0x422821
  const cedar = 0x965037
  const bronze = 0xb48144
  const gold = 0xedc27b
  const rice = 0xf3dfb2
  const red = 0xae3926
  const vermilion = 0xc64228
  const malachite = 0x218b73
  const indigo = 0x1e3649
  const slate = 0x737c76
  const ash = 0xb8b2a1
  const forms = {
    box: new T.BoxGeometry(),
    post: new T.CylinderGeometry(1, 1, 1, 9),
    round: new T.CylinderGeometry(1, 1, 1, 48),
    rod: new T.CylinderGeometry(1, 1, 1, 5, 1, true),
    thread: new T.CylinderGeometry(1, 1, 1, 3, 1, true),
    twig: new T.CylinderGeometry(.61, 1, 1, 6, 1, true),
    bead: new T.SphereGeometry(1, 9, 5),
    bud: new T.IcosahedronGeometry(1, 0),
    cap: new T.OctahedronGeometry(1),
    maple: foliageShape([[0, -1], [-.22, -.31], [-.78, -.66], [-.44, -.02], [-1, .08],
      [-.22, .36], [0, .66], [.22, .36], [1, .08], [.44, -.02], [.78, -.66], [.22, -.31]]),
    needles: foliageShape([[0, -.73], [-1, .01], [-.42, -.04], [-.72, .65], [-.24, .28],
      [0, 1.24], [.23, .32], [.81, .79], [.46, .06], [1, .22]]),
    plane: new T.PlaneGeometry()
  }
  const frame = new T.Matrix4()
  function place(left, depth, yaw, build) {
    const parent = frame.clone()
    frame.multiply(new T.Matrix4().makeRotationY(yaw).setPosition(left, 0, depth))
    build()
    frame.copy(parent)
  }
  function block(left, depth, radius) {
    const center = vec(left, 0, depth).applyMatrix4(frame)
    blocks.push({ x: center.x, z: center.z, r: radius })
  }
  function footprint(width, length, left = 0, depth = 0) {
    const radius = Math.min(length / 2, width / 2, 1.32)
    const columns = Math.ceil((width - 2 * radius) / (radius * 1.3))
    const rows = Math.ceil((length - 2 * radius) / (radius * 1.3))
    for (let col = 0; col <= columns; col++) {
      for (let row = 0; row <= rows; row++) {
        block(left + (width - radius * 2) * (col / (columns || 1) - .5),
          depth + (length - radius * 2) * (row / (rows || 1) - .5), radius)
      }
    }
  }
  function spot(id, name, left, depth, radius = 2.35) {
    const center = vec(left, 0, depth).applyMatrix4(frame)
    spots.push({ id, name, x: center.x, z: center.z, radius })
  }

  const batches = new Map()
  const surfaces = new Map()
  const matrix = new T.Matrix4()
  const identity = new T.Quaternion()
  const rotation = (pitch = 0, yaw = 0, roll = 0) => new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
  function piece(form, finish, color, center, size, spin = identity) {
    const key = form + finish
    if (!batches.has(key)) batches.set(key, { form, finish, transforms: [], colors: [] })
    const batch = batches.get(key)
    matrix.compose(center, spin, size).premultiply(frame).toArray(batch.transforms, batch.colors.length * 16)
    batch.colors.push(new T.Color(color))
  }
  function box(finish, color, left, height, depth, width, rise, length, yaw = 0) {
    piece('box', finish, color, vec(left, height, depth), vec(width, rise, length), rotation(0, yaw))
  }
  function post(finish, color, left, height, depth, radius, rise, form = 'post') {
    piece(form, finish, color, vec(left, height, depth), vec(radius, rise, radius))
  }
  function bar(finish, color, start, end, radius, form = 'rod', thickness = radius) {
    const axis = end.clone().sub(start)
    const length = axis.length()
    if (length < .0001) return
    const kind = form === 'rod' && radius < .043 ? 'thread' : form
    piece(kind, finish, color, start.clone().lerp(end, .5), vec(radius, length, thickness),
      new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
  }
  function line(finish, color, points, radius) {
    for (let index = 1; index < points.length; index++) {
      bar(finish, color, points[index - 1], points[index], radius)
    }
  }
  function sample(count, evaluate) {
    return Array.from({ length: count + 1 }, (_, index) => evaluate(index / count))
  }
  function ring(finish, color, radius, height, width, count = 48) {
    line(finish, color, sample(count, ratio => polar(radius, turn * ratio, height)), width)
  }
  function wash(left, depth, width, length, color = 0x171e1a, height = .042, finish = 'shade') {
    piece('plane', finish, color, vec(left, height, depth), vec(width, length, 1), rotation(-pi / 2))
  }
  function surface(finish, columns, rows, evaluate, repeatU = 1, repeatV = 1) {
    if (!surfaces.has(finish)) surfaces.set(finish, { positions: [], colors: [], indices: [], uvs: [] })
    const data = surfaces.get(finish)
    const offset = data.positions.length / 3
    const color = new T.Color()
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        const across = col / columns
        const along = row / rows
        const [point, shade] = evaluate(across, along)
        point.applyMatrix4(frame).toArray(data.positions, data.positions.length)
        color.set(shade).toArray(data.colors, data.colors.length)
        data.uvs.push(across * repeatU, along * repeatV)
        if (!row || !col) continue
        const last = offset + row * (columns + 1) + col
        const first = last - columns - 2
        data.indices.push(first, first + 1, last, first, last, last - 1)
      }
    }
  }
  function flush(finish, name) {
    const data = surfaces.get(finish)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(data.uvs, 2))
    geometry.setIndex(data.indices)
    geometry.computeVertexNormals()
    const material = mat[finish].clone()
    material.vertexColors = true
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.castShadow = finish !== 'light' && finish !== 'cloth'
    mesh.receiveShadow = finish !== 'light'
    garden.add(mesh)
    surfaces.delete(finish)
    return mesh
  }
  function finishBatches() {
    for (const finish of surfaces.keys()) flush(finish, '庭园 · ' + finish)
    for (const { form, finish, transforms, colors } of batches.values()) {
      const mesh = new T.InstancedMesh(forms[form], mat[finish], colors.length)
      mesh.name = finish + ' · ' + form
      mesh.instanceMatrix.array.set(transforms)
      colors.forEach((color, index) => mesh.setColorAt(index, color))
      mesh.castShadow = !['glow', 'shade', 'light', 'gold'].includes(finish)
      mesh.receiveShadow = !mat[finish].isMeshBasicMaterial
      if (finish === 'glow') mesh.renderOrder = 3
      garden.add(mesh)
    }
    batches.clear()
  }

  function lantern(left, height, depth, size, drop = .38, amber = false) {
    const body = (angle, ratio) => {
      const radius = size * (.19 + .18 * Math.sin(pi * ratio) ** .68) * (1 - .032 * Math.cos(angle * 12))
      return polar(radius, angle, height + size * (ratio - .5) * .85).add(vec(left, 0, depth))
    }
    surface('light', size >= 1 ? 24 : 12, 8, (across, along) => {
      const color = blend(amber ? 0xc66b33 : 0x83190e, amber ? 0xffe3a0 : 0xff5425, Math.sin(pi * along) ** .65)
      return [body(turn * across, along), color.multiplyScalar(.92 - .08 * Math.cos(turn * 12 * across))]
    })
    post('wood', dark, left, height + size * .45 + drop / 2, depth, .014 * size, drop)
    for (const side of sides) {
      post('gold', bronze, left, height + side * .445 * size, depth, .205 * size, .08 * size)
      post('wood', dark, left, height + side * .49 * size, depth, .155 * size, .04 * size)
    }
    for (let rib = 0; size >= 1 && rib < 6; rib++) {
      line('gold', gold, sample(6, ratio => body(turn * rib / 6, ratio)), .009 * size)
    }
    post('gold', gold, left, height - .59 * size, depth, .046 * size, .15 * size)
    post('silk', red, left, height - .83 * size, depth, .039 * size, .37 * size)
    piece('bead', 'gold', gold, vec(left, height - .68 * size, depth), vec(.065, .065, .065).multiplyScalar(size))
  }

  function roof(width, length, height, rise, lift = .53) {
    const half = width / 2
    const end = length / 2
    const ridge = Math.max(.12, half - end * .74)
    const corners = [[-half, end], [half, end], [half, -end], [-half, -end]]
    const ridgePoint = (left, depth) => vec(Math.sign(left) * ridge, height + rise, Math.sign(depth) * .04)
    for (let face = 0; face < 4; face++) {
      const [left, near] = corners[face]
      const [right, far] = corners[(face + 1) % 4]
      const span = face % 2 ? length : width
      const columns = Math.ceil(span / .34) * 2
      const start = ridgePoint(left, near)
      const stop = ridgePoint(right, far)
      function tile(across, along, extra = 0) {
        const tip = Math.abs(across * 2 - 1) ** 4
        const curl = lift * tip * (1 - along) ** 2
        const point = vec(mix(left, right, across), height, mix(near, far, across))
        point.lerp(start.clone().lerp(stop, across), along)
        point.y = height + rise * (.37 * along + .63 * along ** 2) + curl + extra
        return point
      }
      surface('roof', columns, 8, (across, along) => {
        const value = .86 + .12 * Math.cos(pi * columns * across) + .1 * along
        return [tile(across, along, .023 * Math.cos(pi * columns * across)), tint(0x446060, value)]
      }, columns, 10)
      surface('land', columns / 2, 5, (across, along) =>
        [tile(across, along, -.112), blend(oak, dark, along)], span * 2, 1)
      surface('silk', columns, 1, (across, along) =>
        [tile(across, 0, -.185 + .21 * along), along ? ink : jade])
      line('gold', bronze, sample(columns / 2, ratio => tile(ratio, 0, -.15)), .027)
      line('stone', 0x526460, sample(10, ratio => tile(0, ratio, .06)), .104)
      line('gold', bronze, sample(10, ratio => tile(0, ratio, .149)), .025)
      for (let tileIndex = 0; tileIndex <= columns; tileIndex += 2) {
        const ratio = tileIndex / columns
        piece('cap', 'stone', 0x809087, tile(ratio, 0, -.038), vec(.076, .076, .076))
        if (tileIndex % 4 === 0) bar('wood', cedar, tile(ratio, .015, -.16), tile(ratio, .42, -.25), .08, 'box')
      }
      const tip = tile(0, 0)
      const horn = tip.clone().add(vec(Math.sign(left) * .18, .39, Math.sign(near) * .18))
      bar('gold', bronze, tip, horn, .09, 'twig')
      piece('bud', 'gold', gold, horn, vec(.062, .105, .062))
    }
    const peak = height + rise
    box('stone', ink, 0, peak + .06, 0, 2 * ridge + .32, .23, .26)
    bar('stone', 0x647875, vec(-ridge - .2, peak + .16, 0), vec(ridge + .2, peak + .16, 0), .11)
    for (const side of sides) {
      const tail = sample(7, ratio => vec(side * (ridge - .32 + ratio * .78), peak + .18 + ratio ** 3 * .48, 0))
      line('stone', ink, tail, .105)
      line('gold', bronze, tail.map(point => point.add(vec(0, .094, 0))), .029)
    }
  }

  function column(left, depth, height, radius, base) {
    post('stone', slate, left, base + .105, depth, radius * 1.78, .21)
    post('stone', ash, left, base + .245, depth, radius * 1.49, .1)
    post('wood', oak, left, (height + base) / 2, depth, radius, height - base)
    for (const level of [base + .32, base + .49, height - .69]) {
      post('gold', bronze, left, level, depth, radius + .014, .051)
    }
    for (let tier = 0; tier < 3; tier++) {
      const size = radius * (2.5 + tier * 1.5)
      const level = height - .47 + tier * .17
      box('wood', tier === 1 ? cedar : jade, left, level, depth, size, .175, size * .54)
      box('wood', oak, left, level + .075, depth, size * .42, .13, size * 1.03)
    }
    for (const side of sides) {
      bar('wood', cedar, vec(left, height - .78, depth), vec(left + side * Math.min(.81, radius * 4.7), height - .19, depth), .134, 'box')
    }
  }

  function portico(width, length, height, rise, bays, base = .14, radius = .16) {
    const span = width / bays
    for (const side of sides) {
      const depth = length / 2 * side
      for (let bay = 0; bay <= bays; bay++) column(bay * span - width / 2, depth, height, radius, base)
      box('wood', oak, 0, height - .18, depth, width + .95, .35, .32)
      box('wood', jade, 0, height - .4, depth, width + .3, .14, .21)
      box('gold', bronze, 0, height - .317, depth, width + .42, .044, .34)
      box('wood', dark, side * width / 2, height - .14, 0, .31, .28, length + 1)
      for (let bay = 0; bay < bays; bay++) {
        const center = (bay + .5) * span - width / 2
        const count = Math.floor(span / .38)
        for (let cell = 0; cell < count; cell++) {
          const left = center + (cell - (count - 1) / 2) * .38
          box('wood', cell % 2 ? cedar : dark, left, height - .18, depth + side * .17, .3, .186, .02)
          box('gold', bronze, left, height - .18, depth + side * .187, .074, .075, .025)
        }
      }
    }
    roof(width + 1.96, length + 1.94, height, rise, radius * 3.1)
  }

  function screen(left, depth, width, base, height) {
    box('silk', 0xdbc9a4, left, base + height / 2, depth, width, height, .075)
    for (const side of sides) {
      box('wood', dark, left + side * width / 2, base + height / 2, depth, .104, height, .14)
      box('wood', oak, left, base + height * (.5 + side * .46), depth, width, .105, .14)
    }
    const count = Math.ceil(width / .34)
    for (let col = 1; col < count; col++) {
      box('wood', oak, left + width * (col / count - .5), base + height / 2, depth, .041, height, .123)
    }
    for (const ratio of [.19, .25, .75, .81]) {
      box('wood', oak, left, base + height * ratio, depth, width, .042, .123)
    }
  }

  function moon(left, height, depth, radius, luminous) {
    const point = (angle, scale = 1) => vec(left + Math.cos(angle) * radius * scale, height + Math.sin(angle) * radius * scale, depth)
    if (luminous) {
      piece('round', 'light', 0xffd48a, vec(left, height, depth - .05), vec(radius, .04, radius), rotation(pi / 2))
      const inlay = (across, along, layer) => vec(left + across * radius, height + along * radius, depth + .009 * layer)
      piece('round', 'light', 0xfff0be, inlay(-.18, .24, 1), vec(radius * .19, .012, radius * .19), rotation(pi / 2))
      for (let layer = 0; layer < 3; layer++) {
        surface('light', 40, 1, (across, along) => {
          const offset = (across - .5) * 1.46
          const floor = -Math.sqrt(.74 ** 2 - offset ** 2)
          const peak = .33 * Math.cos(8 * offset + 1.28 * layer) + .067 * Math.sin(21 * offset + layer)
          const top = mix(floor, peak - layer * .145, Math.sin(Math.PI * across) ** .62)
          return [inlay(offset, mix(floor, top, along), layer + 2), [0xd89c56, 0xaa6a38, 0x6f4935][layer]]
        })
      }
      for (const [offset, level] of [[.19, .37], [.42, .28], [.29, .19]]) {
        for (const side of sides) {
          line('wood', dark, sample(4, ratio => inlay(offset + side * .087 * ratio,
            level + .043 * Math.sin(2.18 * ratio), 7)), .012 * radius)
        }
      }
    }
    for (const scale of [1, .88]) {
      line(scale === 1 ? 'wood' : 'gold', scale === 1 ? dark : gold, sample(48, ratio => point(ratio * turn, scale)), radius * (scale === 1 ? .065 : .019))
    }
    for (let petal = 0; petal < 12; petal++) {
      line('gold', bronze, sample(8, ratio => point((petal + ratio) * turn / 12, .88 - .22 * Math.sin(pi * ratio))),
        radius * .016)
    }
  }

  function spandrels(span, height, depth, size) {
    for (const side of sides) {
      const point = (across, along) => vec(side * (span - across * size), height - along * size * .57, depth)
      const edge = ratio => (1 - ratio) ** 2 + .056 * Math.sin(turn * 2 * ratio)
      surface('silk', 32, 1, (across, along) => [point(across, edge(across) * along), jade])
      line('gold', gold, sample(24, ratio => point(ratio, edge(ratio))), .024)
      for (const offset of [.21, .51]) {
        const radius = .11 * size * (1 - offset)
        const center = point(offset, edge(offset) * .44)
        line('gold', bronze, sample(18, ratio => {
          const angle = turn * ratio * 1.32
          const distance = radius * (1 - ratio * .92)
          return center.clone().add(vec(side * distance * Math.sin(angle), distance * Math.cos(angle), .024))
        }), .018)
      }
    }
  }

  function cloudBeam(span, height, depth) {
    box('wood', indigo, 0, height, depth, span * 2, .46, .093)
    for (const side of sides) {
      box('gold', gold, 0, height + side * .216, depth + .055, span * 2, .036, .025)
      for (let motif = 0; motif < 3; motif++) {
        const left = side * span * (.21 + motif * .28)
        const width = span * .114
        const point = (across, rise) => vec(left + side * width * across, height + rise, depth + .065)
        line('gold', gold, [[-1,-.09],[-.58,-.09],[-.34,.09],[.15,.09],[.15,-.055],[-.11,-.055]]
          .map(([across, rise]) => point(across, rise)), .022)
        piece('cap', 'silk', motif % 2 ? vermilion : malachite, point(.61, 0), vec(width * .34, .153, .042))
        piece('bud', 'gold', gold, point(.61, 0), vec(.059, .061, .057))
      }
    }
    piece('box', 'gold', gold, vec(0, height, depth + .075), vec(.493, .493, .081), rotation(0, 0, pi / 4))
    piece('box', 'silk', vermilion, vec(0, height, depth + .123), vec(.396, .396, .032), rotation(0, 0, pi / 4))
    piece('bead', 'gold', gold, vec(0, height, depth + .151), vec(.145, .145, .036))
  }

  function mountainGate() {
    place(0, gateDepth, 0, () => {
      portico(13.4, 2.56, 6.96, 1.97, 1, 0, .285)
      spandrels(6.57, 6.51, 1.51, 2.49)
      spandrels(6.57, 6.51, -1.51, 2.49)
      cloudBeam(6.34, 6.64, 1.57)
      place(0, 0, pi, () => cloudBeam(6.34, 6.64, 1.57))
      for (const side of sides) {
        const left = 6.7 * side
        for (const depth of [-1.28, 1.28]) {
          block(left, depth, .49)
          wash(left, depth, 2.8, 2.6)
          lantern(side * (depth > 0 ? 5.57 : 5.44), depth > 0 ? 5.07 : 4.66, depth + .24, depth > 0 ? 1.38 : .96, depth > 0 ? .81 : 1.38)
          post('wood', vermilion, left, 3.52, depth, .292, 5.46)
          box('wood', indigo, left, 3.57, depth + .282, .34, 5.36, .06)
          for (const level of [.72, 5.76]) {
            post('wood', malachite, left, level, depth, .311, .29)
            for (const edge of sides) post('gold', gold, left, level + edge * .142, depth, .319, .046)
          }
          for (let seal = -2; seal <= 2; seal++) {
            const level = 3.51 + .61 * seal
            piece('cap', 'gold', gold, vec(left, level, depth + .321), vec(.141, .257, .027))
            piece('cap', 'silk', seal % 2 ? malachite : vermilion, vec(left, level, depth + .337), vec(.104, .199, .024))
          }
          for (const height of [1.02, 1.16, 5.98, 6.12]) {
            box('gold', gold, left, height, depth + .324, .29, .045, .018)
          }
        }
        box('wood', oak, left, 5.49, 0, .22, .18, 3.46)
        box('wood', jade, left, 5.98, 0, .23, .14, 3.1)
        bar('wood', oak, vec(left, 5.23, 1.27), vec(side * 5.43, 6.64, 1.27), .2, 'box')
        place(side * 12.41, 0, 0, () => {
          portico(10.5, 2.56, 5.36, 1.28, 3, .14, .2)
          box('stone', slate, 0, .086, 0, 11.1, .172, 3.34)
          box('wood', oak, 0, .19, 0, 10.85, .08, 3.15)
          footprint(10.96, 3.12)
          wash(0, 0, 16, 6.8)
          for (const bay of [-1, 0, 1]) {
            const center = bay * 3.5
            box('wood', oak, center, .61, -.83, 3.42, .83, .17)
            if (bay === 0 && side === 1) {
              moon(center, 2.71, -.8, 1.53, false)
              for (const offset of sides) box('wood', jade, offset * 1.6, 2.58, -.81, .25, 4.8, .18)
            } else screen(center, -.83, 3.39, .99, 4.02)
            if (side === -1 && bay === 1) {
              box('wood', cedar, center, .65, .96, 3.42, .93, .74)
              box('wood', dark, center, 1.15, .96, 3.6, .11, .91)
              for (let index = 0; index < 9; index++) {
                const left = center + (index - 4) * .33
                box('wood', oak, left, .69, 1.341, .061, .74, .028)
                box('gold', gold, left, .88, 1.36, .105, .107, .025, pi / 4)
                box('silk', index === 4 ? vermilion : index % 2 ? malachite : indigo, left, 4.23, 1.36, .32, 1.36, .034)
                box('gold', gold, left, 3.62, 1.39, .31, .035, .02)
              }
              for (let index = 0; index < 6; index++) {
                box('silk', index % 2 ? rice : 0xd7ae70, center - .83, 1.216 + index * .035, 1, .47, .034, .29, random(-.12, .12))
              }
              lantern(center + 1.18, 2.46, 1.51, .86, 2.14, true)
              spot('ticket', '票亭', center, 2.96, 2.25)
              wash(center, 1.48, 4, 3.5, 0xff933f, .056, 'glow')
            } else {
              box('wood', cedar, center, .63, .8, 3.24, .11, .48)
              for (const offset of sides) box('wood', dark, center + offset, .43, .8, .15, .41, .38)
              lantern(center, 3.42, 1.36, 1, 1.04)
            }
          }
        })
      }
    })
  }

  function tent(radius, sky, hem, main = false) {
    const bays = main ? 24 : 16
    const opening = main ? 2 : 1
    const interval = turn / bays
    const angle = opening * interval
    const eave = main ? 6.65 : 5.46
    const rise = main ? 5.21 : 2.19
    const rim = radius * 1.055
    const foot = main ? .089 : .19
    if (main) {
      spot('main', '主帐', 0, radius + 1.86, 2.65)
    } else block(0, 0, radius + .1)
    wash(0, 0, radius * 3.5, radius * 3.5)
    post('wood', dark, 0, foot / 2, 0, radius + .32, foot, 'round')
    post('silk', main ? 0xa35432 : 0xb77947, 0, foot + .008, 0, radius * .93, .016, 'round')
    for (const scale of [.62, .67, .88]) ring('gold', bronze, radius * scale, foot + .026, .014)
    box('silk', red, 0, foot + .022, 0, radius * .56, .011, radius * 2.07)
    for (const side of sides) box('gold', gold, side * radius * .256, foot + .032, 0, .034, .012, radius * 2.07)
    const dome = (azimuth, ratio, offset = 0) => {
      const pitch = ratio * pi * .5
      const fold = .032 * Math.sin(azimuth * bays / 2) ** 2
      const distance = rim * Math.cos(pitch) * (1 - fold * (1 - ratio)) + offset
      return polar(distance, azimuth, eave + rise * Math.sin(pitch) - fold * 2 * (1 - ratio))
    }
    surface('cloth', bays * 8, 20, (across, along) => {
      const hue = blend(sky, 0xffefcb, .03 + .34 * along ** 2)
      const shade = .96 + .095 * Math.sin(turn * across * bays) + .045 * Math.cos(pi * across * bays)
      return [dome(turn * across, along), hue.multiplyScalar(shade)]
    }, bays * 4, 16)
    const wall = (azimuth, ratio, extra = 0) => {
      const fold = Math.sin(azimuth * bays * 3 + ratio * 1.7) * .036
      return polar(radius * (1 - Math.sin(ratio * pi) * .035) + fold + extra, azimuth, mix(foot, eave, ratio))
    }
    const scallop = (azimuth, ratio) => {
      const drop = .48 + .27 * Math.sin(azimuth * bays / 2) ** 2
      return polar(rim + .045 * ratio, azimuth, eave + .08 - ratio * drop)
    }
    surface('silk', bays * 10, 4, (across, along) =>
      [scallop(turn * across, along), blend(hem, sky, along * .35)], bays * 4, 2)
    for (const level of [.16, .85, 1]) {
      line('gold', level === .85 ? bronze : gold, sample(bays * 8, ratio => scallop(ratio * turn, level)), .022)
    }
    ring('wood', dark, radius - .1, eave - .29, .16, bays * 2)
    ring('gold', bronze, rim, eave + .12, .058, bays * 4)
    for (let bay = 0; bay < bays; bay++) {
      const start = bay * interval
      const center = start + interval / 2
      const fromDoor = Math.min(bay, bays - bay - 1, main ? Math.abs(bay + .5 - bays / 2) - .5 : bays)
      const outside = fromDoor >= opening
      const columnPoint = polar(radius - .12, start, 0)
      line('gold', bay % 2 ? bronze : gold, sample(16, ratio => dome(start, ratio * .955, .019)), main ? .035 : .024)
      line('gold', gold, sample(14, ratio => {
        const arch = .06 + .19 * Math.sin(pi * ratio) ** 1.7
        return dome(start + interval * ratio, arch, .027)
      }), .018)
      if (main) {
        const jewel = scallop(center, .51)
        piece('cap', 'silk', bay % 2 ? vermilion : malachite, jewel, vec(.35, .23, .067), rotation(0, center))
        piece('cap', 'gold', gold, jewel, vec(.22, .144, .092), rotation(0, center))
        for (const side of sides) {
          line('gold', gold, sample(8, ratio =>
            dome(center + side * .039 * Math.sin(ratio * pi), .09 + ratio * .105, .039)), .015)
        }
      }
      piece('bud', 'gold', gold, scallop(center, .6), vec(.074, .107, .074))
      if (!outside) continue
      surface('cloth', 12, 10, (across, along) => {
        const azimuth = start + interval * across
        const edge = .91 + .095 * Math.sin(azimuth * bays * 3 + along * 1.7)
        return [wall(azimuth, along), blend(hem, sky, .22 + .77 * along).multiplyScalar(edge)]
      }, 5, 14)
      surface('silk', 12, 2, (across, along) =>
        [wall(start + interval * across, .027 + .11 * along, .04), hem], 4, 2)
      for (const height of [.04, .125, .154, .86]) {
        line('gold', gold, sample(8, ratio => wall(start + interval * ratio, height, .067)), .018)
      }
      for (const side of sides) {
        line('gold', bronze, sample(10, ratio => wall(center + side * interval * .39 * Math.sin(pi * ratio),
          .19 + .6 * ratio, .051)), .014)
      }
      post('wood', oak, columnPoint.x, eave / 2, columnPoint.z, .094, eave)
      line('gold', bronze, sample(7, ratio => wall(start, ratio, .057)), .026)
      if (main) block(radius * Math.sin(center), radius * Math.cos(center), 1.04)
      if (bay % 2 === 0) {
        const lamp = polar(radius - .65, center, 0)
        lantern(lamp.x, 2.96, lamp.z, .9, eave - 3.38, true)
        const peg = polar(rim, center, eave - .64)
        bar('gold', bronze, peg, peg.clone().add(vec(0, -.41, 0)), .017)
        piece('bud', 'gold', gold, peg.clone().add(vec(0, -.43, 0)), vec(.078, .14, .078))
      }
    }
    flush('cloth', main ? '天青织帐 · 透光绡' : '本命帐 · 透光绡')
    const doorWidth = radius * Math.sin(angle)
    const doorDepth = radius * Math.cos(angle)
    function portal() {
      const span = main ? 3.55 : 1.37
      const front = radius + .07
      const lintel = eave - .36
      spandrels(span, lintel - .16, front + .2, main ? 1.36 : .81)
      box('wood', oak, 0, lintel, front, 2 * span + .99, .35, .41)
      box('gold', bronze, 0, lintel - .146, front + .21, 2 * span + .93, .04, .04)
      box('wood', jade, 0, lintel + .2, front, 2 * span + 1.25, .145, .52)
      for (let stud = -5; stud <= 5; stud++) {
        piece('cap', 'gold', gold, vec(stud * span * .164, lintel + .028, front + .214), vec(.061, .075, .029))
      }
      if (main) {
        cloudBeam(span, lintel, front + .26)
        const awning = (across, along) => {
          const offset = 2 * across - 1
          const peak = .48 * (1 - along) + .28 * offset ** 4
          return vec(offset * (span + .55), lintel + .28 + peak, front - .37 + along * 1.21)
        }
        surface('silk', 32, 6, (across, along) => [awning(across, along), blend(indigo, malachite, along)], 19, 4)
        line('gold', gold, sample(24, ratio => awning(ratio, 1)), .046)
        for (let rib = 0; rib <= 8; rib++) {
          bar('wood', cedar, awning(rib / 8, 0), awning(rib / 8, 1), .054)
        }
      }
      for (const side of sides) {
        const left = side * span
        column(left, front, lintel + .21, main ? .21 : .146, foot)
        if (main) {
          post('wood', vermilion, left, 3.06, front, .218, 5.14)
          for (const level of [.81, 5.39]) {
            post('wood', malachite, left, level, front, .236, .32)
            for (const edge of sides) post('gold', gold, left, level + edge * .15, front, .243, .046)
          }
        }
        block(left, front, main ? .42 : .29)
        if (main) block(side * doorWidth, doorDepth, .32)
        bar('wood', dark, vec(left, lintel, front), vec(side * doorWidth, lintel, doorDepth - .18), .19, 'box')
        post('wood', oak, side * doorWidth, eave / 2, doorDepth, .14, eave)
        const curtain = (across, along) => {
          const waist = Math.sin(pi * along ** .64)
          const fold = Math.cos(across * pi * 8)
          return vec(side * (doorWidth + .51 - across * (main ? 1.31 : .67) * (1 - .68 * waist)),
            foot + .05 + along * (eave - .26), doorDepth + .16 + .18 * across + fold * (.114 - .055 * waist))
        }
        surface('silk', 24, 14, (across, along) => [curtain(across, along),
          tint(main && across > .77 ? vermilion : rice, .84 + .15 * Math.cos(across * pi * 8))], 4, 12)
        if (main) line('gold', gold, sample(16, ratio => curtain(.78, ratio).add(vec(0, 0, .019))), .024)
        line('gold', bronze, sample(15, ratio => curtain(1, ratio)), .034)
        line('silk', red, sample(16, ratio => curtain(ratio, .37).add(vec(0, 0, .067))), .082)
        lantern(left + side * (main ? .58 : .34), lintel - 1.24, front + .15, main ? 1.08 : .76, main ? .6 : .77)
        wash(left, front, 2.6, 3.6)
      }
      wash(0, front - .5, 2.1 * span, 5, 0xff8432, foot + .06, 'glow')
      wash(0, front + .65, 2.35 * span, 4.4, 0xff9032, .052, 'glow')
    }
    portal()
    if (main) place(0, 0, pi, portal)
    const summit = eave + rise
    for (let tier = 0; tier < 3; tier++) {
      post('gold', tier === 1 ? gold : bronze, 0, summit + tier * .13, 0, radius * (.16 - tier * .038), .145, 'round')
    }
    piece('bead', 'gold', gold, vec(0, summit + .49, 0), vec(.228, .288, .228))
    post('gold', bronze, 0, summit + .81, 0, .085, .53, 'twig')
    const wheel = radius * .48
    ring('gold', gold, wheel, eave - .31, .065)
    for (let index = 0; index < 8; index++) {
      const anchor = polar(wheel, index * turn / 8 + pi / 8, eave - .31)
      bar('gold', bronze, anchor, vec(0, summit - .32, 0), .024)
      lantern(anchor.x, eave - 1.26, anchor.z, .83, .59, true)
    }
    lantern(0, eave + .69, 0, main ? 1.58 : 1.06, rise - (main ? 1.48 : 1.22), true)
    wash(0, 0, radius * 2.2, radius * 2.2, 0xffad4b, foot + .065, 'glow')
  }

  function silkCourt() {
    place(0, mainTent, 0, () => tent(mainRadius, 0x77cbbc, indigo, true))
    place(20.5, -18, 0, () => {
      tent(3.22, 0x92b5b0, 0x265558)
      spot('self', '本命帐群', 0, 5.18)
    })
    place(37, -11, -.29, () => tent(3.4, 0xdfb78a, 0x88442e))
    spot('first', '甲子小帐', 35.53, -6.07, 2.1)
    spots.at(-1).yaw = -.29
    place(32, -33, -.1, () => tent(3.18, 0x94a7c3, 0x3d516a))
    spot('annex', '丁未别帐', 31.49, -27.89, 2.23)
    spots.at(-1).yaw = -.1
  }

  function deck(width, length, level, planks = 18) {
    box('wood', dark, 0, level / 2 - .16, 0, width, level + .21, length)
    for (let plank = 0; plank < planks; plank++) {
      box('wood', tint(0xa8754c, random(.83, 1.15)), 0, level - .032,
        length * ((plank + .5) / planks - .5), width, .064, length / planks - .016)
    }
    box('gold', bronze, 0, level - .14, length / 2, width, .042, .056)
    wash(0, 0, width * 1.84, length * 1.96)
  }

  function bellRack(left, depth, width, base, height, count) {
    for (const side of sides) {
      box('wood', oak, left + side * width / 2, base + height / 2, depth, .127, height, .128)
      box('wood', dark, left + side * width / 2, base + .089, depth, .19, .178, .82)
      post('gold', gold, left + side * width / 2, base + height + .18, depth, .108, .31, 'twig')
    }
    box('wood', red, left, base + height, depth, width + .48, .165, .17)
    for (let index = 0; index < count; index++) {
      const position = (index + .5) / count
      const center = left + (position - .5) * width * .95
      const size = width * (.37 - .13 * position) / count
      const level = base + height * (.71 + .12 * position)
      post('gold', bronze, center, (level + base + height) / 2, depth, .021, base + height - level)
      post('gold', bronze, center, level, depth, size, size * 2.4, 'twig')
      post('gold', gold, center, level - size * 1.16, depth, size * 1.08, size * .23)
      post('silk', red, center, level - size * 2.33, depth, .027, 2.07 * size)
    }
  }

  function stage() {
    place(theatre.x, theatre.z, 0, () => {
      deck(21.6,9.2,.96,31)
      portico(20,7.73,10.3,2.68,1,.96,.39)
      cloudBeam(9.83,9.84,4.11)
      spandrels(9.92,9.73,4.05,2.53)
      footprint(21.6,9.2)
      footprint(8.3,2.04,0,5.62)
      for(let step=0;step<6;step++){
        const rise=.137*(6-step), depth=4.77+.34*step
        box('stone',ash,0,rise/2,depth,7.18+step*.22,rise,.35)
        box('gold',bronze,0,rise-.028,depth+.18,7.17+step*.22,.044,.022)
      }
      box('wood',ink,0,4.99,-3.62,20,8.77,.23)
      for(const side of sides){
        box('wood',red,5.43*side,1.32,-.15,7.22,.72,2.88)
        box('gold',gold,5.43*side,1.62,1.31,7.22,.061,.033)
        for(const depth of [8.3,14.9,20.9]){
          const left=side*12.62
          column(left,depth,4.42,.14,0)
          box('wood',jade,left,4.45,depth,1.57,.14,.21)
          lantern(left,3.16,depth+.21,1.15,.84,true)
          block(left,depth,.34)
        }
        for(const left of [3.45,8.73]){
          const depth=22.3
          post('stone',slate,side*left,.26,depth,.51,.52)
          post('wood',red,side*left,2.45,depth,.126,4.5)
          post('gold',gold,side*left,4.75,depth,.17,.25)
          piece('bud','gold',gold,vec(side*left,5.06,depth),vec(.19,.32,.19))
          block(side*left,depth,.49)
        }
        for(const level of [3.9,4.39])box('wood',jade,side*6.09,level,22.3,5.94,.15,.23)
        for(let index=0;index<5;index++)lantern(side*(4.08+index),3.33-.39*Math.sin(index*pi/4),22.32,.75,.62,true)
      }
      for(const seat of benches)block(seat.left,seat.depth,.47)
      spot('stage','四时乐台',0,theatre.entry,7.73)
    })
  }

  function quietGarden(){
    for(const hut of retreats)place(hut.x,hut.z,0,()=>{
      const study=hut.id==='reading'||hut.id==='school',tea=hut.id==='tea'
      spot(hut.id,hut.name,0,5.1,2.44)
      if(hut.id==='care'){
        tent(3.53,0xa3cfc4,0x285756)
        return
      }
      deck(8.64,6.6,.23)
      portico(7.99,5.82,5.18,1.41,1,.23,.188)
      footprint(8.64,6.6)
      spandrels(3.93,4.84,3.08,1.45)
      if(hut.id==='school'&&typeof document!=='undefined'){
        const map=paint(640,160,brush=>{
          brush.fillStyle='#123e41'
          brush.fillRect(0,0,640,160)
          brush.lineWidth=5
          brush.strokeStyle=brush.fillStyle='#ffd793'
          brush.strokeRect(9,9,622,142)
          brush.textAlign='center'
          brush.font='bold 106px "Kaiti SC",serif'
          brush.fillText('弦 歌 学 堂',320,116)
        })
        const sign=new T.Mesh(new T.PlaneGeometry(3.32,.83),new T.MeshBasicMaterial({map}))
        sign.position.set(hut.x,4.19,hut.z+3.34)
        scene.add(sign)
      }
      const tone=study?indigo:tea?malachite:0xad4628
      for(const side of sides){
        lantern(3.24*side,3.42,3.1,.98,.86,true)
        screen(side*3.11,-2.79,1.71,.23,4.7)
        place(3.91*side,-1.39,pi/2,()=>screen(0,0,2.7,.23,4.56))
        if(study){
          box('wood',dark,side*2.82,1.83,-2.22,2.08,3.2,.38)
          for(let row=0;row<5;row++){
            box('wood',cedar,side*2.82,.39+.61*row,-1.97,2.16,.075,.7)
            for(let book=0;book<12;book++){
              const left=side*(1.96+book*.153)
              box('silk',pick([jade,indigo,red,bronze,ash]),left,.64+.61*row,-1.86,.144,.44,.36)
              box('silk',rice,left,.73+.61*row,-1.67,.09,.115,.023)
            }
          }
        }else{
          box('wood',cedar,side*2.91,.66,-1.68,1.53,.86,.78)
          for(const offset of [-.46,0,.46]){
            const left=side*2.91+offset
            post('stone',tone,left,1.31,-1.66,.179,.42)
            post('gold',gold,left,1.54,-1.66,.15,.05)
          }
        }
      }
      moon(0,2.56,-2.81,1.61,false)
      post('silk',tone,-.67,.32,.53,.59,.17,'round')
      post('gold',gold,-.67,.41,.53,.52,.034,'round')
      box('wood',oak,0,.68,1.37,3.37,.14,1.01)
      box('silk',tone,0,.757,1.37,2.14,.014,.92)
      for(const side of sides)box('wood',dark,side*1.42,.43,1.37,.17,.47,.87)
      if(study){
        for(const side of sides){
          box('silk',rice,-.51+side*.26,.81,1.23,.51,.064,.68)
          for(let line=0;line<6;line++)box('wood',ink,-.51+side*.26,.846,1.01+line*.084,.37,.007,.012)
        }
        for(let index=0;index<4;index++)box('silk',index%2?indigo:ash,.78,.805+index*.084,1.34,.56,.08,.74,index*.046)
      }else{
        for(const left of [-.52,.47]){
          post('stone',rice,left,.785,1.19,.216,.04,'round')
          post('stone',tea?0x82bcb2:rice,left,.89,1.19,.145,.19,'round')
          post('silk',tea?0xb99344:0x542712,left,.99,1.19,.132,.012,'round')
        }
        piece('bead','stone',tone,vec(.97,1.02,1.38),vec(.28,.27,.28))
        post('gold',gold,.97,1.29,1.38,.13,.07)
        bar('stone',tone,vec(.81,.99,1.38),vec(.52,1.24,1.38),.079,'twig')
      }
    })
  }

  function market() {
    place(marketGate, 1.51, pi / 2, () => {
      deck(12.6, 4.7, .24)
      portico(11.7, 3.63, 5.52, 1.58, 3, .24, .204)
      footprint(12.6, 4.7)
      for (const bay of [-1, 0, 1]) {
        const center = bay * 3.9
        const fabric = [vermilion, malachite, indigo][bay + 1]
        screen(center, -1.63, 3.82, .3, 4.83)
        box('wood', dark, center, .74, 1.5, 3.38, .99, .95)
        box('wood', cedar, center, 1.28, 1.5, 3.51, .12, 1.12)
        box('silk', fabric, center, .8, 1.992, 2.98, .82, .041)
        box('gold', gold, center, .5, 2.023, 2.98, .04, .026)
        for (let panel = -2; panel <= 2; panel++) {
          const left = center + panel * .71
          surface('silk', 8, 5, (across, along) => [
            vec(left + (across - .5) * .697, 5.15 - along * (.46 + .12 * Math.sin(across * pi)),
              1.99 + .046 * Math.sin(across * turn) + .24 * along), fabric], 3, 3)
          box('wood', oak, left, 1.407, 1.58, .62, .121, .56)
          piece('cap', 'gold', gold, vec(left, .875, 2.027), vec(.257, .218, .027))
          piece('cap', 'silk', bay === 0 ? indigo : malachite, vec(left, .875, 2.043), vec(.187, .161, .026))
          if (bay < 0) {
            const height = random(.34, .74)
            const glaze = pick([0x78aaa4, 0xdec89a, 0x476a79])
            piece('bead', 'gold', glaze, vec(left, 1.47 + height * .39, 1.59), vec(.198, height * .44, .198))
            post('stone', glaze, left, 1.46 + height * .84, 1.59, .091, .33 * height)
            post('gold', bronze, left, 1.46 + height, 1.59, .11, .051)
          } else {
            for (let item = 0; item < 3; item++) {
              const color = pick([rice, red, ink, jade, 0xc78040])
              const height = 1.54 + item * .143
              box('silk', color, left, height, 1.57, .48, .139, .4)
              box('gold', bronze, left, height + .002, 1.57, .059, .146, .412)
            }
          }
        }
        for (const side of sides) lantern(center + side * 1.47, 3.73, 2.19, .9, .91, bay !== 0)
        bellRack(center, -.82, 2.8, .24, 3.77, 7)
      }
      spot('market', '烟火市集', 0, 4.05)
    })
  }

  function pavilion() {
    place(pavilionSite.x, pavilionSite.z, 0, () => {
      deck(8.16, 6.85, .19, 23)
      portico(7.26, 5.42, 5.82, 1.84, 1, .19, .226)
      footprint(8.16, 6.85)
      for (const side of sides) {
        const left = side * 3.64
        for (const depth of [-2.7, 2.7]) lantern(side * 3.06, 3.89, depth, 1.1, .98)
        for (const level of [.44, 1.12]) box('wood', cedar, left, level, 0, .149, .132, 5.4)
        for (let rail = -6; rail <= 6; rail++) {
          box('wood', oak, left, .8, rail * .39, .086, .72, .086)
        }
        box('wood', cedar, side * 2.71, .67, -.39, .72, .131, 3.36)
        for (const depth of [-1.56, .78]) box('wood', oak, side * 2.71, .39, depth, .52, .48, .17)
      }
      bellRack(0, -1.21, 4.06, .19, 3.36, 9)
      for(const side of sides) {
        place(1.28*side, 1.97, 0, () => {
          wash(0,0,2.35,1.94,0x382116,.2)
          post('silk', ink, 0,.25,0,.72,.11,'round')
          post('gold', gold, 0,.312,0,.732,.038,'round')
          post('silk', jade, 0,.37,0,.711,.084,'round')
          piece('bead','silk',rice,vec(0,.41,0),vec(.68,.091,.68))
          ring('gold',gold,.52,.469,.014)
          ring('gold',bronze,.49,.474,.009)
        })
      }
      for (let pipe = -3; pipe <= 3; pipe++) {
        const length = .67 - Math.abs(pipe) * .106
        post('gold', bronze, pipe * .29, 5.4 - length / 2, 2.7, .063, length)
        post('gold', gold, pipe * .29, 5.4 - length, 2.7, .086, .053)
      }
      spot('water', '听音水榭', 0, 4.94, 2.22)
    })
  }

  const channel = left => wide ? 14.55 - 3.05 * Math.tanh((left + 1) / 10) + .66 * Math.sin(left * .18) : 11 - 3.1 * Math.tanh((left + 2) / 8) + 1.06 * Math.sin(left * .27 + .25)
  const breadth = left => wide ? 2.33 + 5.3 * Math.exp(-(((left - 23) / 12.6) ** 2)) : 1.42 + 3.88 * Math.exp(-(((left - 12) / 7.65) ** 2))
  const bank = (left, side) => channel(left) + side * breadth(left)

  function earth() {
    for (const side of sides) {
      surface('land', 214, 57, (across, along) => {
        const left = mix(-62, 62, across)
        const edge = bank(left, side)
        const depth = mix(edge, side > 0 ? 65 : -70, side > 0 ? 1 - along : along)
        const value = .47 + .18 * Math.sin(left * .78 + Math.sin(depth)) + .15 * Math.cos(.54 * depth)
          + .09 * Math.sin(2.31 * depth - left * .85) + random(-.1, .1)
        const grass = blend(0x596d49, 0xa8ad73, value)
        const distance = Math.abs(depth - edge)
        const outside = Math.max(0, Math.abs(left) - grounds.east-1, grounds.north-depth-1, depth - grounds.south-1)
        return [vec(left, outside * (.24 + .18 * Math.sin(depth + left)), depth),
          grass.multiplyScalar(.56 + .44 * clamp(distance / 1.6))]
      }, 71, 38)
      surface('leaf', 214, 1, (across, along) => {
        const left = mix(-62, 62, across)
        return [vec(left, -.56 * along, bank(left, side) - side * along * .18), along ? 0x314c40 : 0x696447]
      })
    }
    for (let left = grounds.west; left <= grounds.east; left += .65) {
      const crossing = crossings.find(item => Math.abs(left - item.left) < item.width / 2 + .28)
      if (crossing) continue
      const width = breadth(left) * 2
      const rows = Math.ceil(width / 1.46)
      for (let row = 0; row < rows; row++) {
        block(left, bank(left, -1) + width * (row + .5) / rows, width / rows * .52)
      }
    }
  }

  function pool() {
    mat.water = new T.MeshStandardMaterial({
      roughness: .32, metalness: .13, side: T.DoubleSide, emissive: 0x0c2524
    })
    surface('water', 218, 36, (across, along) => {
      const left = mix(-59, 59, across)
      const depth = channel(left) + (1 - 2 * along) * (breadth(left) + .25)
      const shadow = clamp((Math.abs(left - pavilionSite.x) - 2.55) * .38 + Math.max(0, depth - 11) * .23)
      const color = blend(0x2f625e, 0x75b9ae, Math.sin(pi * along) * random(.52, .95))
      return [vec(left, -.23, depth), color.multiplyScalar(.48 + shadow * .52)]
    })
    const water = flush('water', '涧水')
    water.castShadow = false
    const { position: positions, normal: normals } = water.geometry.attributes
    positions.setUsage(T.DynamicDrawUsage)
    normals.setUsage(T.DynamicDrawUsage)
    const phases = new Float32Array(4 * positions.count)
    for (let index = 0; index < positions.count; index++) {
      const left = positions.getX(index)
      const depth = positions.getZ(index)
      const first = left * 2.43 + depth * 3.52
      const second = depth * 6.8 - left * 1.44
      phases.set([.026 * Math.sin(first), .026 * Math.cos(first), .015 * Math.sin(second), .015 * Math.cos(second)], index * 4)
    }
    for (let patch = 0; patch < 46; patch++) {
      const left = random(-46, 47)
      if (crossings.some(item => Math.abs(left - item.left) < item.width / 2 + .7)) continue
      const depth = bank(left, pick(sides))
      const center = mix(depth, channel(left), .31)
      for (let pad = 0; pad < 7; pad++) {
        const offset = random(-.63, .63)
        const position = center + random(-.32, .32)
        const size = random(.085, .238)
        post('leaf', pick([0x587b45, 0x82a457, 0x436a4d]), left + offset, -.187 + .003 * pad, position, size, .012)
        if (pad || patch % 2) continue
        for (let petal = 0; petal < 7; petal++) {
          const angle = petal * turn / 7
          const point = polar(.076, angle, -.102).add(vec(left + offset, 0, position))
          piece('bud', 'silk', 0xffdcca, point, vec(.046, .089, .058), rotation(.71, angle))
        }
      }
    }
    for (let glint = 0; glint < 340; glint++) {
      const left = random(-46, 47)
      const depth = channel(left) + random(-.88, .88) * breadth(left)
      const length = random(.054, .52)
      surface('light', 2, 1, (across, along) => [
        vec(left + length * across, -.205, depth + .019 * along + .026 * across), pick([0x99cebf, 0x80b6a6, 0xb1d6bc])])
    }
    return time => {
      const waveSin = Math.sin(time * 1.39)
      const waveCos = Math.cos(time * 1.39)
      const rippleSin = Math.sin(-time * 2.13)
      const rippleCos = Math.cos(-time * 2.13)
      for (let index = 0; index < positions.count; index++) {
        const offset = index * 4
        const wave = phases[offset] * waveCos + phases[offset + 1] * waveSin
        const ripple = phases[offset + 2] * rippleCos + phases[offset + 3] * rippleSin
        const waveSlope = phases[offset + 1] * waveCos - phases[offset] * waveSin
        const rippleSlope = phases[offset + 3] * rippleCos - phases[offset + 2] * rippleSin
        positions.array[index * 3 + 1] = -.226 + wave + ripple
        normals.setXYZ(index, -2.43 * waveSlope + 1.44 * rippleSlope, 1, -3.52 * waveSlope - 6.8 * rippleSlope)
      }
      positions.needsUpdate = true
      normals.needsUpdate = true
    }
  }

  function lamp(left, depth, base = 0, scale = 1) {
    const tier = (shade, height, radius, rise) => post('stone', shade, left, base + height * scale, depth, radius * scale, rise * scale)
    tier(slate, .083, .39, .17)
    tier(ash, .209, .291, .091)
    tier(slate, .6, .142, .71)
    tier(ink, .324, .204, .112)
    tier(ash, .843, .199, .079)
    tier(ash, .98, .32, .15)
    box('light', 0xffd889, left, base + 1.34 * scale, depth, .39 * scale, .57 * scale, .39 * scale)
    for (const side of sides) {
      for (const level of [1.16, 1.49]) {
        box('wood', ink, left, base + level * scale, depth + side * .21 * scale, .412 * scale, .028 * scale, .03 * scale)
        box('wood', ink, left + side * .21 * scale, base + level * scale, depth, .03 * scale, .028 * scale, .412 * scale)
      }
      for (const sign of sides) {
        box('wood', ink, left + side * .217 * scale, base + 1.34 * scale, depth + sign * .217 * scale,
          .061 * scale, .59 * scale, .061 * scale)
      }
    }
    box('stone', slate, left, base + 1.65 * scale, depth, .789 * scale, .106 * scale, .789 * scale)
    for (let face = 0; face < 4; face++) {
      surface('leaf', 6, 3, (across, along) => {
        const offset = 2 * across - 1
        const point = vec(offset, 0, 1).multiplyScalar((.435 - .354 * along) * scale)
        point.applyAxisAngle(up, face * pi / 2)
        point.add(vec(left, base + (1.686 + .24 * along ** 2 + .09 * offset ** 4 * (1 - along)) * scale, depth))
        return [point, blend(ink, slate, along)]
      })
    }
    tier(slate, 1.9, .14, .083)
    piece('bud', 'gold', bronze, vec(left, base + 2 * scale, depth), vec(.123, .192, .123).multiplyScalar(scale))
    wash(left, depth, 2.9 * scale, 2.9 * scale)
    wash(left, depth, 3.19 * scale, 3.19 * scale, 0xff8b29, base + .058, 'glow')
    block(left, depth, .39 * scale)
  }

  function bridge({ left, width, north, south }) {
    const span = south - north
    const center = (north + south) / 2
    const arch = ratio => Math.sin(ratio * pi)
    const steps = 16
    for (let step = 0; step < steps; step++) {
      const ratio = (step + .5) / steps
      const level = .037 + .066 * arch(ratio)
      box('stone', tint(ash, random(.86, 1.11)), left, level - .112, north + span * ratio, width, .224, span / steps - .009)
    }
    for (const side of sides) {
      const edge = left + side * (width / 2 - .16)
      const at = (ratio, height) => vec(edge, height + arch(ratio) * .28, mix(north, south, ratio))
      surface('land', 24, 1, (across, along) =>
        [vec(edge, mix(-.71 + .54 * arch(across), .116, along), north + span * across), slate], 4)
      for (const level of [.29, .87]) {
        line('stone', level > .5 ? ash : slate, sample(steps, ratio => at(ratio, level)), .076)
      }
      for (let rail = 0; rail <= steps; rail++) {
        const ratio = rail / steps
        const point = at(ratio, .97)
        if (rail % 4) {
          bar('stone', slate, at(ratio, .25), at(ratio, .87), .068, 'box')
        } else {
          box('stone', ash, edge, point.y / 2, point.z, .248, point.y, .248)
          piece('bud', 'stone', slate, point, vec(.213, .231, .213))
          if (left === 0) {
            box('wood', malachite, edge, point.y - .21, point.z, .268, .164, .268)
            box('gold', gold, edge, point.y - .285, point.z, .281, .034, .281)
            piece('bud', 'gold', gold, point.clone().add(vec(0, .207, 0)), vec(.088, .105, .088))
          }
        }
        if (rail % 2 === 0) block(edge, point.z, .28)
      }
      if (left === 0) {
        lamp(edge, north - .48, 0, .97)
        lamp(edge, south + .48, 0, 1.06)
      }
    }
    wash(left, center, width * 1.7, span * 1.94, 0x152e29, -.174)
  }

  function road() {
    const axis = crossings[0]
    for (const [near,far] of [[grounds.north-2,mainTent-mainRadius-.19],[mainTent+mainRadius+.15,axis.north],[axis.south,grounds.south+1]]) {
      const count = Math.ceil((far - near) / 1.15)
      const stride = (far - near) / count
      box('stone', 0x817766, 0, .005, (near + far) / 2, 8.84, .01, far - near)
      for(let row=0;row<count;row++){
        const depth=near+stride*(row+.5)
        const tiles=row%2?5:6
        for(let tile=0;tile<tiles;tile++){
          const width=7.66/tiles
          box('stone',tint(0xc7bea9,random(.91,1.08)),width*(tile+.5-tiles/2),.013,depth,width-.018,.021,stride-.021)
        }
        for(const side of sides) {
          if(Math.abs(depth+.94)<7.51)continue
          box('stone',slate,side*4.218,.016,depth,.31,.032,stride-.014)
          box('stone',ash,side*3.958,.015,depth,.174,.026,stride-.014)
          box('gold',bronze,side*3.847,.023,depth,.026,.012,stride)
        }
      }
    }
    const trails=[
      [[-4,35.4],[-11,35.27],[-21,36.23],[-29,31],[-31,21.6]],
      [[-31,13.33],[-33.3,8.7],[marketGate+4.05,1.51],[-32,-9],[theatre.x,theatre.z+theatre.entry]],
      [[-4,6.25],[-9,8.2],[-17.07,10.18],[-23.4,10.1],[-31,13.33]],
      [[-4,-.35],[-13,-1.7],[-23,1.06],[marketGate+4.05,1.51]],
      [[-13,-1.7],[-15.85,-9.3],[-21.8,-15.6],[theatre.x,-15.7]],
      [[theatre.x,-29],[-20,-29],[-13,-31.3],[-4,-30]],
      [[-20,-29],[-16,-37],[-11,-39.9],[0,-42],[10,-40.9],[18,-43],[26,-45.9],[34,-43],[40,-36.9],[39,-30],[31.49,-27.89]],
      [[26,-45.9],[23,-37],[22.5,-29]],
      [[4,22.7],[10,22.4],[17.5,20.57],[24.6,21.45],[33,19.4],[37,26.3],[31,34],[23.3,36],[4,35.3]],
      [[pond.x,20.57],[pond.x,pond.z]],
      [[4,-.27],[10,-.26],[20.5,-12.82],[28.32,-10.49],[35.53,-6.07]],
      [[28.32,-10.49],[27,-20],[31.49,-27.89]],
      [[4,-30],[12.39,-31.87],[22.5,-29],[31.49,-27.89]]
    ]
    for (const trail of trails) {
      const course = new T.CatmullRomCurve3(trail.map(([left, depth]) => vec(left, 0, depth)))
      const count = Math.ceil(course.getLength() / .94)
      for (let step = 0; step < count; step++) {
        const ratio = (step + .5) / count
        const center = course.getPointAt(ratio)
        const aim = course.getTangentAt(ratio)
        const yaw = Math.atan2(aim.x, aim.z) + random(-.047, .047)
        box('stone',pick([0xb3ad99,0xbeb8a4,0xa3a496,0xc5bcaa]),center.x,random(-.008,-.002),center.z,
          random(2.43,2.82),.042,.897,yaw)
      }
    }
    for(const [left,depth] of [[-6.31,27],[6.31,27],[-8.6,-8.2],[8.6,-8.2],[-16.3,-19],[-45,-17.9],
      [18.12,-13.74],[38,-4.1],[30.5,17.6],[-28.1,12.3],[-28.5,3.8],[6.7,-28.3],[-6.7,-28.3]])lamp(left,depth)
    post('stone',0x8a8976,0,.009,-.94,9.12,.03,'round')
    post('stone',0xc9c1aa,0,.016,-.94,8.87,.027,'round')
    place(0,-.94,0,()=>{
      for(const radius of [6.9,7.13,8.57])ring('gold',0xb39663,radius,.033,.016,96)
      for(let ray=0;ray<24;ray++){
        const angle=ray*turn/24
        const reach=ray%2?7.85:7.79
        piece('cap','stone',ray%2?indigo:malachite,polar(reach,angle,.032),vec(.16,.006,ray%2?.23:.5),rotation(0,angle))
        if (!(ray % 2)) piece('cap','gold',gold,polar(reach,angle,.038),vec(.08,.004,.29),rotation(0,angle))
      }
      for(let ringIndex=1;ringIndex<7;ringIndex++)ring('stone',0xb8af99,ringIndex,.03,.011,64)
      for(let ray=0;ray<12;ray++){
        const angle=ray*turn/12
        line('stone',0xb8af99,[polar(.72,angle,.031),polar(6.86,angle,.031)],.01)
        piece('cap','stone',0xbfa578,polar(2.82,angle,.034),vec(.39,.005,ray%2?1.96:2.82),rotation(0,angle))
        piece('cap','stone',0xe0cea5,polar(2.83,angle,.036),vec(.23,.005,ray%2?1.59:2.49),rotation(0,angle))
      }
      post('gold',bronze,0,.025,0,.66,.029,'round')
    })
  }

  function skyline() {
    mat.hills = new T.MeshStandardMaterial({ roughness: 1, flatShading: true, side: T.DoubleSide })
    for (let layer = 0; layer < 3; layer++) {
      const radius = (wide ? [86,99,112] : [43,64,92])[layer]
      const base = [0x647f72, 0x839d92, 0xa0b4a9][layer]
      const summit = [0x395954, 0x527189, 0x718e99][layer]
      surface('hills', 204, 9, (across, along) => {
        const angle = across * turn
        const phase = angle + layer * 1.74
        const ridge = .53 + .17 * Math.sin(phase * 7) + .15 * Math.sin(phase * 13 + .81)
          + .08 * Math.cos(phase * 23) + .033 * Math.sin(phase * 63)
        const valley = 1 - .49 * Math.exp(-((angle - pi) ** 2) * 14)
        const elevation = (9 + 21 * ridge + layer * 10) * valley * (wide ? 1.21 : 1)
        const distance = radius + Math.sin(11 * phase) * 4.3 + 9 * along + 2 * Math.sin(24 * phase + along * 4)
        const point = polar(distance, angle + .073 * Math.sin(3 * phase) * along, elevation * along - 1.48)
        const light = .96 + .09 * Math.sin(33 * phase + along) + .05 * Math.sin(phase * 87)
        return [point, blend(base, summit, along ** .66).multiplyScalar(light)]
      })
    }
    const mountains = flush('hills', '层峦')
    mountains.castShadow = mountains.receiveShadow = false
    for (const side of sides) {
      place(side * (wide ? 50 : 27), 0, side * -pi / 2, () => {
        for (const depth of (wide ? [-54,-39,-24,-9,6,21,36,51] : [-17, 1, 18])) {
          place(depth, 0, 0, () => {
            box('stone', 0xd3c9ac, 0, 1.38, 0, 13.92, 3.05, .51)
            box('stone', slate, 0, .34, .25, 14, .68, .18)
            roof(14.13, 1.09, 2.93, .36, .22)
            for (let panel = -1; panel <= 1; panel++) {
              box('wood', oak, panel * 5.52, 1.54, .263, .183, 2.91, .123)
            }
          })
        }
      })
    }
    place(0, wide ? grounds.north-2.67 : -29.67, 0, () => {
      box('wood', ink, 0, 3.31, 0, 9.3, 6.65, .5)
      moon(0, 3.2, .41, 2.62, true)
      portico(9.3, 2.28, 6.4, 1.46, 1, 0, .22)
      for (const side of sides) {
        screen(3.68 * side, .42, 1.66, .44, 5.61)
        lantern(3.56 * side, 4.1, 1.18, 1.1, 1.35)
        const span = wide ? 45 : 21.65
        const center = side * (4.68 + span / 2)
        box('stone', 0xc7bda2, center, 1.72, 0, span, 3.48, .53)
        place(center, 0, 0, () => roof(span+.13, 1.33, 3.46, .46, .24))
      }
    })
  }

  function rock(left, depth, width, height, length, base = -.12) {
    const sidesCount = height > 1.1 ? 11 : 7
    const profile = sample(sidesCount - 1, () => random(.76, 1.15))
    const lean = random(-.48, .48)
    const slope = random(-.27, .27)
    const tone = pick([0x71807b, 0x586763, 0x81867a, 0x686e69, 0x505f5e])
    const moss = pick([0x667741, 0x728552, 0x8a905b])
    const layers = height > 1.1 ? 6 : 4
    surface('leaf', sidesCount, layers, (across, along) => {
      const index = Math.round(across * sidesCount) % sidesCount
      const angle = turn * across + .15 * Math.sin(pi * 2 * along)
      const size = profile[index] * (1 - .39 * along - .62 * along ** 12 + .089 * Math.sin(11 * along))
      const step = Math.min(1, along * 1.2)
      const elevation = step + slope * Math.sin(angle) * step * size
      const point = vec(left + width * (Math.sin(angle) * size + lean * step), base + elevation * height,
        depth + length * (Math.cos(angle) * size + .23 * step))
      const shade = blend(tone, moss, along > .75 ? profile[index] - .44 : 0)
      return [point, shade.multiplyScalar(.61 + .53 * along + .085 * Math.sin(angle * 5))]
    })
  }

  function crag(left, depth, size, solid = true) {
    if (solid) block(left, depth, size * .98)
    wash(left, depth, 4.4 * size, 3.8 * size)
    for (let index = 0; index < 8; index++) {
      const azimuth = index * 2.4
      const spread = index === 0 ? 0 : random(.39, .89) * size
      const width = size * (index === 0 ? .65 : random(.21, .52))
      rock(left + Math.sin(azimuth) * spread, depth + Math.cos(azimuth) * spread, width,
        width * random(1.11, 2.76), width * random(.58, 1.02))
    }
  }

  function scholarStone(left, depth, yaw, size) {
    place(left, depth, yaw, () => {
      block(0, 0, 1.05 * size)
      wash(0, 0, 4.2 * size, 3.2 * size)
      rock(0, 0, 1.19 * size, 1.42 * size, .83 * size)
      rock(-.68 * size, -.1, .46 * size, 2.42 * size, .72 * size)
      for (const [level, reach, scale] of [[1.54, .08, 1], [2.54, .31, .67]]) {
        surface('leaf', 32, 12, (across, along) => {
          const angle = across * turn
          const section = along * turn
          const ridge = Math.sin(angle * 5) + Math.sin(section * 3 + angle * 7) * .45
          const girth = .28 + .084 * ridge + .052 * Math.cos(3 * angle)
          const radius = .63 + .08 * Math.sin(3 * angle) + girth * Math.cos(section)
          const point = vec(reach + scale * (radius * Math.cos(angle) + .17 * Math.sin(angle)),
            level + scale * 1.22 * radius * Math.sin(angle), scale * (girth * Math.sin(section) + .13 * Math.cos(angle * 3)))
          const color = blend(0x465654, 0xa8ac97, .5 + .31 * Math.cos(section) + .16 * ridge)
          return [point.multiplyScalar(size), color]
        })
      }
    })
  }

  function grass(left, depth, size, reed = false) {
    const tone = pick([0x849553, 0x667f4c, 0x98a35a, 0xa49f5e])
    for (let blade = 0; blade < 9; blade++) {
      const angle = random(0, turn)
      const width = size * random(.035, .08)
      const length = size * random(.47, 1.16)
      const root = polar(random(0, .21 * size), angle, -.05).add(vec(left, 0, depth))
      surface('leaf', 1, 2, (across, along) => {
        const point = root.clone().add(polar(.57 * length * along ** 2, angle, length * along * (1 - along * .26)))
        point.add(polar((2 * across - 1) * width * (1 - .96 * along), angle + pi / 2, 0))
        return [point, blend(0x354d33, tone, along)]
      })
      if (reed && blade % 4 === 0) {
        const tip = root.clone().add(polar(length * .43, angle, length * 1.24))
        bar('leaf', tone, root, tip, .012)
        bar('silk', 0xdec994, tip, tip.clone().add(polar(.136, angle, .22)), .045, 'twig')
      }
    }
  }

  function banks() {
    for (const side of sides) {
      for (let left = -53; left < 53; left += random(.19, .64)) {
        if (crossings.some(item => Math.abs(item.left - left) < item.width / 2 + .36)) continue
        if (side < 0 && Math.abs(left - pavilionSite.x) < 4.45) continue
        if (side > 0 && Math.abs(left - pond.x) < 2.15) continue
        const depth = bank(left, side)
        const size = random(.2, .66)
        rock(left, depth, size, size * random(.89, 1.44), size * .87, -.34)
        if (random() < .56) grass(left, depth + side * .32, random(.24, .81), random() < .3)
      }
    }
    for (const [left, depth, size] of [
      [-22.4, 6.86, .81], [-9.22, 16.72, 1.15], [15.86, 6.57, 1.22], [32.65, 5.4, 1.74],
      [40.45, 10.4, 2.32], [13.36, 19.4, .92], [43, 25.39, 1.89], [-38, 30, 2.32],
      [-24, -4.65, 1.36], [-12.3, -23.52, 1.66], [11.8, -35.65, 1.73], [39.6, -22.53, 1.48]
    ]) crag(left, depth, size)
    for (const side of sides) {
      for (let row = 0; row < 10; row++) {
        crag(side * random(49, 52), -42 + row * 9.4, random(1.57, 3.55), false)
      }
      for (let col = 0; col < 5; col++) crag(side * (6.62 + col * 9.8), grounds.north-4.9, random(2.8, 5.49), false)
    }
  }

  function borders() {
    scholarStone(32.76, 5.12, -.53, 1.32)
    scholarStone(-23, -6, .81, .89)
    scholarStone(40.76, 22.36, -.87, 1.15)
    for (const side of sides) {
      for (const [left, depth] of [[6.33, 29.17], [7.46, 23.1], [10.3, 3.42], [10.55, -4.6], [14.5, -16.27], [12.8, 8.52],[6,-42],[15,-45.7],[20.65,-48.03],[31.18,-47.2],[43,-37.6],[9.82,41],[14,42],[6.7,47.42]]) {
        const center = side * left
        wash(center, depth, 3.9, 2.6)
        for (let clump = 0; clump < 14; clump++) {
          const offset = center + random(-.61, .61)
          const position = depth + random(-.76, .76)
          grass(offset, position, random(.23, .68))
          if (clump % 3 === 0) rock(offset, position, .29, random(.23, .53), .24)
          if (clump % 2) continue
          const bloom = vec(offset, random(.34, .59), position)
          bar('leaf', 0x607b44, vec(offset, 0, position), bloom, .012)
          for (let petal = 0; petal < 6; petal++) {
            const angle = turn * petal / 6
            piece('cap', 'silk', rice, bloom.clone().add(polar(.053, angle, .013)), vec(.036, .023, .069), rotation(-.36, angle))
          }
          piece('bud', 'gold', gold, bloom, vec(.044, .042, .044))
        }
      }
    }
  }

  function branch(start, end, radius, color = 0x50392b) {
    bar('wood', color, start, end, radius, 'twig')
    if (radius > .078) piece('cap', 'wood', color, end, vec(.88, 1, .88).multiplyScalar(radius))
  }

  function pine(left, depth, height, yaw, spread = 1, distant = false) {
    place(left, depth, yaw, () => {
      const scale = height / 8
      const shoot = (distance, angle, level) => {
        const point = polar(distance, angle, level)
        point.z *= spread
        return point
      }
      if (!distant) {
        block(0, 0, .53 * scale)
        wash(0, 0, 6 * scale, 5.2 * scale)
        for (let root = 0; root < 7; root++) {
          branch(vec(0, .43 * scale, 0), polar(random(.65, 1.15) * scale, root * 2.41, -.03), .167 * scale)
          grass(Math.sin(root) * .69, Math.cos(root) * .69, random(.27, .65))
        }
      }
      const trunk = [[0, -.3, 0], [.31, 1.73, .21], [.19, 3.31, .38], [.74, 4.46, .25],
        [.66, 5.89, -.17], [1.42, 7.29, .19], [1.65, 7.88, .28]].map(coords => vec(...coords).multiplyScalar(scale))
      for (let index = 1; index < trunk.length; index++) {
        branch(trunk[index - 1], trunk[index], (.368 - index * .045) * scale)
      }
      const sprays = distant ? 7 : 12
      for (let index = 0; index < sprays; index++) {
        const ratio = index / sprays
        const anchor = trunk[2 + Math.floor(ratio * 4)]
        const angle = index * 2.44 + 1.46
        const span = (3.2 - 2.15 * ratio) * scale
        const elbow = anchor.clone().add(shoot(span * .53, angle - .23, .41 * scale))
        const tip = anchor.clone().add(shoot(span, angle, random(.29, .98) * scale))
        branch(anchor, elbow, (.157 - ratio * .083) * scale)
        branch(elbow, tip, (.102 - ratio * .054) * scale)
        const size = scale * random(1.19, 1.58) * (1 - .24 * ratio)
        const tintBase = pick([0x245244, 0x365c46, 0x2b5346, 0x38674c])
        for (let tuft = 0; tuft < (distant ? 4 : 9); tuft++) {
          const bearing = angle + 2.4 * tuft
          const distance = tuft === 0 ? 0 : random(.29, .84) * size
          const point = tip.clone().add(shoot(distance, bearing, random(.04, .42) * size))
          const width = tuft === 0 ? 1.13 : random(.41, .79)
          const shade = blend(tintBase, 0x88995a, tuft === 0 ? 0 : random(.02, .38))
          piece('bud', 'leaf', shade, point, vec(size * width, size * random(.18, .32), size * width * .83),
            rotation(random(-.23, .23), bearing, random(-.15, .15)))
          if (distant || tuft === 0) continue
          if (tuft % 2) branch(tip, point, .057 * scale)
          for (let spray = 0; spray < 5; spray++) {
            const direction = bearing + spray * 1.274
            const center = point.clone().add(shoot(width * size * .8, direction, random(-.06, .19) * size))
            piece('needles', 'leaf', tint(shade, random(.91, 1.38)), center,
              vec(.31, 1, .44).multiplyScalar(size), rotation(random(-.68, -.16), direction, random(-.4, .4)))
          }
        }
      }
    })
  }

  function maple(left, depth, height, wish = false) {
    place(left, depth, 0, () => {
      const scale = height / 8
      const colors = [0x99322a, 0xb64327, 0xce582d, 0xcf722d, 0xe79b40]
      block(0, 0, wish ? 1.76 : .52 * scale)
      wash(0, 0, height, height * .79)
      if (wish) {
        spot('wish', '许愿树', 1.93, 1.98, 2.42)
        post('stone', slate, 0, .171, 0, 1.76, .342, 'round')
        post('leaf', 0x647344, 0, .37, 0, 1.62, .064, 'round')
        ring('stone', ash, 1.71, .36, .123, 24)
        for (let root = 0; root < 12; root++) branch(vec(0, .79, 0), polar(1.53, root * 2.42, .32), .148)
      }
      const elbow = vec(-.29, 1.95, .18).multiplyScalar(scale)
      const fork = vec(.08, 3.46, .02).multiplyScalar(scale)
      branch(vec(0, -.05, 0), elbow, .356 * scale)
      branch(elbow, fork, .279 * scale)
      for (let index = 0; index < 16; index++) {
        const angle = index * 2.41
        const reach = scale * random(1.48, 3.55)
        const anchor = index % 4 === 0 ? elbow : fork
        const limb = polar(reach * .68, angle + .23, scale * (6.57 - .87 * reach / scale))
        const tip = polar(reach, angle, scale * (8.92 - 1.12 * reach / scale + random(-.59, .53)))
        branch(anchor, limb, .168 * scale)
        branch(limb, tip, .098 * scale)
        const tone = pick(colors)
        for (let twig = 0; twig < 6; twig++) {
          const end = tip.clone().add(polar(scale * random(.29, 1.27), twig * 2.41, random(-.29, .88) * scale))
          branch(tip, end, .047 * scale)
          const size = random(.52, 1) * scale
          const shade = blend(tone, pick(colors), .36)
          piece('bud', 'leaf', shade, end, vec(1.17, .53, .98).multiplyScalar(size), rotation(.12, twig, -.13))
          for (let leaf = 0; leaf < (wish ? 22 : 10); leaf++) {
            const bearing = random(0, turn)
            const point = end.clone().add(polar(size * random(.59, 1.34), bearing, random(-.48, .51) * size))
            const spread = random(.086, .248) * scale
            piece('maple', 'leaf', tint(shade, random(.82, 1.42)), point, vec(spread, 1, spread * 1.15),
              rotation(random(-1.4, 1.4), bearing, random(-.61, .61)))
          }
        }
        if (!wish) continue
        for (let tie = 0; tie < 3; tie++) {
          const knot = limb.clone().lerp(tip, .17 + tie * .35)
          const tag = knot.clone().add(vec(0, -random(.54, 1.24), 0))
          bar('gold', bronze, knot, tag, .012)
          piece('box', 'wood', pick([0xe2ac5c, 0xc38946, 0xe2b56b]), tag, vec(.201, .428, .047), rotation(0, angle))
          piece('bud', 'gold', gold, tag.clone().add(vec(0, -.22, 0)), vec(.064, .071, .064))
          const length = random(.49, 1.09)
          const dye = pick([red, 0xd13920, 0xca321d, 0xe3953e])
          surface('ribbon', 1, 6, (across, along) => {
            const point = tag.clone().add(vec((across - .5) * .12, -.2 - length * along, Math.sin(along * 7) * .042))
            return [point, tint(dye, .83 + along * .24)]
          })
        }
      }
      if (wish) {
        for (const side of sides) {
          lantern(side * 1.21, 2.42, .59, .79, .07, true)
          post('wood', oak, side * 1.21, 1.67, .59, .053, 2.65)
        }
      }
      for (let leaf = 0; leaf < 134; leaf++) {
        const point = polar(random(1.19, 4.8) * scale, random(0, turn), .036)
        if (point.z + depth > bank(point.x + left, -1) && point.z + depth < bank(point.x + left, 1)) continue
        piece('maple', 'leaf', pick(colors), point, vec(.062, 1, .081), rotation(0, leaf))
      }
    })
  }

  function planting() {
    mat.ribbon = mat.silk.clone()
    maple(wishTree.x, wishTree.z, 11.55, true)
    maple(34.36, 16.88, 8.85)
    maple(-45.5,-22.16,9.45)
    maple(18.3,-50.1,8.53)
    maple(35.2,-51.3,8.03)
    maple(-23.7,-50.2,10.13)
    maple(-11.7,44,9.07)
    maple(10.4,38.7,10.54)
    maple(10.8, -38.5, 8.4)
    maple(40.17, -28.1, 7.25)
    maple(-22.34, 24.42, 7.97)
    const ribbons = flush('ribbon', '风中愿带')
    const positions = ribbons.geometry.attributes.position
    const rest = positions.array.slice()
    const uv = ribbons.geometry.attributes.uv
    positions.setUsage(T.DynamicDrawUsage)
    for (const tree of [
      [-24.12, 30.5, 9.05, -1.57, .53], [24.4, 28.76, 11.22, 1.57, .63],
      [-30.45, 6.32, 7.93, 1.57, .67], [17.88, 4.47, 7.22, -1.57, .52],
      [-13.5, -25.77, 9.26, -1.57, .47], [43.6, -2.13, 10.61, .43],
      [-9.7, -37.3, 11.9, 1.57, .68], [44.1, -19.78, 10.2, 1.31, .72],
      [-42.85, 11, 10.82, 2.92], [39.35, 34.44, 9.53, .14],
      [-27.11,-5.54,8.72,1.31,.55],[26.44,-25.6,9.1,1.77,.71],[41.45,6.86,8.2,2.45],
      [-38.25,26,8.23,.44],[12.87,-22.4,7.74,.5],[-45.7,-36,9.12,.91],[4,-52,9,.4],[13.4,-54.1,8.2,1.1],[43.8,-49,9,2.2],[-5.6,-51,10.1,1.1],[-18.2,-48,8.5,.52],[7.66,44,9.4,1.2]
    ]) pine(...tree)
    for (const side of sides) {
      for (let index = 0; index < 20; index++) {
        pine(side * random(51, 60), index * 4.8 - 49, random(7, 15), index, 1, true)
      }
      for (let index = 0; index < 9; index++) {
        pine(side * (9.42 + index * 5.28), random(-72, -64), random(8, 15), index, 1, true)
      }
    }
    for (let patch = 0; patch < 560; patch++) {
      const left = pick(sides) * random(5.52, 47.2)
      const depth = random(grounds.north+.4, grounds.south-1)
      if(Math.abs(left-theatre.x)<14 && depth>theatre.z-5 && depth<theatre.z+24)continue
      if (Math.abs(depth - channel(left)) < breadth(left) || spots.some(target =>
        Math.hypot(target.x - left, target.z - depth) < 2.9)) continue
      if (blocks.some(item => Math.hypot(item.x - left, item.z - depth) < item.r + .38)) continue
      if (Math.abs(depth - 35.4) < 1.93 || (Math.abs(left) < 15.2 && depth < 11 && depth > -30) || Math.abs(depth)<2.6) continue
      for (let index = 0; index < 4; index++) grass(left + random(-.42, .42), depth + random(-.36, .36), random(.17, .45))
    }
    return time => {
      for (let index = 0; index < positions.count; index++) {
        const along = uv.getY(index)
        const phase = time * 1.64 + rest[index * 3 + 2] * 1.16 - along * 2.93
        positions.setX(index, rest[index * 3] + along * (.13 + .15 * Math.sin(phase)))
        positions.setZ(index, rest[index * 3 + 2] + along * .16 * Math.cos(phase * 1.31))
      }
      positions.needsUpdate = true
      ribbons.geometry.computeVertexNormals()
    }
  }

  if (Number.isInteger(fair)) {
    const animate = street(scene,fair,{place,block,footprint,spot,piece,box,post,line,sample,lantern,surface,portico,moon,screen,wash,vec,rotation,pine,maple,skyline,spots})
    finishBatches()
    scene.add(garden)
    return {ground,blocks,spots,animate}
  }
  if (residents) {
    skyline()
    box('land', 0x98a978, 0, -.11, 0, 63, .22, 61)
    const accent = {金:0xe4c489,木:0x83b597,水:0x7aadbf,火:0xcf785b,土:0xc6a784}
    const tones = {金:0x896442,木:0x2d614f,水:0x284b62,火:0x8a372a,土:0x82593a}
    residents.forEach((profile, index) => {
      const angle = turn * (index+.5) / residents.length
      const anchor = polar(18.6, angle, 0)
      place(anchor.x, anchor.z, angle+pi, () => {
        tent(3.26, accent[profile.element], tones[profile.element])
        spot(profile.name, profile.name + ' · ' + profile.nayin, 0, 5.14)
        Object.assign(spots.at(-1), {profile,yaw:angle+pi})
        for(let slab=0;slab<12;slab++) {
          box('stone', slab%2 ? ash : 0xb4ac97, 0, .008, 4.39+slab, 2.35, .021, .956)
        }
        lamp(1.82, 5.85, 0, 1.12)
      })
      const tree = polar(20.8,angle+pi/residents.length,0)
      pine(tree.x,tree.z,random(6.8,9.5),angle)
    })
    post('stone',ash,0,-.021,0,4.66,.089,'round')
    for (const radius of [3.7,4.28,4.41]) ring('gold',gold,radius,.036,.016)
    finishBatches()
    scene.add(garden)
    return {ground,blocks,spots,animate(time){mat.glow.opacity=.74+.04*Math.sin(time*2)}}
  }
  earth()
  skyline()
  road()
  crossings.forEach(bridge)
  const ripple = pool()
  mountainGate()
  buildThreshold({place,block,footprint,spot,piece,box,post,line,sample,lantern,surface,portico,moon,screen,wash,vec,rotation,bar,ring,deck,roof})
  quietGarden()
  silkCourt()
  market()
  stage()
  pavilion()
  spot('pond','放生池',pond.x,pond.z,1.74)
  banks()
  const flutter = planting()
  borders()
  const visitors = outdoor(scene, { post, shade: mat.shade })
  finishBatches()
  scene.add(garden)
  function animate(time, visitor) {
    ripple(time)
    flutter(time)
    visitors(time, visitor)
    mat.glow.opacity = .73 + .034 * Math.sin(time * 2.29) + .021 * Math.sin(time * 4.67)
  }
  return { ground, blocks, spots, animate, wide }
}
