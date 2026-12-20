import * as Three from './three.module.js'
import { makeGuest } from './characters.js'
import { pulses } from './pulse-data.js'

const { PI, sin, cos, max, min, sqrt } = Math
const { smoothstep, lerp, clamp } = Three.MathUtils
const turn = 2 * PI
const sides = [-1, 1]
const front = .96, rear = 1.68, soloScale = 1.18, cushion = .114
const gold = 0xf5b451, gleam = 0xffe7a1, jade = 0x34bcaa, cream = 0xfff2cd
const red = 0xd63534, lacquer = 0x8f2324, wood = 0x57202b, ebony = 0x331e30
const cube = new Three.BoxGeometry()
const post = new Three.CylinderGeometry(1, 1, 1, 16)
const pearl = new Three.SphereGeometry(1, 8, 5)
const wire = new Three.CylinderGeometry(1, 1, 1, 5)
const up = new Three.Vector3(0, 1, 0)
const down = new Three.Vector3(0, -1, 0)

function batch() {
  const positions = [], normals = [], colors = [], indices = []
  const local = new Three.Object3D(), origin = new Three.Matrix4(), matrix = new Three.Matrix4()
  const normal = new Three.Matrix3(), point = new Three.Vector3(), tint = new Three.Color()
  function place(left, level, depth, scale = 1) {
    origin.makeScale(scale, scale, scale).setPosition(left, level, depth)
  }
  function append(shape, color) {
    local.updateMatrix()
    matrix.multiplyMatrices(origin, local.matrix)
    normal.getNormalMatrix(matrix)
    tint.set(color)
    const base = positions.length / 3
    const attributes = shape.attributes
    for (let vertex = 0; vertex < attributes.position.count; vertex++) {
      point.fromBufferAttribute(attributes.position, vertex).applyMatrix4(matrix)
      positions.push(point.x, point.y, point.z)
      point.fromBufferAttribute(attributes.normal, vertex).applyNormalMatrix(normal)
      normals.push(point.x, point.y, point.z)
      colors.push(tint.r, tint.g, tint.b)
    }
    for (const index of shape.index.array) indices.push(base + index)
  }
  function part(shape, color, left, level, depth, span, rise, length, roll = 0) {
    local.position.set(left, level, depth)
    local.scale.set(span, rise, length)
    local.rotation.set(0, 0, roll)
    append(shape, color)
  }
  function line(color, start, end, radius) {
    local.position.fromArray(start)
    point.fromArray(end).sub(local.position)
    local.position.addScaledVector(point, .5)
    local.scale.set(radius, point.length(), radius)
    local.quaternion.setFromUnitVectors(up, point.normalize())
    append(wire, color)
  }
  function finish() {
    const geometry = new Three.BufferGeometry()
    geometry.setIndex(indices)
    geometry.setAttribute('position', new Three.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new Three.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('color', new Three.Float32BufferAttribute(colors, 3))
    return geometry
  }
  return { place, part, line, finish }
}

function zither(parts) {
  const { part, line } = parts
  parts.place(0, front, 2.72)
  part(post, lacquer, 0, .047, 0, .565, .094, .475)
  part(post, gold, 0, .085, 0, .574, .014, .484)
  part(post, red, 0, .103, 0, .559, .022, .47)
  parts.place(0, front + cushion, 2.72, soloScale)
  for (const side of sides) {
    part(cube, wood, side * .64, .042 - cushion / soloScale, .429, .175, .075, .309)
    part(cube, lacquer, side * .64, .085, .429, .102, .29, .219)
    part(cube, gold, side * .64, .105, .429, .112, .02, .227)
    part(cube, jade, side * .64, .042, .543, .06, .06, .009, PI / 4)
    line(lacquer, [side * .64, .062, .453], [side * .477, .182, .453], .028)
  }
  part(cube, lacquer, 0, .197, .432, 1.636, .085, .33)
  part(cube, gold, 0, .209, .599, 1.627, .013, .01)
  part(cube, ebony, 0, .267, .427, 1.566, .062, .259)
  for (const side of sides) {
    part(cube, wood, side * .757, .268, .427, .119, .073, .277)
    part(cube, gold, side * .696, .301, .427, .021, .042, .247)
    part(cube, gold, side * .799, .27, .427, .012, .088, .29)
    for (let mark = 0; mark < 3; mark++) {
      part(pearl, mark === 1 ? jade : gleam, side * (.066 + mark * .069), .169, .599,
        .017, .024, .01, side * (.4 + mark * .29))
    }
    line(gold, [side * .758, .176, .553], [side * .758, .071, .553], .006)
    part(pearl, jade, side * .758, .067, .553, .022, .026, .022)
    part(post, red, side * .758, .004, .553, .017, .092, .017)
  }
  for (let string = -3; string <= 3; string++) {
    const depth = .425 + .029 * string
    part(cube, cream, 0, .324, depth, 1.422, .004, .005)
    part(pearl, gleam, .74, .308, depth, .009, .012, .009)
  }
  for (let mark = -6; mark <= 6; mark++) {
    part(pearl, cream, mark * .097, .277, .557, .011, .011, .006)
  }
}

function drum(parts, side) {
  const { part, line } = parts
  parts.place(side * 7.8, rear, .625)
  for (const support of sides) {
    for (const end of sides) {
      line(wood, [support * .263, .028, end * .204], [support * .128, .282, end * .103], .045)
      part(post, gold, support * .263, .027, end * .204, .063, .038, .063)
    }
  }
  part(post, ebony, 0, .171, 0, .344, .071, .344)
  const shell = new Three.LatheGeometry([new Three.Vector2(.33, .212), new Three.Vector2(.354, .308),
    new Three.Vector2(.365, .405), new Three.Vector2(.354, .503), new Three.Vector2(.33, .593)], 24)
  part(shell, red, 0, 0, 0, 1, 1, 1)
  for (const level of [.221, .578]) {
    part(post, wood, 0, level, 0, .352, .061, .352)
    part(post, gold, 0, level, 0, .355, .017, .355)
  }
  part(post, cream, 0, .617, 0, .34, .026, .34)
  part(post, 0xf4cf8e, 0, .631, 0, .27, .003, .27)
  for (let index = 0; index < 16; index++) {
    const angle = index * turn / 16
    for (const level of [.258, .539]) {
      part(pearl, gleam, .342 * sin(angle), level, .342 * cos(angle), .018, .018, .018)
    }
    const next = angle + turn / 16
    const level = index % 2 ? .51 : .298
    line(gold, [.375 * sin(angle), level, .375 * cos(angle)],
      [.375 * sin(next), .808 - level, .375 * cos(next)], .012)
  }
  part(cube, gold, 0, .402, .375, .146, .146, .016, PI / 4)
  part(cube, jade, 0, .402, .386, .104, .104, .013, PI / 4)
  part(pearl, gleam, 0, .402, .397, .03, .03, .012)
}

function mallet() {
  const { line, part, finish } = batch()
  line(wood, [0, 0, -.091], [0, 0, .347], .018)
  line(gold, [0, 0, .246], [0, 0, .301], .023)
  part(pearl, red, 0, 0, .345, .055, .055, .061)
  part(pearl, gleam, 0, 0, -.087, .022, .022, .022)
  return finish()
}

function lantern() {
  const { line, part, finish } = batch()
  part(post, wood, 0, .103, 0, .016, .408, .016)
  part(post, gold, 0, .18, 0, .024, .045, .024)
  for (const side of sides) {
    part(post, red, 0, .462 + side * .177, 0, .113, .044, .113)
    part(post, gleam, 0, .462 + side * .197, 0, .119, .014, .119)
    part(post, gold, side * .108, .226, 0, .009, .134, .009)
    part(post, red, side * .108, .132, 0, .019, .104, .019)
  }
  part(pearl, gold, 0, .687, 0, .036, .046, .036)
  const profile = [[.294, .096], [.355, .162], [.455, .186], [.553, .162], [.63, .096]]
  for (let row = 1; row < profile.length; row++) {
    const [bottom, foot] = profile[row - 1], [top, crown] = profile[row]
    const paper = new Three.CylinderGeometry(crown, foot, top - bottom, 12, 1, true)
    part(paper, [0, 0xff8e45, 0xffcb72, 0xffefab, 0xff983f][row], 0, (bottom + top) / 2, 0, 1, 1, 1)
    for (let rib = 0; rib < 12; rib++) {
      const angle = rib * turn / 12
      line(0xd34428, [foot * sin(angle), bottom, foot * cos(angle)],
        [crown * sin(angle), top, crown * cos(angle)], .005)
    }
  }
  part(cube, red, 0, .46, .185, .088, .088, .012, PI / 4)
  part(pearl, gleam, 0, .46, .195, .022, .031, .009)
  return finish()
}

function fan(base, edge) {
  const { part, line, finish } = batch()
  const folds = 20
  const radii = [.166, .204, .392, .405, .557, .592, .606]
  const bands = [gold, edge, gleam, base, edge, gold]
  const sector = 2.08 / folds
  for (let fold = 0; fold < folds; fold++) {
    const angle = (fold - folds / 2) * sector
    for (let row = 0; row < bands.length; row++) {
      const panel = new Three.RingGeometry(radii[row], radii[row + 1], 3, 1, PI / 2 - angle - sector, sector)
      const vertices = panel.attributes.position
      for (let vertex = 0; vertex < vertices.count; vertex++) {
        const ridge = (vertex % 4) / 3
        vertices.setZ(vertex, .038 * radii[vertex < 4 ? row : row + 1] * (fold % 2 ? ridge : 1 - ridge))
      }
      panel.computeVertexNormals()
      part(panel, new Three.Color(bands[row]).multiplyScalar(fold % 2 ? .78 : 1), 0, 0, 0, 1, 1, 1)
    }
    if (fold % 2 === 0) {
      line(gold, [0, 0, 0], [.572 * sin(angle), .572 * cos(angle), .022], .006)
      const center = angle + sector
      part(pearl, cream, .479 * sin(center), .479 * cos(center), .019, .019, .037, .009, -center)
    }
  }
  line(gold, [0, 0, 0], [.6 * sin(1.04), .6 * cos(1.04), .022], .008)
  part(pearl, gold, 0, 0, 0, .046, .046, .032)
  part(pearl, jade, 0, 0, .032, .029, .029, .014)
  line(red, [0, 0, 0], [0, -.05, .035], .009)
  part(post, red, 0, -.071, .035, .019, .048, .019)
  part(pearl, gold, 0, -.049, .035, .02, .019, .02)
  return finish()
}

function groundShadows(root, count) {
  const disc = new Three.RingGeometry(0, 1, 24, 4).rotateX(-PI / 2)
  const colors = []
  for (let vertex = 0; vertex < disc.attributes.position.count; vertex++) {
    const radius = Math.floor(vertex / 25) / 4
    colors.push(.026, .009, .016, .37 * (1 - radius * radius) ** 2)
  }
  disc.setAttribute('color', new Three.Float32BufferAttribute(colors, 4))
  const shades = new Three.InstancedMesh(disc, new Three.MeshBasicMaterial({
    transparent: true, vertexColors: true, depthWrite: false
  }), count)
  shades.name = '十三人 · 台面淡影'
  shades.instanceMatrix.setUsage(Three.DynamicDrawUsage)
  root.add(shades)
  const matrix = new Three.Matrix4()
  return actors => {
    for (let index = 0; index < actors.length; index++) {
      const { guest, floor, role } = actors[index]
      const { position } = guest
      const radius = role === 'solo' ? .85 : .6 - (position.y - floor) * .62
      matrix.makeScale(radius, 1, radius * .69).setPosition(position.x, floor + .012, position.z)
      shades.setMatrixAt(index, matrix)
    }
    shades.instanceMatrix.needsUpdate = true
  }
}

function cast(root, role, animal, name, nayin, gender, left, depth, rank, size) {
  const guest = makeGuest(animal, undefined, { day: { name, nayin }, gender })
  const floor = role === 'fan' || role === 'solo' ? front : rear
  guest.position.set(left, floor + (role === 'solo' ? cushion : 0), depth)
  guest.scale.setScalar(size)
  guest.userData.role = role
  guest.userData.seal(role === 'solo')
  root.add(guest)
  const bone = label => guest.getObjectByName(label)
  const { width, height } = guest.userData.dress
  const arms = sides.map(side => ({
    side, upper: bone('sleeve' + side), elbow: bone('cuff' + side), hand: bone('hand' + side),
    shoulder: new Three.Vector3(side * .226 * width, .357 * height, 0)
  }))
  return {
    role, guest, left, depth, floor, rank, side: Math.sign(left), arms,
    waist: bone('waist'), neck: bone('neck'), eyes: sides.map(side => bone('eye' + side))
  }
}

const aim = new Three.Vector3(), bend = new Three.Vector3()

function reach(actor, arm, left, level, depth, pitch) {
  const { upper, elbow, hand, shoulder, side } = arm
  upper.position.copy(shoulder).applyQuaternion(actor.waist.quaternion).add(actor.waist.position)
  aim.set(left, level, depth).sub(upper.position)
  const distance = clamp(aim.length(), .04, .4199)
  aim.normalize()
  const along = (.22 ** 2 - .2 ** 2 + distance ** 2) / (2 * distance)
  bend.set(side * .9, -.83, -.62)
  bend.addScaledVector(aim, -bend.dot(aim)).normalize()
  elbow.position.copy(upper.position).addScaledVector(aim, along)
    .addScaledVector(bend, sqrt(max(0, .22 ** 2 - along ** 2)))
  hand.position.copy(upper.position).addScaledVector(aim, distance)
  upper.quaternion.setFromUnitVectors(down, aim.subVectors(elbow.position, upper.position).normalize())
  elbow.quaternion.setFromUnitVectors(down, aim.subVectors(hand.position, elbow.position).normalize())
  if (pitch === undefined) hand.quaternion.copy(elbow.quaternion)
  else hand.rotation.set(pitch, 0, 0)
}

function playStrings(actor, music) {
  const { time, beat, drive, accent, motion, bow, finish, live } = music
  const { guest, neck, waist, arms, eyes } = actor
  guest.userData.expression(!live ? 'idle' : bow > .1 ? 'peace' : finish > .8 ? 'moved' : 'joy')
  guest.userData.pose(time, 'sit', 1)
  const glance = motion * (.5 + .5 * cos(beat / 8)) ** 3
  if (guest.userData.mood !== 'peace') {
    for (const eye of eyes) eye.scale.y = .09 + .78 * max(glance, finish)
  }
  waist.rotation.x += .033 * accent + .13 * bow
  neck.rotation.x += .11 + .084 * drive * cos(beat) - .19 * glance + .21 * bow
  neck.rotation.y = .23 * motion * sin(beat / 8)
  neck.rotation.z += .075 * drive * sin(beat / 4)
  for (const arm of arms) {
    const { side } = arm
    const stroke = side > 0 ? beat : beat * .5 + PI
    const lift = (.5 - .5 * cos(stroke)) * drive
    const slide = side > 0 ? .046 * sin(beat / 2) : .097 * sin(beat / 4)
    reach(actor, arm, side * (.219 + slide * motion), .422 + .078 * lift + .033 * finish,
      .357 + .037 * sin(stroke) * drive - .028 * bow, -.69 - .17 * lift)
  }
}

function playDrum(actor, music) {
  const { time, beat, drive, accent, motion, bow, finish, live, lead } = music
  const { guest, neck, waist, arms, side } = actor
  guest.userData.expression(!live ? 'idle' : bow > .16 ? 'peace' : drive > .68 ? 'festival' : 'joy')
  guest.userData.pose(time, 'idle')
  waist.rotation.x += .045 * accent + .12 * bow
  neck.rotation.x += .095 * drive * cos(beat) + .25 * bow
  neck.rotation.y -= side * (.12 + .19 * sin(beat / 4) * motion) * (1 - finish)
  neck.rotation.z += side * .13 * sin(beat / 2) * drive
  for (const arm of arms) {
    const phase = beat / 2 + (arm.side === side * lead ? 0 : PI)
    const rise = 1 - (.5 + .5 * cos(phase)) ** 5
    const lift = lerp(.28, rise * (.76 + .24 * drive), motion)
    const strike = .292 - 1.13 * lift
    reach(actor, arm, arm.side * (.176 + .104 * lift), .802 + .195 * lift,
      .265 - .037 * lift, -1.1)
    arm.stick.position.copy(arm.hand.position)
    arm.stick.position.y -= .015
    arm.stick.position.z += .03
    arm.stick.rotation.set(strike, arm.side * .52 * lift, 0, 'YXZ')
  }
}

function envelope(value, start, end, fade = .6) {
  return smoothstep(value, start, start + fade) * (1 - smoothstep(value, end - fade, end))
}

function dance(actor, music) {
  const { beat, count, drive, accent, motion, live, lead, bow, finish, last, variation, season } = music
  const { guest, side, rank, role, prop, arms, neck, waist, floor } = actor
  const isFan = role === 'fan'
  const direction = side * lead
  const order = season === 2 || season === 3 ? (isFan ? 2 : 1) - rank : rank
  const leader = season % 2 ? -direction : direction
  const phrase = Three.MathUtils.euclideanModulo(count, 32)
  const half = beat * .5
  const opening = envelope(phrase, 0, 8, 1)
  const wave = sin(beat / 4 - rank * .69)
  const answer = envelope(phrase, 8, 16) * leader * sin(beat / (season === 1 ? 2 : 4)) * (isFan ? 1 : -1)
  const call = max(0, answer), listen = max(0, -answer)
  const ripple = opening * sin(beat / 4 - order * .69)
  const spinStart = 16 + order * .84 + (leader < 0 ? 1.25 : 0) + (isFan ? 0 : 1.6)
  const spin = live && count >= 0 && count - phrase + spinStart + 3 < last - 7
    ? smoothstep(phrase, spinStart, spinStart + 2.8) : 0
  const tuck = sin(PI * spin)
  const leap = envelope(phrase, 23, 31.85, 1.1)
  const echo = season === 0 ? rank % 2 : season === 1 ? Number(side < 0) : season === 2 ? Number(isFan) : 0
  const skipping = max(0, -cos(half + echo * PI))
  const jump = live ? (leap * skipping ** 2 * .214 + call * .13 * (.5 - .5 * cos(beat)) + tuck * .072) * drive : 0
  const foot = half + (direction < 0 ? PI : 0) + variation * PI + .37 * ripple
  const bounce = (.105 + .053 * drive + .024 * accent) * motion * (1 - .42 * listen)
  guest.userData.pose(foot / 6.1, 'dance', bounce)
  const excited = call > .32 || leap > .25 || tuck > .3
  guest.userData.expression(!live ? 'idle' : bow > .12 ? 'peace' : excited && finish < .4 ? 'festival' : 'joy')
  const sway = sin(foot) * drive
  const travel = .104 * sway + .132 * direction * ripple * motion + .117 * side * tuck
  guest.position.set(actor.left + travel, floor + jump,
    actor.depth + .096 * drive * cos(foot) + .14 * motion * (call - listen))
  guest.rotation.y = side * ((season < 2 ? turn : -turn) * spin - .32 * motion * (call + listen)) + .18 * sway
  waist.rotation.x += .36 * bow + .046 * accent + .088 * listen * motion
  neck.rotation.x += .067 * drive * cos(beat) + .18 * bow - .116 * call * motion
  neck.rotation.y -= side * motion * (.27 * listen + .14 * call)
  neck.rotation.z += side * motion * (.213 * listen - .14 * call + .091 * ripple)
  const swing = .5 + .5 * sin(half + rank * .84 + (isFan ? 0 : PI) + opening * season * .78)
  const flourish = clamp(.16 + .57 * swing + .43 * call - .23 * listen + .17 * ripple + .24 * leap, 0, 1)
  const lift = (.17 + flourish * drive + .19 * accent) * (1 - .62 * tuck) + .34 * finish - .26 * bow
  const handSide = rank === 2 ? -side : side
  const grip = arms[handSide > 0 ? 1 : 0]
  const free = arms[handSide > 0 ? 0 : 1]
  reach(actor, grip, handSide * (.542 + .031 * swing * motion), .695 + .346 * lift,
    (isFan ? .112 : .18) + .077 * call * motion, -.51)
  reach(actor, free, -handSide * (.37 + .19 * sway ** 2 - .13 * listen * motion),
    .574 + motion * (.34 * (1 - swing) + .217 * listen) + .24 * finish, .161 + .146 * listen * motion)
  prop.position.copy(grip.hand.position)
  prop.position.y -= .031
  prop.position.z += .033
  if (isFan) {
    prop.rotation.set(.133 * sway, .19 * wave * drive, -handSide * (1.68 - .53 * min(lift, 1.14) + .22 * bow))
    const spread = .36 + .27 * swing + .21 * call - .35 * listen
    prop.scale.x = clamp(.43 + spread * motion + .16 * accent - .54 * tuck - .21 * bow, .32, 1)
  } else {
    prop.rotation.set(.17 + .093 * sway, .154 * wave * drive, -side * (.54 + .096 * sway + .13 * call * motion))
  }
}

const fanCast = [
  ['兔', '丁卯', '炉中火', '女', '虎', '甲寅', '大溪水', '男', 0xff7280, 0xcf214a],
  ['猴', '甲申', '泉中水', '男', '羊', '丁未', '天河水', '女', 0x71ebcb, 0x088e95],
  ['鸡', '辛酉', '石榴木', '女', '马', '戊午', '天上火', '男', 0xffbd43, 0xf35425]
]
const lanternCast = [
  ['鼠', '戊子', '霹雳火', '男', '蛇', '乙巳', '覆灯火', '女'],
  ['猪', '癸亥', '大海水', '女', '狗', '甲戌', '山头火', '男']
]

export function ensemble(root) {
  const solid = new Three.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .12 })
  const silk = new Three.MeshStandardMaterial({ vertexColors: true, roughness: .57, side: Three.DoubleSide })
  const glow = new Three.MeshStandardMaterial({ vertexColors: true, emissive: 0xff7528, emissiveIntensity: .23 })
  const fixed = batch()
  zither(fixed)
  for (const side of sides) drum(fixed, side)
  const instruments = new Three.Mesh(fixed.finish(), solid)
  instruments.name = '七弦琴 · 云纹琴案 · 双翼鼓'
  root.add(instruments)
  const solo = cast(root, 'solo', '龙', '甲辰', '覆灯火', '男', 0, 2.72, 0, soloScale)
  const dancers = [], drummers = []
  const lanternShape = lantern(), stickShape = mallet()
  const fans = fanCast.map(pair => fan(pair[8], pair[9]))
  for (const side of sides) {
    const offset = side < 0 ? 0 : 4
    for (const [rank, pair] of fanCast.entries()) {
      const actor = cast(root, 'fan', ...pair.slice(offset, offset + 4),
        side * [1.9, 4.4, 6.88][rank], [2.9, 2.72, 3.08][rank], rank, 1.02)
      actor.prop = new Three.Mesh(fans[rank], silk)
      actor.prop.name = '折扇'
      actor.guest.add(actor.prop)
      dancers.push(actor)
    }
    for (const [rank, pair] of lanternCast.entries()) {
      const actor = cast(root, 'lantern', ...pair.slice(offset, offset + 4), side * [3.12, 5.6][rank], .36, rank, 1.04)
      actor.prop = new Three.Mesh(lanternShape, glow)
      actor.prop.name = '花灯'
      actor.guest.add(actor.prop)
      dancers.push(actor)
    }
    const drummer = side < 0
      ? cast(root, 'drum', '牛', '丁丑', '涧下水', '男', -7.8, 0, 0, 1)
      : cast(root, 'drum', '虎', '丙寅', '炉中火', '女', 7.8, 0, 0, 1)
    for (const arm of drummer.arms) {
      arm.stick = new Three.Mesh(stickShape, solid)
      arm.stick.name = '鼓槌' + arm.side
      drummer.guest.add(arm.stick)
    }
    drummers.push(drummer)
  }
  const actors = [solo, ...dancers, ...drummers]
  const shade = groundShadows(root, actors.length)

  function perform(time, beat, energy, pulse, live, track) {
    const count = beat / turn
    const last = (pulses[track]?.beats?.length ?? Infinity) - 1
    const finish = live && Number.isFinite(last) ? smoothstep(count, last - 7, last - 3) : 0
    const bow = live && Number.isFinite(last) ? envelope(count, last - 4, last, 1.35) : 0
    const motion = live ? smoothstep(time, 0, .84) * (1 - finish) : .13
    const drive = (.26 + .74 * clamp(energy, 0, 1)) * motion
    const accent = clamp(pulse, 0, 1) * motion
    const lead = typeof track === 'string' && track.endsWith('B') ? -1 : 1
    const suite = Number(track?.[1]) || 0
    const variation = suite % 2
    const season = (Math.floor(max(0, count) / 32) + suite) % 4
    const music = { time, beat, count, drive, accent, motion, bow, finish, last, live, lead, variation, season }
    glow.emissiveIntensity = .18 + .19 * drive + .34 * accent
    playStrings(solo, music)
    for (const actor of dancers) dance(actor, music)
    for (const actor of drummers) playDrum(actor, music)
    shade(actors)
  }
  perform(0, 0, 0, 0, false, null)
  return perform
}
