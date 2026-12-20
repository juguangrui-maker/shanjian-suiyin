import * as T from './three.module.js'
import { dressFor } from './wardrobe.js'

export { dressFor }

const { PI, sin, cos, sqrt, acos, max, min } = Math
const tau = 2 * PI
const sides = [-1, 1]
const down = new T.Vector3(0, -1, 0)
const mix = T.MathUtils.lerp
const ease = (start, end, value) => T.MathUtils.smoothstep(value, start, end)
const pulse = (value, start, peak, release, end) =>
  ease(start, peak, value) * (1 - ease(release, end, value))

const [matte, silk, satin, metal, glass, gleam, paper, stone] = [0, 1, 2, 3, 4, 5, 6, 7]
const gold = '#ebb45c', thread = '#ffe09a', jade = '#59cfb5', rouge = '#ce4840'
const ink = '#311f29', pearl = '#fff5d8', peach = '#ffcca2', blush = '#f28a77'

function strip(values) {
  const pixels = values.flatMap(rgb => [...rgb, 255])
  const texture = new T.DataTexture(new Uint8Array(pixels), values.length, 1)
  texture.channel = 1
  texture.needsUpdate = true
  return texture
}

function makeFabric() {
  const size = 64
  const pixels = new Uint8Array(size * size * 4)
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const warp = cos(col * PI / 2) * cos(row * PI / 2)
      const diamond = cos((col + row) * PI / 16) * cos((col - row) * PI / 16)
      const light = Math.min(255, 224 + 14 * warp + 16 * diamond + 5 * cos(row * PI))
      pixels.set([light, light, light, 255], (row * size + col) * 4)
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const finish = strip([
    [0, 215, 0], [0, 185, 0], [0, 132, 8], [0, 86, 148],
    [0, 55, 0], [0, 75, 0], [0, 158, 0], [0, 80, 25]
  ])
  const light = strip([
    [0, 0, 0], [0, 0, 0], [0, 0, 0], [18, 8, 1],
    [0, 0, 0], [226, 212, 180], [214, 21, 3], [1, 15, 10]
  ])
  return new T.MeshStandardMaterial({
    vertexColors: true, map, roughnessMap: finish, metalnessMap: finish,
    metalness: 1, roughness: 1, emissive: 0xffffff, emissiveMap: light
  })
}

const fabric = makeFabric()

function joint(parent, name, left = 0, height = 0, depth = 0) {
  const bone = new T.Bone()
  bone.name = name
  bone.position.set(left, height, depth)
  bone.parts = []
  parent.add(bone)
  return bone
}

function part(bone, geometry, color, surface, center, scale) {
  const pose = new T.Object3D()
  if (center) pose.position.set(...center)
  if (scale) pose.scale.set(...scale)
  bone.parts.push({ geometry, tint: new T.Color(color), surface, pose })
  return pose
}

function bind(root, height, radius, pose) {
  const bones = []
  root.traverse(node => { if (node.isBone) bones.push(node) })
  root.updateMatrixWorld(true)
  const positions = [], normals = [], colors = [], indices = [], weights = [], joints = []
  const weave = [], finishes = []
  const point = new T.Vector3(), matrix = new T.Matrix4(), normal = new T.Matrix3()
  bones.forEach((bone, index) => {
    for (const { geometry, tint, surface, pose: local } of bone.parts) {
      const { position, normal: axis, uv, shade } = geometry.attributes
      const base = positions.length / 3
      local.updateMatrix()
      matrix.multiplyMatrices(bone.matrixWorld, local.matrix)
      normal.getNormalMatrix(matrix)
      for (let vertex = 0; vertex < position.count; vertex++) {
        point.fromBufferAttribute(position, vertex).applyMatrix4(matrix)
        positions.push(point.x, point.y, point.z)
        point.fromBufferAttribute(axis, vertex).applyNormalMatrix(normal)
        normals.push(point.x, point.y, point.z)
        const light = shade ? shade.getX(vertex) : 1
        colors.push(tint.r * light, tint.g * light, tint.b * light)
        if (surface === silk) weave.push(uv.getX(vertex), uv.getY(vertex))
        else weave.push(.5 / 64, .5 / 64)
        finishes.push((surface + .5) / 8, .5)
        joints.push(index, 0, 0, 0)
        weights.push(1, 0, 0, 0)
      }
      for (const offset of geometry.index.array) indices.push(base + offset)
    }
    delete bone.parts
  })
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(weave, 2))
  geometry.setAttribute('uv1', new T.Float32BufferAttribute(finishes, 2))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const model = new T.SkinnedMesh(geometry, fabric)
  model.name = root.name + '.skin'
  model.castShadow = false
  model.receiveShadow = true
  model.boundingSphere = new T.Sphere(new T.Vector3(0, height / 2, 0), radius)
  root.add(model)
  model.bind(new T.Skeleton(bones))
  root.userData.seal?.(false)
  root.userData.expression?.('idle')
  root.userData.pose = (time = 0, action = 'idle', progress = action === 'sit' ? 1 : .5) => {
    pose(time, action, T.MathUtils.clamp(progress, 0, 1))
    model.boundingBox = null
  }
  root.userData.pose(0)
  root.updateMatrixWorld(true)
  return root
}

const spheres = new Map()
function oval(bone, color, center, radii, surface = matte, steps = 10) {
  if (max(...radii) < .036) steps = min(steps, 7)
  if (!spheres.has(steps)) spheres.set(steps, new T.SphereGeometry(1, steps, max(4, Math.round(steps / 2))))
  return part(bone, spheres.get(steps), color, surface, center, radii)
}

function profilePoint(rows, angle, height, offset = 0, folds = 0) {
  let upper = 1
  while (upper < rows.length - 1 && height > rows[upper][0]) upper++
  const low = rows[upper - 1], high = rows[upper]
  const amount = (height - low[0]) / (high[0] - low[0])
  const ripple = 1 + folds * cos(12 * angle)
  const width = mix(low[1], high[1], amount) * ripple + offset
  const depth = mix(low[2], high[2], amount) * ripple + offset
  return [sin(angle) * width, height, cos(angle) * depth + mix(low[3] || 0, high[3] || 0, amount)]
}

function loft(bone, color, rows, surface = silk, count = 16, folds = 0) {
  const positions = [], indices = [], coords = [], shades = []
  const repeats = Math.ceil(max(...rows.map(row => row[1])) * 24)
  for (let level = 0; level < rows.length; level++) {
    const [height, width, depth, center = 0, light = 1] = rows[level]
    for (let step = 0; step <= count; step++) {
      const angle = tau * (step / count - .5)
      const ripple = 1 + folds * cos(12 * angle)
      positions.push(width * sin(angle) * ripple, height, center + depth * cos(angle) * ripple)
      coords.push(step / count * repeats, height * 5)
      shades.push(light * (1 + (ripple - 1) * 2))
      const base = level * (count + 1) + step
      if (level && step) {
        indices.push(base - count - 2, base - count - 1, base, base - count - 2, base, base - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geometry.setAttribute('shade', new T.Float32BufferAttribute(shades, 1))
  geometry.computeVertexNormals()
  const normal = geometry.attributes.normal
  const axis = new T.Vector3(), last = new T.Vector3()
  for (let level = 0; level < rows.length; level++) {
    const start = level * (count + 1)
    axis.fromBufferAttribute(normal, start).add(last.fromBufferAttribute(normal, start + count)).normalize()
    normal.setXYZ(start, axis.x, axis.y, axis.z)
    normal.setXYZ(start + count, axis.x, axis.y, axis.z)
  }
  return part(bone, geometry, color, surface)
}

function band(bone, color, height, width, depth, thickness, surface = metal, count = 16) {
  return loft(bone, color, [[height - thickness / 2, width, depth], [height + thickness / 2, width, depth]], surface, count)
}

function cord(bone, color, points, radius, surface = matte, segments = points.length * 2, sides = 5) {
  const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)))
  const geometry = new T.TubeGeometry(path, segments, typeof radius === 'number' ? radius : 1, sides)
  if (typeof radius === 'function') {
    const { position, normal } = geometry.attributes
    const center = new T.Vector3(), direction = new T.Vector3()
    for (let step = 0; step <= segments; step++) {
      const amount = step / segments
      path.getPointAt(amount, center)
      const width = radius(amount)
      for (let edge = 0; edge <= sides; edge++) {
        const index = step * (sides + 1) + edge
        direction.fromBufferAttribute(normal, index).multiplyScalar(width).add(center)
        position.setXYZ(index, direction.x, direction.y, direction.z)
      }
    }
  }
  return part(bone, geometry, color, surface)
}

function stitch(bone, rows, color, points, radius, offset = .004, folds = 0) {
  const surface = color === gold || color === thread ? metal : satin
  if (radius > .017) {
    cord(bone, color, points.map(([angle, height]) => profilePoint(rows, angle, height, offset, folds)),
      radius, surface, points.length * 2, 6)
    return
  }
  const positions = [], indices = []
  const path = new T.CatmullRomCurve3(points.map(([angle, height]) => new T.Vector3(angle, height, 0)))
  const steps = (points.length - 1) * 3
  for (let step = 0; step <= steps; step++) {
    const amount = step / steps
    const { x: angle, y: height } = path.getPoint(amount)
    const tangent = path.getTangent(amount)
    const [left, , depth] = profilePoint(rows, angle, height)
    const scale = max(.05, Math.hypot(left, depth))
    tangent.x *= scale
    tangent.normalize()
    for (const side of sides) {
      positions.push(...profilePoint(rows, angle - tangent.y * radius * side / scale,
        height + tangent.x * radius * side, offset + .002, folds))
    }
    const last = step * 2
    if (step) indices.push(last - 2, last, last + 1, last - 2, last + 1, last - 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  part(bone, geometry, color, surface)
}

function cloud(bone, rows, angle, height, width, size, color, radius, folds = 0) {
  const path = [[-1, -.28], [-.68, -.22], [-.51, .21], [-.25, .24], [0, .69],
    [.34, .58], [.48, .19], [.79, .08], [.84, -.32], [.51, -.48],
    [.22, -.24], [.32, .06], [.5, -.04]]
  stitch(bone, rows, color, path.map(([across, up]) => [angle + width * across, height + size * up]), radius, .005, folds)
}

function flower(bone, center, size, color) {
  const [left, height, depth] = center
  for (let petal = 0; petal < 5; petal++) {
    const angle = petal * tau / 5
    oval(bone, color, [left + size * sin(angle), height + size * cos(angle), depth],
      [size * .7, size, size * .42], satin, 8).rotation.z = -angle
  }
  oval(bone, gold, [left, height, depth + size * .38], [size * .68, size * .68, size * .52], metal, 8)
}

function blink(time) {
  const beat = time % 4.7
  return max(pulse(beat, 2.1, 2.18, 2.22, 2.31), pulse(beat, 2.43, 2.48, 2.49, 2.59))
}

function eyes(head, span, height, depth, size, yaw) {
  const lids = []
  for (const side of sides) {
    const eye = joint(head, 'eye' + side, side * span, height, depth)
    eye.rotation.y = side * yaw
    lids.push(eye)
    oval(eye, ink, [0, 0, 0], [.78 * size, size, size * .39], glass, 12)
    oval(eye, '#925135', [0, -.36 * size, .18 * size], [.62 * size, .54 * size, .23 * size], glass)
    oval(eye, '#251822', [0, .08 * size, .24 * size], [.62 * size, .77 * size, .23 * size], glass)
    oval(eye, pearl, [-.23 * size, .4 * size, .45 * size], [.2 * size, .2 * size, .08 * size], gleam, 8)
    oval(eye, pearl, [.25 * size, -.37 * size, .42 * size], [.09 * size, .09 * size, .055 * size], gleam, 8)
  }
  return amount => {
    for (const eye of lids) eye.scale.y = 1 - .913 * amount
  }
}

function horn(bone, side, center, size, thickness, ridges) {
  const points = []
  const radius = amount => thickness * (1 - amount) ** .65
  for (let step = 0; step <= 24; step++) {
    const amount = step / 24
    const angle = -.55 + amount * tau * 1.19
    const span = size * (1 - .78 * amount)
    points.push([side * (center[0] - span * cos(angle)), center[1] + span * sin(angle),
      center[2] + size * .58 * amount])
  }
  if (!ridges) {
    cord(bone, gold, points, radius, metal, 26, 7)
    return
  }
  const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)))
  cord(bone, gold, points, amount => radius(path.getUtoTmapping(amount)), metal, 48, 10)
  for (let step = 3; step <= 19; step += 2) {
    const width = radius(step / 24)
    const ring = new T.TorusGeometry(width, .009, 4, 12)
    const ridge = part(bone, ring, step % 4 === 3 ? thread : '#c48439', metal, points[step])
    ridge.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangent(step / 24))
  }
}

function headdress(head, animal) {
  const ears = []
  for (const side of sides) {
    const ear = joint(head, 'crest' + side, side * .144, .325, -.048)
    ears.push(ear)
    if (animal === '羊') {
      horn(ear, side, [.078, .147, .02], .152, .05, false)
    } else if (animal === '牛' || animal === '龙') {
      cord(ear, gold, [[0, 0, 0], [.078 * side, .11, 0], [.11 * side, .18, -.022],
        [.09 * side, .28, -.05]], amount => .069 * (1 - amount), metal, 10, 8)
      if (animal === '龙') {
        cord(ear, gold, [[.07 * side, .105, 0], [.164 * side, .156, 0], [.206 * side, .219, 0]],
          amount => .042 * (1 - amount), metal, 6, 7)
      }
    } else if (animal === '蛇') {
      cord(ear, jade, [[0, .02, 0], [side * .018, .129, .017], [-side * .069, .229, .013],
        [-side * .144, .17, .064]], amount => .045 - .02 * amount, stone, 13, 7)
      if (side === 1) oval(ear, gold, [-.144, .203, .064], [.057, .083, .044], metal)
    } else if (animal === '鸡') {
      const tint = rouge
      oval(ear, tint, [-side * .041, .137, 0], [.067, .115, .05], satin).rotation.z = -side * .44
      if (side === 1) oval(ear, tint, [-.144, .164, 0], [.074, .126, .058], satin)
      oval(ear, gold, [-side * .058, .119, .043], [.028, .048, .017], metal)
    } else {
      const round = '鼠猴猪'.includes(animal)
      const dog = animal === '狗'
      const horse = animal === '马'
      const rabbit = animal === '兔'
      const tint = rabbit ? pearl : ({ 鼠: '#a9a1ac', 猪: '#ffd3ba', 虎: '#e3923c', 马: '#a96742' }[animal] || '#c18851')
      const width = round ? .119 : dog ? .106 : .079
      const length = round ? .112 : dog ? .155 : rabbit ? .151 : .137
      const outer = joint(ear, 'pinna' + side, side * (dog ? .11 : round ? .079 : .046), dog ? .12 : round ? .155 : .139, 0)
      outer.rotation.z = -side * (dog ? 2.4 : horse ? .47 : .29)
      oval(outer, tint, [0, 0, 0], [width, length, .064], matte, 16)
      oval(outer, animal === '虎' ? pearl : '#f59e92', [0, .002, .041],
        [width * .59, length * .74, .028], satin, 12)
      if (animal === '虎') {
        for (const stripe of [-.024, .025]) {
          oval(outer, ink, [.052 * side, stripe, .04], [.024, .009, .014], satin, 8)
        }
      }
    }
    oval(ear, gold, [0, .049, .031], [.093, .026, .072], metal)
  }
  return ears
}

function blessing(root, head, petBody) {
  const pet = Boolean(petBody)
  const fluffy = root.userData.animal === '羊'
  const mark = joint(head, 'seal', 0, pet ? .165 : .323, pet ? (fluffy ? .223 : .176) : .274)
  const size = pet ? .59 : 1
  if (pet) mark.rotation.x = fluffy ? -.14 : -.49
  for (const side of sides) {
    cord(mark, gold, [[0, -.035, 0], [side * .054, -.008, .003],
      [side * .029, .042, 0], [0, .081, -.012]], .009, metal, 9)
    cord(mark, thread, [[side * .024, -.026, -.006], [side * .085, -.019, -.008],
      [side * .128, .029, -.028], [side * .079, .02, -.012], [side * .066, .004, -.01]], .007, metal, 10)
    if (!pet) {
      cord(mark, gold, [[side * .074, -.029, -.012], [side * .204, -.055, -.056],
        [side * .306, -.106, -.154], [side * .345, -.114, -.287],
        [side * .259, -.084, -.497], [0, -.055, -.639]], .012, metal, 15)
      oval(mark, jade, [side * .188, -.046, -.048], [.022, .029, .024], stone, 8)
    }
  }
  oval(mark, pet ? thread : rouge, [0, .007, .006], [.027, .039, .014], pet ? metal : glass, 8)
  oval(mark, pearl, [-.007, .022, .018], [.008, .009, .005], gleam, 6)
  let back
  if (pet) {
    back = joint(petBody, 'backSeal', 0, .217, -.324)
    back.rotation.set(.86, PI, 0)
    oval(back, '#9e3531', [0, 0, -.018], [.092, .104, .027], satin, 12)
    for (const side of sides) {
      cord(back, gold, [[0, .093, -.004], [side * .079, .006, .001],
        [0, -.089, -.004]], .009, metal, 8)
      cord(back, thread, [[0, .057, .011], [side * .039, .004, .011],
        [0, -.039, .011], [side * .008, -.061, .01]], .007, metal, 7)
    }
    oval(back, jade, [0, .005, .014], [.019, .024, .012], stone, 8)
  } else {
    oval(mark, gold, [0, -.054, -.646], [.057, .065, .021], metal, 10)
    oval(mark, jade, [0, -.055, -.661], [.041, .048, .015], stone, 8)
    tassel(mark, [0, -.111, -.661], .144, .031)
  }
  root.userData.seal = value => {
    root.userData.sealed = Boolean(value)
    mark.scale.setScalar(value ? size : 0)
    if (back) back.scale.setScalar(value ? 1 : 0)
  }
}

const expressions = {
  idle:     { lid: 0, brow: 0, smile: 1, cheek: 1, opening: 0 },
  joy:      { lid: .22, brow: .012, smile: 1.23, cheek: 1.25, opening: .7 },
  festival: { lid: 0, brow: .023, smile: 1.07, cheek: 1.39, opening: 1.33 },
  pray:     { lid: 1, brow: -.008, smile: .49, cheek: .83, opening: 0 },
  peace:    { lid: .96, brow: .005, smile: .87, cheek: 1, opening: 0 },
  moved:    { lid: .08, brow: -.005, smile: .73, cheek: 1.23, opening: 0 }
}

function guestExpression(root, head, closeEyes) {
  const lids = joint(head, 'closedLids', 0, -.028, .324)
  const smile = joint(head, 'smile', 0, -.13, .322)
  cord(smile, '#75333a', [[-.056, 0, -.001], [-.025, -.02, -.007], [0, -.024, -.008],
    [.026, -.02, -.007], [.056, 0, -.001]], .0085, matte, 9)
  const mouth = joint(head, 'mouth', 0, -.147, .32)
  oval(mouth, '#842f39', [0, 0, 0], [.047, .028, .009], matte, 10)
  oval(mouth, '#ff8b87', [0, -.012, .006], [.029, .012, .005], satin, 8)
  const tears = joint(head, 'tears', 0, -.092, .305)
  for (const side of sides) {
    cord(lids, ink, [[side * .094, .006, .022], [side * .123, -.008, .017],
      [side * .158, -.012, .007], [side * .188, -.004, -.005], [side * .207, .009, -.014]],
      amount => .008 * sin(PI * amount) ** .45, matte, 9)
    oval(tears, '#a1ebf6', [side * .185, 0, 0], [.015, .027, .012], glass, 8)
    oval(tears, pearl, [side * .181, .009, .009], [.005, .007, .005], gleam, 6)
  }
  const brows = sides.map(side => head.getObjectByName('brow' + side))
  const cheeks = sides.map(side => head.getObjectByName('cheek' + side))
  const irises = sides.map(side => head.getObjectByName('eye' + side))
  let mood = expressions.idle, closure = 0
  root.userData.expression = name => {
    if (!Object.hasOwn(expressions, name)) name = 'idle'
    if (root.userData.mood === name) return
    root.userData.mood = name
    mood = expressions[name]
    smile.scale.set(mood.smile, mood.smile, 1)
    mouth.scale.set(mood.opening ? mood.smile : 0, mood.opening, mood.opening ? 1 : 0)
    tears.scale.setScalar(name === 'moved' ? 1 : 0)
    const closed = name === 'pray' || name === 'peace'
    if (closed) lids.scale.set(1, name === 'pray' ? 1.34 : .78, 1)
    else lids.scale.setScalar(0)
    for (const [index, side] of sides.entries()) {
      irises[index].scale.setScalar(closed ? 0 : 1)
      const brow = brows[index]
      brow.position.y = .09 + mood.brow
      brow.rotation.z = side * (name === 'moved' ? -.34 : name === 'pray' ? .18 : 0)
      cheeks[index].scale.set(mood.cheek, mood.cheek, 1)
    }
    closeEyes(max(closure, mood.lid))
  }
  return amount => {
    closure = amount
    closeEyes(max(closure, mood.lid))
  }
}

function guestHead(root, neck, animal, dress) {
  const head = joint(neck, 'face', 0, .265, .013)
  const male = dress?.gender === '男'
  const hair = male ? '#282333' : '#382830', sheen = male ? '#42364a' : '#50313a'
  oval(head, peach, [0, 0, 0], [.393, .345, .351], matte, 28)
  oval(head, hair, [0, .041, -.057], [.409, .368, .378], satin, 24)
  oval(head, hair, [-.095, .21, .161], [.219, .101, .144], satin, 16).rotation.z = .34
  const closeEyes = eyes(head, .148, -.028, .324, .07, .31)
  for (const side of sides) {
    oval(head, peach, [side * .376, -.073, -.008], [.062, .08, .064])
    oval(head, blush, [side * .398, -.072, .042], [.024, .039, .014])
    oval(head, gold, [side * .398, -.15, .029], [.019, .022, .019], metal, 8)
    const cheek = joint(head, 'cheek' + side, side * .226, -.109, .265)
    cheek.rotation.y = side * .61
    oval(cheek, blush, [0, 0, 0], [.06, .029, .014], matte, 12)
    const brow = joint(head, 'brow' + side, .14 * side, .09, .317)
    cord(brow, sheen, [[-.053 * side, -.008, .018], [0, .011, 0], [.058 * side, -.01, -.021]],
      amount => (male ? .017 : .013) * sin(PI * amount), matte, 8)
    cord(head, hair, [[side * .227, .242, .166], [side * .321, .15, .167],
      [side * .353, .036, .145], [side * .327, -.099, .189]],
      amount => .079 * (1 - amount ** 2), satin, 10, 8)
    const bun = joint(head, 'bun' + side, side * .272, -.103, -.261)
    if (male) {
      bun.position.set(side * .057, .317, -.238)
      oval(bun, hair, [0, 0, 0], [.111, .114, .122], satin, 14)
      oval(bun, sheen, [side * .053, .024, -.025], [.063, .083, .104], satin, 10)
      cord(bun, dress.accent, [[0, -.073, -.078], [side * .07, -.14, -.121],
        [side * .038, -.23, -.192], [side * .102, -.311, -.169]], .018, satin, 9)
      oval(bun, gold, [side * .115, .012, -.046], [.024, .027, .022], metal, 8)
      continue
    }
    oval(bun, hair, [0, 0, 0], [.15, .143, .137], satin, 14)
    for (const offset of [-.042, .034]) {
      oval(bun, sheen, [offset, .001, -.051], [.076, .14, .094], satin).rotation.z = -.39
    }
    oval(bun, rouge, [.009 * side, .083, -.015], [.154, .034, .136], satin, 12).rotation.z = -.22 * side
    flower(bun, [side * .125, .055, .069], .032, dress?.accent ?? '#f26049')
    oval(bun, jade, [side * .129, -.017, .073], [.018, .032, .017], stone, 8)
    cord(bun, rouge, [[side * .096, .061, -.081], [side * .092, -.031, -.111],
      [side * .055, -.143, -.067], [side * .076, -.205, -.069]], .015, satin, 8)
    oval(bun, gold, [side * .076, -.195, -.069], [.022, .021, .021], metal, 8)
    cord(head, sheen, [[.024 * side, .383, -.148], [.095 * side, .273, -.342],
      [.162 * side, .128, -.398], [.244 * side, -.046, -.347]],
      amount => .018 * sin(PI * amount), satin, 9)
  }
  if (male) {
    band(head, dress.color, .327, .172, .13, .052, silk).position.z = -.24
    band(head, gold, .347, .175, .133, .009).position.z = -.24
    cord(head, gold, [[-.19, .33, -.284], [.19, .33, -.284]], .009, metal, 3)
  }
  const fringe = [
    [[.094, .295, .147], [.04, .225, .262], [-.081, .175, .292], [-.211, .13, .25], [-.294, .081, .208]],
    [[.063, .302, .136], [.127, .231, .242], [.213, .165, .247], [.302, .103, .213]]
  ]
  for (const lock of fringe) {
    cord(head, hair, lock, amount => .089 * (1 - amount ** 2.4) * (.54 + .46 * ease(0, .21, amount)), satin, 13, 10)
  }
  cord(head, sheen, [[.055, .267, .311], [-.018, .234, .349], [-.11, .197, .345], [-.183, .155, .311]],
    amount => .009 * sin(PI * amount), satin, 9)
  oval(head, '#f5ac86', [0, -.084, .341], [.021, .014, .012], matte, 8)
  oval(head, rouge, [0, .086, .34], [.013, .022, .009], satin, 8)
  const ears = headdress(head, animal)
  blessing(root, head)
  return { ears, closeEyes: guestExpression(root, head, closeEyes) }
}

const embroidery = {
  木: [[[-.85, -.6], [-.47, .24], [.82, .95], [.37, .02], [-.85, -.6]],
    [[-.87, -.64], [-.15, -.02], [.52, .57]]],
  火: [[[-.22, -.78], [-.83, -.19], [-.48, .79], [-.19, .28], [.27, 1],
    [.34, .42], [.84, .03], [.51, -.64], [-.22, -.78]], [[-.24, -.54], [.06, .1], [.32, -.45]]],
  土: [[[-1, -.43], [-.63, .34], [-.37, -.06], [.08, .86], [.93, -.43]],
    [[-.7, -.68], [.04, -.28], [.73, -.68]]],
  金: [[[0, .94], [.79, 0], [0, -.94], [-.79, 0], [0, .94]],
    [[-.29, 0], [0, .37], [.29, 0], [0, -.37], [-.29, 0]]],
  水: [[[-1, -.08], [-.54, .42], [-.04, .59], [.52, -.02], [1, .23]],
    [[-1, -.62], [-.49, -.12], [.11, -.3], [.57, -.58], [.96, -.36]]]
}

function embroider(body, rows, dress, angle, side, height) {
  for (const [index, line] of embroidery[dress.element].entries()) {
    const path = line.map(([across, up]) => [angle + side * .41 * across, height + .059 * up])
    stitch(body, rows, index ? thread : dress.accent, path, index ? .004 : .006, .007)
  }
}

function vest(body, color, dress) {
  const overlap = dress?.gender === '男' ? 1 : -1
  const hem = dress?.hem ?? 1
  const rows = [[-.029, .01, .01], [-.026, .231, .165], [.04, .224, .164],
    [.118, .204, .146], [.258, .217, .161], [.353, .237, .147], [.416, .164, .127], [.46, .095, .1]]
  rows[1][1] *= hem
  rows[2][1] *= mix(1, hem, .7)
  const border = new T.Color(color).multiplyScalar(.48)
  loft(body, color, rows, silk, 24)
  band(body, border, -.004, .234 * hem, .17, .045, silk, 24)
  band(body, thread, .016, .235 * hem, .171, .009, metal, 24)
  band(body, dress ? border : '#893637', .115, .214, .158, .063, silk, 24)
  for (const height of [.086, .144]) band(body, gold, height, .215, .159, .009, metal, 24)
  for (const side of sides) {
    const lapel = [[side * .76, .405], [side * .49, .354], [side * .22, .305], [0, .264]]
    if (side === overlap) lapel.push([-side * .25, .216], [-side * .57, .152])
    stitch(body, rows, pearl, lapel, .027, side === overlap ? .009 : .002)
    stitch(body, rows, gold, lapel.map(([angle, height]) => [angle + side * .115, height - .01]), .006, dress ? .036 : .022)
    if (dress) {
      embroider(body, rows, dress, side * 1.02, side, .235)
      embroider(body, rows, dress, PI + side * .72, side, .243)
    } else {
      cloud(body, rows, side * .998, .237, side * .42, .063, thread, .006)
      cloud(body, rows, PI + side * .645, .223, side * .46, .065, '#90deca', .006)
    }
    stitch(body, rows, thread, [[PI, .17], [PI + side * .54, .18], [PI + side * 1.05, .164]], .005)
  }
  for (const angle of [0, PI]) {
    const front = angle === 0 ? 1 : -1
    oval(body, gold, [0, .117, front * .157], [.045, .04, .018], metal)
    oval(body, jade, [0, .117, front * .173], [.028, .027, .011], stone)
    for (let repeat = 0; repeat < 6; repeat++) {
      const start = angle + (repeat - 2.5) * .46
      stitch(body, rows, gold, [[start - .22, .038], [start, .064], [start + .22, .038]], .005)
    }
  }
  flower(body, [0, .277, -.165], .035, dress?.accent ?? '#f68757')
  oval(body, jade, [-overlap * .116, .19, .138], [.023, .023, .019], stone, 8)
  oval(body, pearl, [0, .439, 0], [.115, .083, .103])
  if (dress) {
    const shape = new T.Vector3(dress.width, dress.height, sqrt(dress.width))
    for (const { pose } of body.parts) {
      pose.scale.multiply(shape)
      pose.position.multiply(shape)
    }
  }
}

function guestArm(root, side, color, dress) {
  const arm = joint(root, 'sleeve' + side)
  const forearm = joint(root, 'cuff' + side)
  const hand = joint(root, 'hand' + side)
  oval(arm, dress ? color : '#f5deae', [0, -.086, 0], [.098, .173, .097], silk, 12)
  loft(forearm, pearl, [[-.193, .061, .066], [-.15, .082, .079], [-.127, .105, .11],
    [-.048, .102, .101], [.018, .09, .09], [.069, .03, .032], [.076, 0, 0]], silk, 12)
  loft(forearm, color, [[-.17, .064, .068], [-.169, .107, .111], [-.118, .107, .111]], silk, 12)
  for (const height of [-.17, -.12]) band(forearm, gold, height, .109, .113, .011, metal, 12)
  if (dress) {
    band(forearm, dress.accent, -.144, .11, .114, .016, satin, 12)
    for (const { pose } of forearm.parts) pose.scale.set(dress.cuff, 1, dress.cuff)
  }
  oval(hand, peach, [0, -.034, 0], [.056, .081, .054])
  oval(hand, peach, [-side * .044, -.02, .022], [.023, .041, .023], matte, 8)
  return { arm, forearm, hand, side, target: new T.Vector3(), pole: new T.Vector3() }
}

const thighLength = .194, calfLength = .248
const shoeRows = [[-.1, 0, 0, .051], [-.1, .078, .111, .051], [-.078, .088, .126, .058],
  [-.024, .089, .124, .055], [.002, .077, .116, .051], [.037, .067, .071, 0], [.04, 0, 0]]
function guestLeg(root, side, color) {
  const thigh = joint(root, 'thigh' + side, side * .117)
  const knee = joint(thigh, 'knee' + side, 0, -thighLength)
  const ankle = joint(knee, 'shoe' + side, 0, -calfLength)
  const trousers = '#354659'
  oval(thigh, trousers, [0, -.091, 0], [.104, .167, .102], silk, 12)
  oval(knee, trousers, [0, 0, 0], [.097, .099, .099], silk, 16)
  loft(knee, '#f6e2c0', [[-.25, .059, .062], [-.15, .062, .066], [-.054, .081, .081]], silk, 12)
  band(knee, color, -.09, .085, .086, .055, silk, 12)
  band(knee, gold, -.118, .086, .087, .01, metal, 12)
  loft(ankle, '#302a3a', shoeRows, satin, 16)
  band(ankle, '#bc794b', -.082, .089, .127, .021, matte).position.z = .058
  cord(ankle, thread, [[-.068, -.02, .131], [-.04, -.005, .156], [0, -.014, .175],
    [.04, -.005, .156], [.068, -.02, .131]], .006, metal, 8)
  return { thigh, knee, ankle, side }
}

function plantLeg(leg, hipY, footZ, lift) {
  const reach = hipY - .1 - lift
  const distance = Math.hypot(reach, footZ)
  const bend = acos(min(1, (distance * distance - thighLength ** 2 - calfLength ** 2) / (2 * thighLength * calfLength)))
  leg.thigh.position.y = hipY
  leg.thigh.rotation.x = -Math.atan2(footZ, reach) - Math.atan2(calfLength * sin(bend), thighLength + calfLength * cos(bend))
  leg.knee.rotation.x = bend
  leg.ankle.rotation.x = -leg.thigh.rotation.x - bend
}

function shoeSupport(ankle) {
  const profile = []
  const point = new T.Vector3()
  for (const { geometry, pose } of ankle.parts) {
    pose.updateMatrix()
    const vertices = geometry.attributes.position
    for (let index = 0; index < vertices.count; index++) {
      point.fromBufferAttribute(vertices, index).applyMatrix4(pose.matrix)
      if (point.z >= 0) profile.push(point.y, point.z)
    }
  }
  return pitch => {
    let support = .076
    const vertical = cos(pitch), forward = sin(pitch)
    for (let index = 0; index < profile.length; index += 2) {
      support = max(support, profile[index + 1] * forward - profile[index] * vertical)
    }
    return support
  }
}

function kneel(legs, amount, sitting, support) {
  const land = ease(0, .6, amount)
  const roll = ease(.6, .88, amount)
  const settle = ease(.77, 1, amount)
  const heel = 1.55 * (1 - (1 - land) ** 1.9)
  const foot = heel + 1.35 * roll
  const ankleY = support(foot)
  const kneeY = mix(.1 + calfLength * cos(.16), .0991, land)
  const shin = acos((kneeY - ankleY) / calfLength)
  const shift = sitting ? .025 * land : .155 * (1 - cos(heel)) + .092 * sin(heel)
  const anchor = sitting ? .193 : .472
  const kneeZ = mix(calfLength * sin(shin) + shift, anchor, ease(.36, .6, amount))
  const fold = .16 + .49 * sin(PI * land) + .212 * land + (sitting ? .402 : .333) * settle
  const hipY = kneeY + thighLength * cos(fold)
  const hipZ = kneeZ - thighLength * sin(fold)
  for (const { thigh, knee, ankle } of legs) {
    thigh.position.set(thigh.position.x, hipY, hipZ)
    thigh.rotation.x = -fold
    knee.rotation.x = fold + shin
    ankle.rotation.x = foot - shin
  }
}

function reachHand(limb, wristPitch) {
  const { arm, forearm, hand, target, pole } = limb
  const upper = .22, lower = .2
  target.sub(arm.position)
  const length = T.MathUtils.clamp(target.length(), .03, upper + lower - .0001)
  target.normalize()
  const along = (upper ** 2 - lower ** 2 + length ** 2) / (2 * length)
  pole.addScaledVector(target, -pole.dot(target)).normalize()
  forearm.position.copy(arm.position).addScaledVector(target, along)
    .addScaledVector(pole, sqrt(max(0, upper ** 2 - along ** 2)))
  hand.position.copy(arm.position).addScaledVector(target, length)
  arm.quaternion.setFromUnitVectors(down, pole.subVectors(forearm.position, arm.position).normalize())
  forearm.quaternion.setFromUnitVectors(down, pole.subVectors(hand.position, forearm.position).normalize())
  hand.quaternion.copy(forearm.quaternion)
  if (wristPitch) hand.quaternion.slerp(limb.flat, wristPitch)
}

export function makeGuest(animal = '兔', color = '#448b88', options) {
  const root = new T.Group()
  root.name = '山客·' + animal
  const dress = options?.day ? dressFor(options.day) : null
  if (dress) {
    dress.gender = options.gender === '男' ? '男' : '女'
    dress.lapel = dress.gender === '男' ? '左搭右' : '右搭左'
    root.userData.dress = dress
    color = dress.color
  }
  const height = dress?.height ?? 1, width = dress?.width ?? 1
  const body = joint(root, 'waist', 0, .536)
  const neck = joint(body, 'neck', 0, .445 * height)
  const { ears, closeEyes } = guestHead(root, neck, animal, dress)
  vest(body, color, dress)
  const legs = sides.map(side => guestLeg(root, side, color))
  const support = shoeSupport(legs[0].ankle)
  const arms = sides.map(side => guestArm(root, side, color, dress))
  for (const limb of arms) limb.flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2)
  const stand = .1 + (thighLength + calfLength) * cos(.16)

  return bind(root, 1.85, 1.86, (time, action, progress) => {
    const seatedChime = action === 'sitRing'
    const reading=action==='read'
    const drinking=action==='sip'
    const lift=drinking?pulse(progress,0,.36,.6,1):0
    const walking = action === 'walk', sitting = action === 'sit' || seatedChime || reading || drinking, bowing = action === 'bow'
    const intent = pulse(progress, 0, .22, .78, 1)
    const wave = action === 'wave' ? intent : 0
    const ring = action === 'ring' || seatedChime ? intent : 0
    const dance = action === 'dance' ? intent : 0
    const lower = bowing ? pulse(progress, .02, .34, .72, .99) : seatedChime || reading || drinking ? 1 : sitting ? ease(0, .8, progress) : 0
    const dip = bowing ? pulse(progress, .31, .49, .57, .75) : 0
    const gather = action==='salute'?progress:bowing ? pulse(progress, 0, .13, .8, .99) : 0
    const stride = walking ? sin(time * 8.8) : 0
    const beat = sin(time * 6.1)
    const breath = sin(time * 2.5) * (1 - lower)
    const footstep = .158 * stride + .065 * dance * beat
    const bounce = walking ? .022 * (1 - stride * stride) : 0
    if (sitting || bowing) {
      kneel(legs, lower, sitting, support)
      body.position.set(0, legs[0].thigh.position.y, legs[0].thigh.position.z)
    } else {
      const hip = walking ? .5 + bounce : stand - dance * (.048 - .02 * cos(time * 12.2))
      for (const leg of legs) {
        const lift = walking ? max(0, leg.side * cos(time * 8.8)) * .078 : max(0, leg.side * beat) * dance * .108
        leg.thigh.position.z = 0
        plantLeg(leg, hip, leg.side * footstep, lift)
      }
      body.position.set(0, hip, 0)
    }
    const hinge = .14 * sin(PI * lower) + lower * .075
    body.rotation.set(mix(hinge + breath * .012 + (walking ? .07 : 0) + ring * .12, 1.3, dip),
      stride * .102 + dance * beat * .32 - ring * .135, dance * beat * .118 + stride * .035 - wave * .05)
    neck.rotation.set(.015 + breath * .023 + .105 * dip + .05 * lower - ring * .17 - wave * .09 + (dress?.tilt ?? 0) * (1 - lower),
      .052 * sin(time * 1.37) * (1 - lower) - .08 * stride + wave * .16,
      .028 * breath - wave * .116 + dance * .15 * cos(time * 6.1))
    if(reading){
      neck.rotation.x+=.28+.017*cos(time*2)
      neck.rotation.y+=.095*sin(time*1.44)
    }else if(drinking)neck.rotation.x+=.12-.26*lift
    const restEyes = reading?0:drinking?lift:seatedChime ? 1 - intent : sitting ? lower : 0
    closeEyes(max(blink(time), bowing ? pulse(progress, .19, .36, .68, .84) : 0, restEyes))
    for (let index = 0; index < arms.length; index++) {
      const limb = arms[index]
      const { side, arm, pole, target } = limb
      ears[index].rotation.z = side * (.035 * breath + bounce * 3 + .083 * dance * beat)
      ears[index].rotation.x = -.05 * stride - .085 * lower + wave * .065 * sin(time * 9 + side)
      arm.position.set(side * .226 * width, .357 * height, 0).applyQuaternion(body.quaternion).add(body.position)
      const swing = side * stride
      target.set(side * (.322 * width + .01 * breath), body.position.y - .035 + .357 * (height - 1) + .057 * swing ** 2,
        body.position.z + .073 - .172 * swing)
      pole.set(side * .75, -.4, -1)
      if (bowing || sitting || action==='salute') {
        const together = gather * (1 - ease(.34, .93, lower))
        const spread = ease(.32, .98, lower)
        const ahead = mix(.073, .249, together)
        const rest = sitting ? .348 : .301
        target.x = side * mix(mix(.322, .074, together), sitting ? .154 : .421, spread)
        target.y = body.position.y + mix(mix(-.035, .185, together), sitting ? .102 : .083, spread)
        target.z = body.position.z + mix(ahead, rest, spread)
        target.y = mix(target.y, .061, dip)
        target.z += .245 * dip
        if(reading){
          target.x=side*.225
          target.y=body.position.y+.17
          target.z=body.position.z+.355
        }else if(drinking){
          target.x=side*.119
          target.y=body.position.y+.247+lift*.244
          target.z=body.position.z+.353+lift*.031
        }
        pole.set(side * (.75 + .25 * lower + dip), -.4 + .62 * dip, -1 + .14 * lower)
      } else if (side === 1 && wave) {
        target.x = mix(target.x, .49 + .063 * cos(12 * time), wave)
        target.y = mix(target.y, 1.135 + .048 * sin(12 * time), wave)
        target.z += wave * .128
        pole.set(.75 + .25 * wave, -.4 - .6 * wave, -1 + .84 * wave)
      } else if (dance) {
        target.x = mix(target.x, side * .524, dance)
        target.y = mix(target.y, .96 + .203 * side * beat, dance)
        target.z += .11 * dance * cos(time * 6.1 + side)
        pole.set(side * (.75 - .3 * dance), -.4 - .49 * dance, -1 + .6 * dance)
      }
      if (ring) {
        const strike = pulse(progress, .23, .46, .51, .82)
        target.x = mix(target.x, side * (side === 1 ? .57 : .208), ring)
        target.y = mix(target.y, body.position.y + (side === 1 ? .49 + strike * .18 : .15), ring)
        const forward = seatedChime ? .417 : .185 + strike * .115
        target.z = mix(target.z, side === 1 ? forward : .25, ring)
        pole.set(side * (.75 + .25 * ring), -.4 - .42 * ring, -1 + .49 * ring)
      }
      reachHand(limb, dip)
    }
  })
}

const wool = ['#fff6dc', '#fffbe9', '#f8ebd0', '#fff5df']
function curl(bone, center, radius, yaw) {
  const path = []
  for (let step = 0; step <= 12; step++) {
    const angle = step * .56
    const span = radius * (1 - step / 15)
    path.push([center[0] + span * cos(angle) * cos(yaw), center[1] + span * sin(angle),
      center[2] - span * cos(angle) * sin(yaw)])
  }
  cord(bone, '#f2deb9', path, amount => radius * .25 * (1 - .88 * amount), matte, 14, 4)
}

const coats = {
  鼠: ['#aca4bc', '#7c768f'], 牛: ['#fff0d3', '#684338'], 虎: ['#ffa641', '#69372b'],
  兔: ['#fff8ea', '#f8b2b5'], 龙: ['#60cebb', '#217b77'], 蛇: ['#afd973', '#40906e'],
  马: ['#d88a54', '#6c3931'], 羊: ['#ffe1b6', '#edca8b'], 猴: ['#bf7846', '#824229'],
  鸡: ['#ffda72', '#eb5538'], 狗: ['#edb572', '#9b532e'], 猪: ['#ffc5bd', '#e9858a']
}

function fleece(body, animal, coat, trim) {
  if (animal !== '羊') {
    oval(body, coat, [0, 0, -.06], [.3, .279, .402], matte, 20)
    oval(body, pearl, [0, -.064, .008], [.275, .225, .362], matte, 16)
    for (const side of sides) {
      if (animal === '虎' || animal === '龙' || animal === '蛇') {
        for (const depth of [-.26, -.1, .061]) {
          const span = sqrt(1 - ((depth + .06) / .402) ** 2)
          cord(body, trim, [[0, .277 * span, depth], [.17 * side * span, .23 * span, depth],
            [.274 * side * span, .112 * span, depth], [.3 * side * span, .013, depth + .036]],
          amount => .028 * (1 - amount ** 2), satin, 9)
        }
      } else if (animal === '牛' || animal === '狗' || animal === '马') {
        oval(body, trim, [side * .224, .069, -.19], [.072, .112, .134], matte, 12).rotation.z = side * .25
        oval(body, trim, [side * .164, .201, -.115], [.091, .051, .097], matte, 10).rotation.z = -side * .54
      } else if (animal === '鸡') {
        oval(body, '#ffefad', [side * .268, .024, -.066], [.075, .134, .194], matte, 14).rotation.x = .39
      }
    }
    return spiritTail(joint(body, 'tail', 0, .084, -.413), animal, coat, trim)
  }
  oval(body, '#ede0c5', [0, 0, -.06], [.27, .246, .358], matte, 16)
  for (let layer = 0; layer < 4; layer++) {
    const count = [11, 14, 11, 6][layer]
    const angle = [-.61, .08, .748, 1.27][layer]
    for (let index = 0; index < count; index++) {
      const phase = tau * (index + .46 * layer) / count
      const size = .096 + .011 * sin(index * 2.1 + layer)
      const left = .212 * sin(phase) * cos(angle)
      const height = .194 * sin(angle) + .014 * cos(phase * 5)
      const depth = .313 * cos(phase) * cos(angle) - .06
      oval(body, wool[(index + layer) % 4], [left, height, depth], [size, size, size * 1.13], matte, 8)
      if (layer === 1 && (index === 3 || index === 10 || index === 7)) {
        curl(body, [left + sin(phase) * size * .94, height, depth + cos(phase) * size * 1.02], .034, phase)
      }
    }
  }
  const tail = joint(body, 'tail', 0, .084, -.413)
  oval(tail, pearl, [0, .01, -.057], [.091, .107, .094])
  for (const side of sides) oval(tail, wool[1], [.044 * side, .038, -.078], [.053, .059, .062], matte, 8)
  return tail
}

function spiritTail(tail, animal, coat, trim) {
  if ('鼠猴猪狗蛇龙'.includes(animal)) {
    const small = animal === '猪'
    const span = small ? .069 : .13
    const path = [[0, 0, .043], [0, .008, -.041]]
    for (let step = 0; step <= 14; step++) {
      const angle = step * .46
      const radius = span * (1 - step / 20)
      path.push([radius * sin(angle), span - radius * cos(angle), -.092 - step * .007])
    }
    const thickness = { 鼠: .016, 猴: .036, 猪: .019, 狗: .066, 蛇: .093, 龙: .054 }[animal]
    cord(tail, animal === '鼠' ? '#f59c9a' : coat, path, amount => thickness * (1 - .77 * amount ** 2), matte, 22, 7)
    if (animal === '狗' || animal === '龙') oval(tail, animal === '狗' ? pearl : gold, path.at(-1), [.032, .047, .03], satin)
  } else if (animal === '马' || animal === '鸡') {
    for (const side of [-1, 0, 1]) {
      const flight = animal === '鸡' ? 1 : -1
      cord(tail, animal === '鸡' ? [teal, rouge, gold][side + 1] : trim,
        [[0, 0, .02], [.044 * side, .06, -.088], [.077 * side, .11 * flight, -.164],
          [.114 * side, (.24 - .063 * Math.abs(side)) * flight, -.208]],
        amount => .06 * sin(PI * amount) ** .55, satin, 10, 7)
    }
  } else if (animal === '兔') {
    oval(tail, pearl, [0, 0, -.057], [.106, .11, .101], matte, 12)
  } else {
    cord(tail, coat, [[0, 0, .02], [.064, -.045, -.1], [.13, -.168, -.13],
      [.208, -.182, -.14]], animal === '虎' ? .035 : .019, matte, 10, 7)
    oval(tail, trim, [.213, -.18, -.14], [.06, .039, .041], matte, 10).rotation.z = .38
  }
  return tail
}

function spiritEar(ear, head, side, animal, coat, trim, male) {
  if (animal === '羊') {
    oval(ear, '#ffe7c1', [side * .092, -.008, -.007], [.134, .066, .061], matte, 12)
    oval(ear, '#f79b95', [side * .11, -.012, .025], [.101, .043, .038], satin, 12)
    horn(head, side, [.203, .19, .048], male ? .11 : .077, male ? .038 : .027, false)
  } else if ('鼠猴虎'.includes(animal)) {
    const span = animal === '鼠' ? .146 : .087
    const rise = animal === '猴' ? -.01 : .105
    oval(ear, animal === '虎' ? trim : coat, [side * .028, rise, 0], [span, span, .055], matte, 16)
    oval(ear, animal === '虎' ? pearl : '#ffabb0', [side * .028, rise, .033], [span * .72, span * .73, .03], satin, 12)
  } else if (animal === '兔' || animal === '马') {
    ear.position.x = .101 * side
    const length = animal === '兔' ? .262 : .11
    oval(ear, coat, [0, length, 0], [.077, length, .057], matte, 16)
    oval(ear, '#ffaca3', [0, length, .036], [.043, length * .79, .031], satin, 12)
  } else if (animal === '鸡' || animal === '蛇') {
    ear.position.set(side * .056, .173, -.016)
    oval(ear, animal === '鸡' ? trim : gold, [0, .046, 0], [.047, .084, .044], satin).rotation.z = -side * .48
    if (side === 1) oval(head, trim, [0, .24, -.017], [.049, .102, .061], satin, 12)
  } else if (animal === '猪' || animal === '狗') {
    const dog = animal === '狗'
    oval(ear, trim, [side * .051, dog ? -.077 : .071, 0],
      [.086, dog ? .16 : .106, .064], matte, 14).rotation.z = side * (dog ? .19 : -.35)
    if (!dog) oval(ear, '#ffaaa8', [side * .051, .075, .043], [.052, .067, .028], satin).rotation.z = -side * .35
  } else {
    oval(ear, trim, [side * .066, .011, 0], [.11, .052, .048], matte, 12)
    oval(ear, peach, [side * .064, .013, .03], [.071, .029, .024], satin)
    const dragon = animal === '龙'
    cord(head, gold, [[side * .103, .134, -.038], [side * .17, .218, -.048],
      [side * .197, dragon ? .341 : .271, -.078]], amount => .046 * (1 - amount ** 1.8), metal, 9, 7)
    if (dragon) {
      cord(head, gold, [[side * .172, .224, -.048], [side * .25, .29, -.076]],
        amount => .027 * (1 - amount), metal, 5)
      cord(head, thread, [[side * .048, -.069, .225], [side * .159, -.053, .22],
        [side * .275, -.092, .17], [side * .34, -.037, .138]], amount => .009 * (1 - .7 * amount), metal, 10)
    }
  }
}

function spiritFace(head, animal, coat, trim) {
  if(animal==='鼠')for(const side of sides)for(const rise of [-.034,.009]){
    cord(head,ink,[[side*.078,-.079,.219],[side*.26,rise-.051,.21]],.005,matte,4)
  }
  if(animal==='兔')for(const side of sides)oval(head,'#fffefa',[side*.019,-.108,.228],[.018,.029,.013])
  if (animal === '鸡') {
    oval(head, '#ff9235', [0, -.059, .208], [.066, .036, .052], satin)
    oval(head, '#eb722c', [0, -.085, .205], [.047, .019, .038], satin)
  } else if (animal === '猪' || animal === '牛' || animal === '马') {
    const pig = animal === '猪'
    oval(head, pig ? '#f68f94' : peach, [0, -.072, .204], [pig ? .084 : .104, .064, .045], satin, 14)
    for (const side of sides) oval(head, pig ? '#a94859' : trim, [side * .033, -.067, .247], [.012, .019, .007])
    if (animal === '马') {
      for (let index = 0; index < 4; index++) {
        oval(head, trim, [0, .193 - index * .021, .062 - index * .079], [.071, .099, .079], satin, 12)
      }
    }
  } else {
    oval(head, animal === '鼠' || animal === '兔' ? '#ef8080' : '#57303a', [0, -.058, .234], [.032, .02, .016], glass)
    cord(head, '#57303a', [[0, -.056, .236], [0, -.083, .232]], .005, matte, 3)
  }
  if (animal === '虎') {
    for (const side of sides) {
      for (const height of [-.014, -.078]) {
        cord(head, trim, [[side * .235, height, .028], [side * .211, height - .011, .093],
          [side * .165, height - .023, .151]], amount => .018 * (1 - amount), matte, 6)
      }
    }
    for (const height of [.087, .119, .151]) {
      cord(head, trim, [[-.065, height, .191 - (height - .087) * .82], [.065, height, .191 - (height - .087) * .82]], .009, matte, 4)
    }
    cord(head, trim, [[0, .086, .192], [0, .16, .134]], .009, matte, 4)
  }
  if (animal !== '羊' && animal !== '虎') {
    for (const side of sides) oval(head, coat, [side * .045, .165, .105], [.074, .068, .063], matte, 10)
  }
}

function lambHead(head, animal, coat, trim, male) {
  oval(head, coat, [0, 0, 0], [.24, .208, .208], matte, 20)
  if (animal === '猴') {
    for (const side of sides) oval(head, peach, [side * .079, -.012, .103], [.129, .137, .097], matte, 14)
  }
  const closeEyes = eyes(head, .103, .004, .188, .06, .35)
  const ears = []
  for (const side of sides) {
    const ear = joint(head, 'ear' + side, side * .191, .092, -.017)
    ears.push(ear)
    spiritEar(ear, head, side, animal, coat, trim, male)
    oval(head, '#f9a18c', [side * .155, -.056, .15], [.037, .018, .012], matte).rotation.y = side * .59
    if (male) {
      cord(head, '#754535', [[side * .077, .076, .184], [side * .105, .085, .17], [side * .136, .079, .155]],
        amount => .009 * sin(PI * amount), matte, 5)
    } else {
      cord(head, ink, [[side * .134, .031, .181], [side * .16, .052, .166]], .005, matte, 3)
    }
    if ('鸡猪牛马'.includes(animal)) continue
    oval(head, '#fff0d2', [side * .038, -.073, .194], [.073, .057, .042], matte, 12)
    cord(head, '#623838', [[0, -.08, .23], [side * .022, -.095, .233], [side * .045, -.081, .236]],
      .004, matte, 6)
    if (animal === '羊') for (let index = 0; index < 3; index++) {
      oval(head, wool[index], [side * (.19 - index * .023), .079 + index * .046, -.036 - .048 * index],
        [.074, .087, .093], matte)
    }
  }
  spiritFace(head, animal, coat, trim)
  if (male) {
    for (const side of sides) oval(head, '#257780', [side * .045, -.148, .163], [.052, .036, .021], silk).rotation.z = side * .23
    oval(head, gold, [0, -.148, .18], [.024, .025, .016], metal)
  } else {
    flower(head, [.167, .125, animal === '羊' ? .172 : .104], .034, '#ff6379')
    oval(head, jade, [.194, .063, .108], [.016, .031, .016], stone)
  }
  if (animal !== '羊') return { ears, closeEyes }
  for (let index = -2; index <= 2; index++) {
    const offset = Math.abs(index)
    oval(head, wool[offset], [.083 * index, .172 - .014 * offset, .116 - .018 * offset],
      [.088, .084, .102], matte, 12)
    oval(head, wool[offset + 1], [.075 * index, .198 - .016 * offset, -.014],
      [.089, .081, .092], matte, 10)
  }
  curl(head, [0, .17, .213], .035, 0)
  return { ears, closeEyes }
}

function chime(body) {
  cord(body, rouge, [[-.183, .087, .143], [-.181, -.034, .258], [-.113, -.091, .35],
    [0, -.099, .377], [.113, -.091, .35], [.181, -.034, .258], [.183, .087, .143]], .019, satin, 14)
  const bell = joint(body, 'bell', 0, -.095, .379)
  oval(bell, '#a96231', [0, -.014, 0], [.019, .026, .019], metal, 8)
  loft(bell, gold, [[-.092, 0, 0], [-.091, .055, .055], [-.075, .05, .05], [-.044, .04, .04],
    [-.029, .031, .031], [-.018, 0, 0]], metal, 12)
  band(bell, thread, -.083, .056, .056, .012, metal, 12)
  oval(bell, '#ac5e2e', [0, -.094, 0], [.019, .021, .019], metal, 8)
  return bell
}

export function makeLamb(gender = '公', animal = '羊') {
  const root = new T.Group()
  if (!Object.hasOwn(coats, animal)) animal = '羊'
  const male = gender !== '母'
  const [coat, trim] = coats[animal]
  root.name = '铃' + animal
  root.userData.animal = animal
  root.userData.gender = male ? '公' : '母'
  const body = joint(root, 'fleece', 0, .442)
  const tail = fleece(body, animal, coat, trim)
  const head = joint(body, 'head', 0, .14, .296)
  const { ears, closeEyes } = lambHead(head, animal, coat, trim, male)
  blessing(root, head, body)
  const bell = chime(body)
  const legs = []
  for (const side of sides) {
    for (const end of sides) {
      const leg = joint(root, 'leg' + side + '.' + end, side * .151, .307, end * .222 - .052)
      const hoof = joint(leg, 'hoof' + side + '.' + end, 0, -.247)
      oval(leg, animal === '羊' ? '#ebc69f' : coat, [0, -.126, 0], [.052, .135, .053])
      oval(leg, animal === '羊' ? pearl : coat, [0, -.051, 0], [.075, .11, .075], matte, 8)
      if ('牛马羊猪'.includes(animal)) {
        loft(hoof, '#49323a', [[-.06, 0, 0], [-.06, .055, .065, .008], [-.04, .06, .07, .007],
          [.008, .051, .053], [.023, .043, .046], [.027, 0, 0]], satin, 10)
        cord(hoof, '#251b27', [[0, -.058, .074], [0, -.037, .078], [0, -.013, .069]], .004, matte, 4)
      } else {
        oval(hoof, animal === '鸡' ? '#ff9539' : pearl, [0, -.01, .015], [.07, .05, .089], matte, 10)
      }
      legs.push({ leg, hoof, side, end })
    }
  }

  return bind(root, .86, .93, (time, action, progress) => {
    const rest = action === 'sit' ? ease(0, .84, progress) : 0
    const walk = action === 'walk' ? 1 : 0
    const phase = 10.9 * time
    const breath = sin(2.84 * time)
    body.position.y = .442 - .151 * rest + .004 * breath + .014 * walk * cos(2 * phase)
    body.rotation.z = .027 * walk * sin(phase)
    head.rotation.set(.055 + .075 * walk * sin(phase * 2) + .132 * rest + .025 * breath,
      .111 * sin(time * 1.63), .065 * sin(time * 2.13) - .118 * rest)
    closeEyes(max(blink(time + .72), rest))
    tail.rotation.x = .29 * sin(time * 4.6) + walk * .44 * sin(phase)
    bell.rotation.set(-.21 + .34 * walk * sin(phase) - rest * .41, 0, .13 * breath + .16 * walk * cos(phase))
    for (let index = 0; index < 2; index++) {
      const side = sides[index]
      ears[index].rotation.z = -side * (.315 + .094 * sin(time * 3.21 + side) + walk * .112 * cos(phase * 2))
    }
    for (const { leg, hoof, side, end } of legs) {
      const diagonal = side * end
      const pitch = .404 * diagonal * sin(phase) * walk - rest * (end > 0 ? 1.15 : .98)
      const lift = walk * .059 * max(0, diagonal * -cos(phase))
      leg.position.y = .06 + .247 * cos(pitch) + lift
      leg.rotation.x = pitch
      hoof.rotation.x = -pitch
    }
  })
}

const sea = '#136761', pine = '#104951', teal = '#34988a', mint = '#94e3c6'
const silver = '#e3e6d9', ash = '#91adab', snow = '#fff5dc', bronze = '#965027'

function tassel(bone, center, length, radius) {
  const [left, height, depth] = center
  const fringe = loft(bone, rouge, [[-length, 0, 0], [-length, radius, radius, 0, .65],
    [-length * .26, radius * .6, radius * .6], [0, .01, .01]], silk, 12)
  fringe.position.set(left, height, depth)
  oval(bone, gold, center, [radius * .55, radius * .76, radius * .55], metal)
  band(bone, thread, 0, radius * .68, radius * .68, length * .067).position.set(left, height - length * .27, depth)
}

function robe(skirt) {
  const ripples = .021
  const rows = [[.087, 0, 0], [.09, .927, .68, -.045, .56], [.17, .917, .681, -.04, .65],
    [.5, .855, .638, -.03, .92], [.86, .764, .576, -.019, 1], [1.27, .62, .469],
    [1.53, .49, .396], [1.74, .433, .376]]
  loft(skirt, sea, rows, silk, 48, ripples)
  loft(skirt, pine, [[.096, .94, .694, -.044], [.177, .932, .697, -.04],
    [.23, .92, .69, -.038]], silk, 48, ripples)
  for (const height of [.113, .211, .261]) {
    const [width, , depth] = profilePoint(rows, PI / 2, height, .021)
    const front = profilePoint(rows, 0, height, .021)
    loft(skirt, height === .261 ? mint : gold, [
      [height - .009, width, front[2] - depth, depth], [height + .009, width, front[2] - depth, depth]
    ], height === .261 ? satin : metal, 48, ripples)

  }
  for (let index = 0; index < 18; index++) {
    const start = index * tau / 18
    const arch = [[-.178, .287], [-.09, .364], [0, .401], [.09, .364], [.178, .287]]
    stitch(skirt, rows, mint, arch.map(([across, up]) => [start + across, up]), .012, .009, ripples)
    stitch(skirt, rows, gold, arch.slice(1, 4).map(([across, up]) => [start + across, up - .045]), .008, .01, ripples)
  }
  for (const side of sides) {
    const seam = [[.23, 1.68], [.309, 1.26], [.37, .86], [.43, .51], [.48, .246]]
    stitch(skirt, rows, pine, seam.map(([angle, height]) => [side * angle, height]), .05, .003, ripples)
    stitch(skirt, rows, gold, seam.map(([angle, height]) => [side * angle, height]), .014, .051, ripples)
    for (const base of [0, PI]) {
      cloud(skirt, rows, base + side * .96, .742, side * .416, .242, thread, .016, ripples)
      cloud(skirt, rows, base + side * 1.27, 1.181, side * .309, .166, jade, .012, ripples)
      stitch(skirt, rows, mint, [[.38, .52], [.58, .597], [.94, .528], [1.3, .551], [1.55, .646]]
        .map(([angle, height]) => [base + side * angle, height]), .011, .008, ripples)
      for (const [angle, height, size] of [[.67, 1.074, .023], [.94, .981, .017], [1.27, .86, .024]]) {
        oval(skirt, thread, profilePoint(rows, base + side * angle, height, .009, ripples),
          [size, size, size], metal, 8)
      }
    }
    oval(skirt, '#302e38', [side * .318, .094, .364], [.213, .094, .292], satin, 16)
    oval(skirt, bronze, [side * .318, .044, .385], [.216, .041, .285], metal, 12)
  }
  loft(skirt, '#123947', [[1.506, .525, .424], [1.691, .476, .406]], silk, 28)
  for (const height of [1.52, 1.67]) {
    band(skirt, gold, height, height < 1.6 ? .532 : .49, height < 1.6 ? .428 : .416, .031, metal, 28)
  }
  oval(skirt, gold, [0, 1.59, .434], [.197, .138, .051], metal, 16)
  oval(skirt, jade, [0, 1.593, .471], [.149, .105, .039], stone, 16)
  flower(skirt, [0, 1.593, .515], .043, snow)
  for (const side of sides) {
    cord(skirt, '#b54339', [[side * .041, 1.516, .471], [side * .132, 1.345, .486],
      [0, 1.206, .525], [side * .098, 1.099, .545], [0, .978, .581]], .02, satin)
  }
  oval(skirt, gold, [0, 1.211, .543], [.077, .077, .039], metal)
  oval(skirt, jade, [0, 1.211, .582], [.05, .05, .023], stone)
  tassel(skirt, [0, .989, .604], .38, .081)
}

function mantle(chest) {
  const rows = [[-.028, .439, .363], [.127, .485, .413], [.428, .546, .433],
    [.673, .594, .392], [.807, .466, .34], [.943, .279, .258], [.981, 0, 0]]
  loft(chest, teal, rows, silk, 28)
  for (const side of sides) {
    const lapel = [[.69, .872], [.57, .757], [.318, .576], [0, .408]]
    if (side < 0) lapel.push([-.33, .241], [-.499, .095], [-.571, -.006])
    const path = lapel.map(([angle, height]) => [side * angle, height])
    stitch(chest, rows, pine, path, .089, side < 0 ? .016 : -.018)
    stitch(chest, rows, gold, path.map(([angle, height]) => [angle + side * .131, height - .036]), .017, .064)
    stitch(chest, rows, pearl, path.map(([angle, height]) => [angle - side * .064, height + .042]), .031, .092)
    cloud(chest, rows, side * .797, .286, side * .291, .142, thread, .011)
    cloud(chest, rows, PI + side * .57, .43, side * .56, .23, mint, .017)
    oval(chest, pine, [side * .528, .684, 0], [.259, .146, .334], silk, 16).rotation.z = -side * .31
    oval(chest, gold, [side * .467, .691, .257], [.096, .102, .065], metal, 12)
    oval(chest, jade, [side * .467, .691, .295], [.066, .076, .048], stone)
  }
}

function godSleeve(chest, side) {
  const sleeve = joint(chest, 'sleeve' + side, side * .501, .658, 0)
  const hand = joint(sleeve, 'hand' + side, 0, -.982)
  const rows = [[-.877, .188, .196], [-.873, .321, .457, -.201, .68],
    [-.788, .314, .444, -.186, .76], [-.559, .299, .392, -.138, .94],
    [-.276, .273, .302, -.052], [-.034, .229, .212], [.1, .147, .135], [.14, 0, 0]]
  loft(sleeve, sea, rows, silk, 22)
  loft(sleeve, pine, [[-.886, .163, .152], [-.882, .331, .468, -.201],
    [-.738, .323, .451, -.185]], silk, 22)
  for (const height of [-.87, -.751]) {
    band(sleeve, gold, height, .334, .472, .025, metal, 22).position.z = height < -.8 ? -.201 : -.184
  }
  for (const angle of [-1.08, 1.08, PI]) {
    cloud(sleeve, rows, angle, -.54, side * .674, .186, mint, .013)
  }
  oval(sleeve, pearl, [0, -.856, 0], [.151, .143, .158], silk, 14)
  band(sleeve, gold, -.93, .135, .145, .024, metal)
  const skin = '#e7ac79'
  if (side === 1) {
    oval(hand, skin, [.042, 0, .026], [.14, .119, .113], matte, 14)
    for (let index = 0; index < 4; index++) {
      oval(hand, '#f1bc8b', [.147 - .048 * index, -.028, .106],
        [.035, .076 - index * .004, .046], matte).rotation.z = -.16
    }
    oval(hand, skin, [.009, .054, .127], [.093, .048, .042]).rotation.z = -.27
  } else {
    oval(hand, skin, [-.032, 0, .078], [.136, .076, .155], matte, 14)
    for (let finger = 0; finger < 4; finger++) {
      const length = [.099, .12, .114, .087][finger]
      oval(hand, '#f2bd89', [.038 - .054 * finger, .026, .184 + length * .39],
        [.032, .04, length], matte).rotation.x = -.282
    }
    oval(hand, skin, [-.155, .062, .09], [.045, .055, .107]).rotation.z = .41
  }
  return { sleeve, hand, side }
}

function lantern(hand) {
  const lamp = joint(hand, 'lantern', .077, 0, .074)
  const rows = [[-1.017, 0, 0], [-1.011, .185, .185], [-.967, .258, .258],
    [-.864, .321, .321], [-.715, .342, .342], [-.563, .32, .32], [-.461, .26, .26],
    [-.414, .183, .183], [-.41, 0, 0]]
  for (const side of sides) {
    cord(lamp, gold, [[0, 0, 0], [side * .116, -.026, 0], [side * .183, -.137, 0],
      [side * .131, -.336, 0]], .016, metal, 12, 6)
  }
  loft(lamp, '#ee3520', rows, paper, 32)
  for (let index = 0; index < 8; index++) {
    const angle = (index + .5) * tau / 8
    cord(lamp, gold, rows.slice(1, -1).map(([height]) => profilePoint(rows, angle, height, .002)), .009, metal, 13)
  }
  for (const height of [-1.025, -.401]) {
    const direction = height < -.8 ? -1 : 1
    band(lamp, bronze, height, .202, .202, .084, metal, 20)
    band(lamp, thread, height - direction * .031, .219, .219, .022, metal, 20)
    oval(lamp, gold, [0, height + direction * .038, 0], [.197, .04, .197], metal, 16)
  }
  const seal = [
    [[-.188, -.525], [.188, -.525]], [[.043, -.525], [.043, -.672], [-.048, -.659]],
    [[-.163, -.754], [.163, -.754]], [[-.221, -.799], [.221, -.799]],
    [[0, -.708], [0, -.915]], [[-.206, -.889], [0, -.806], [.206, -.889]]
  ]
  for (const stroke of seal) stitch(lamp, rows, thread, stroke, .011, .012)
  oval(lamp, jade, [0, -1.117, 0], [.057, .064, .057], stone)
  tassel(lamp, [0, -1.2, 0], .319, .071)
  return lamp
}

function coronet(head) {
  const cap = [[.279, .441, .402, -.046], [.36, .448, .397, -.049],
    [.461, .383, .345, -.073], [.527, .276, .284, -.083],
    [.79, .208, .222, -.096], [.865, .124, .161, -.108], [.886, 0, 0, -.108]]
  loft(head, pine, cap, silk, 28)
  for (const [height, width, depth, thickness, center] of [
    [.286, .45, .406, .047, -.044], [.409, .427, .384, .033, -.058],
    [.532, .291, .296, .037, -.083], [.791, .227, .238, .046, -.096]
  ]) {
    band(head, gold, height, width, depth, thickness, metal, 24).position.z = center
  }
  for (const side of sides) {
    horn(head, side, [.565, .606, -.058], .424, .135, true)
    const crest = [[0, .827], [.418, .701], [.574, .575], [.314, .47], [0, .433]]
    stitch(head, cap, gold, crest.map(([angle, height]) => [side * angle, height]), .023, .01)
    cloud(head, cap, side * .695, .356, side * .388, .084, thread, .012)
    oval(head, gold, [side * .415, .343, .106], [.088, .094, .082], metal)
    oval(head, jade, [side * .415, .343, .163], [.055, .061, .046], stone)
    cord(head, gold, [[side * .426, .327, .147], [side * .506, .205, .114],
      [side * .53, .021, .078], [side * .54, -.136, .109]], .012, metal, 9)
    for (let bead = 0; bead < 3; bead++) {
      oval(head, bead === 2 ? jade : thread, [side * .54, -.132 - bead * .073, .11],
        [.032, .042, .032], bead === 2 ? stone : metal)
    }
  }
  oval(head, gold, [0, .392, .337], [.121, .168, .047], metal, 16)
  oval(head, '#ce3e2a', [0, .387, .373], [.084, .117, .03], glass, 14)
  oval(head, thread, [-.021, .424, .4], [.017, .026, .009], gleam, 8)
  oval(head, jade, [0, .879, -.107], [.093, .107, .093], stone, 12)
}

function whiskers(head) {
  const beard = joint(head, 'beard', 0, -.245, .301)
  cord(beard, silver, [[0, -.031, -.026], [0, -.207, .083], [0, -.445, .168], [.036, -.786, .249]],
    amount => .225 * (1 - amount ** 1.48) * (.33 + .67 * ease(0, .219, amount)), matte, 15, 12)
  for (const side of sides) {
    cord(beard, ash, [[side * .315, .078, -.124], [side * .272, -.142, -.014],
      [side * .223, -.353, .099], [side * .102, -.634, .194]],
      amount => .106 * (1 - amount ** 1.87), matte, 14, 8)
    cord(beard, silver, [[side * .309, .066, -.104], [side * .25, -.116, .05],
      [side * .193, -.323, .169], [side * .062, -.555, .249]],
      amount => .093 * (1 - amount ** 1.64), matte, 13, 8)
    cord(beard, snow, [[side * .114, -.092, .173], [side * .106, -.231, .262],
      [side * .08, -.408, .291], [side * .016, -.654, .292]],
      amount => .036 * sin(PI * amount), matte, 12, 7)
    cord(head, snow, [[side * .007, -.136, .431], [side * .099, -.166, .449],
      [side * .215, -.227, .402], [side * .321, -.212, .327], [side * .384, -.158, .266]],
      amount => .074 * (1 - amount ** 1.82) * (.49 + .51 * ease(0, .155, amount)), matte, 14, 9)
  }
  return beard
}

function guardianFace(chest) {
  const neck = joint(chest, 'neck', 0, .935, .01)
  const head = joint(neck, 'face', 0, .456, 0)
  oval(head, '#e9b486', [0, 0, 0], [.463, .504, .422], matte, 28)
  oval(head, '#749699', [0, .06, -.143], [.482, .521, .411], satin, 24)
  const closeEyes = eyes(head, .167, .01, .395, .073, .37)
  for (const side of sides) {
    oval(head, '#e7a774', [side * .443, -.069, 0], [.083, .144, .086], matte, 12)
    oval(head, '#d7825c', [side * .462, -.065, .066], [.038, .066, .021])
    oval(head, '#ef9a77', [side * .257, -.083, .342], [.074, .035, .017]).rotation.y = side * .63
    cord(head, '#643531', [[side * .093, .027, .413], [side * .159, .064, .403],
      [side * .22, .051, .371], [side * .285, .023, .332]],
      amount => .016 * sin(PI * amount), matte, 10)
    cord(head, '#87503f', [[side * .208, -.052, .374], [side * .245, -.03, .355], [side * .269, -.026, .342]],
      amount => .007 * sin(PI * amount), matte, 7)
    cord(head, snow, [[side * .061, .153, .412], [side * .127, .178, .393], [side * .228, .148, .35],
      [side * .311, .118, .302], [side * .386, .162, .21]],
      amount => .045 * (1 - amount) ** .6 * (.21 + .79 * ease(0, .19, amount)), matte, 13, 8)
    cord(head, silver, [[side * .32, .291, .143], [side * .393, .162, .163],
      [side * .405, -.034, .153], [side * .391, -.217, .158], [side * .282, -.402, .263]],
      amount => .088 * (1 - amount ** 2.91), matte, 14, 9)
    cord(head, ash, [[side * .398, .224, -.155], [side * .449, .008, -.196],
      [side * .394, -.328, -.239], [side * .321, -.591, -.213]],
      amount => .098 * (1 - amount ** 2.1), matte, 12, 8)
    cord(head, silver, [[side * .267, .304, -.359], [side * .324, .047, -.425],
      [side * .262, -.281, -.407], [side * .113, -.522, -.364]],
      amount => .072 * (1 - amount ** 1.96), matte, 13, 7)
  }
  oval(head, '#eaa372', [0, -.064, .407], [.073, .087, .064], matte, 14)
  cord(head, '#79362d', [[-.095, -.195, .407], [0, -.232, .417], [.095, -.195, .407]],
    .013, matte, 10)
  oval(head, rouge, [0, .186, .394], [.02, .044, .012], satin)
  coronet(head)
  const beard = whiskers(head)
  return { neck, closeEyes, beard }
}

export function makeGuardian() {
  const root = new T.Group()
  root.name = '丁未·提灯守护神'
  const skirt = joint(root, 'skirt')
  const chest = joint(skirt, 'waist', 0, 1.67)
  robe(skirt)
  mantle(chest)
  const { neck, closeEyes, beard } = guardianFace(chest)
  const arms = sides.map(side => godSleeve(chest, side))
  const lamp = lantern(arms[1].hand)
  const orientation = new T.Quaternion()

  return bind(root, 4.1, 2.68, (time, action, progress) => {
    const welcome = action === 'welcome' ? pulse(progress, 0, .4, .64, 1) : 0
    const nod = action === 'welcome' ? pulse(progress, .06, .35, .44, .77) : 0
    const breath = sin(time * 1.82)
    chest.rotation.x = .008 * breath + .073 * nod
    neck.rotation.set(.048 + .13 * nod - .029 * welcome, .036 * sin(time * 1.21) - .064 * welcome, -.021 * welcome)
    beard.rotation.x = -.019 * breath - .127 * nod
    closeEyes(max(blink(time + 1.81), nod * .57))
    for (const { sleeve, hand, side } of arms) {
      const carries = side === 1
      const pitch = carries ? -1.194 - .324 * welcome : -1.013 - .419 * welcome
      const reach = carries ? .833 - .063 * welcome : -.463 - .477 * welcome
      sleeve.rotation.set(pitch - .015 * breath, reach, 0, 'YXZ')
      orientation.multiplyQuaternions(chest.quaternion, sleeve.quaternion).invert()
      hand.rotation.set(carries ? 0 : .29 - .54 * welcome, carries ? 0 : -.514 - .164 * welcome, 0)
      hand.quaternion.premultiply(orientation)
    }
    lamp.rotation.set(.042 * sin(time * 2.42) + .097 * (welcome - nod), -.119 * welcome,
      .034 * sin(time * 2.12) + .073 * (welcome - nod))
  })
}
