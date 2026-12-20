import * as T from './three.module.js'

const { PI, sin, cos } = Math
const turn = 2 * PI
const sides = [-1, 1]
const vec = (...values) => new T.Vector3(...values)
const up = vec(0, 1, 0)
const smooth = T.MathUtils.smoothstep
const palette = {
  金: [0xe4c489, 0x896442], 木: [0x83b597, 0x2d614f], 水: [0x7aadbf, 0x284b62],
  火: [0xcf785b, 0x8a372a], 土: [0xc6a784, 0x82593a]
}
const gold = 0xf2c77e, bronze = 0xb47c40, walnut = 0x683626, rice = 0xffe5b6

function texture(size, sample, cutout = false) {
  const pixels = new Uint8Array(size * size * 4)
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const offset = (row * size + column) * 4
      const value = Math.round(255 * T.MathUtils.clamp(sample(column, row), 0, 1))
      pixels.fill(cutout ? 255 : value, offset, offset + 3)
      pixels[offset + 3] = cutout ? value : 255
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  if (!cutout) map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function finishes() {
  const grain = texture(256, (column, row) => {
    const along = turn * column / 256, across = turn * row / 256
    const swirl = across * 6 + sin(along + across * 3) + .45 * sin(along * 3 - across)
    return .84 + .09 * sin(swirl) - .18 * cos(swirl * 3) ** 12 + .06 * cos(swirl * 9 + along)
  })
  const weave = texture(128, (column, row) => {
    const thread = (column + row) % 4 < 2 ? column : row
    const diamond = Math.abs(cos(column * PI / 32) + cos(row * PI / 32))
    return .97 - (thread % 4 ? 0 : .18) - (diamond < .12 || diamond > 1.86 ? .16 : 0)
  })
  const wash = texture(96, (column, row) => Math.max(0, 1 - Math.hypot(column - 47.5, row - 47.5) / 48) ** 2, true)
  const cloth = { map: weave, roughness: .92, side: T.DoubleSide }
  return {
    wood: new T.MeshStandardMaterial({ map: grain, roughness: .72 }),
    gilt: new T.MeshStandardMaterial({ metalness: .35, roughness: .42, emissive: 0x42220a }),
    silk: new T.MeshStandardMaterial(cloth),
    trim: new T.MeshStandardMaterial(cloth),
    linen: new T.MeshStandardMaterial(cloth),
    paper: new T.MeshBasicMaterial({ vertexColors: true, map: weave }),
    shine: new T.MeshBasicMaterial(),
    shade: new T.MeshBasicMaterial({ map: wash, transparent: true, opacity: .84, depthWrite: false }),
    wash
  }
}

function fabric(columns, rows, width, height, point) {
  const mesh = new T.PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = mesh.attributes
  for (let index = 0; index < position.count; index++) {
    const across = uv.getX(index), along = uv.getY(index)
    const vertex = point(across, along)
    position.setXYZ(index, vertex.x, vertex.y, vertex.z)
    uv.setXY(index, across * width, along * height)
  }
  mesh.computeVertexNormals()
  return mesh
}

function lampShade() {
  const shell = fabric(72, 18, 6, 3, (across, along) => {
    const radius = (.137 + .108 * sin(PI * along) ** .68) * (1 - .036 * cos(12 * turn * across))
    return vec(radius * sin(turn * across), .59 * (along - .5), radius * cos(turn * across))
  })
  const colors = []
  const edge = new T.Color(0xe48937), center = new T.Color(0xfff3b8)
  const { uv } = shell.attributes
  for (let index = 0; index < uv.count; index++) {
    const light = sin(PI * uv.getY(index) / 3) ** .7
    const rib = cos(uv.getX(index) * turn * 2)
    colors.push(...edge.clone().lerp(center, light).multiplyScalar(rib > .95 ? .45 : 1.1 - rib * .1).toArray())
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shell
}

function group(parent, name) {
  const root = new T.Group()
  root.name = name
  parent.add(root)
  return root
}

function buildRoom(scene, materials) {
  const { wood, gilt, silk, trim, linen, paper, shine, shade } = materials
  const box = new T.BoxGeometry(), post = new T.CylinderGeometry(1, 1, 1, 12)
  const thread = new T.CylinderGeometry(1, 1, 1, 5, 1, true)
  const drum = new T.CylinderGeometry(1, 1, 1, 64), bead = new T.SphereGeometry(1, 16, 10)
  const wire = new T.TorusGeometry(1, .012, 6, 120)
  const plane = new T.PlaneGeometry(), flat = new T.Quaternion().setFromAxisAngle(vec(1, 0, 0), -PI / 2)
  const transform = new T.Object3D()
  const batches = new Map()
  function part(root, form, finish, color, center, scale, rotation = 0) {
    const key = [root.id, form.id, finish.id].join('/')
    if (!batches.has(key)) batches.set(key, { root, form, finish, pieces: [] })
    transform.position.copy(center)
    transform.scale.set(...scale)
    if (typeof rotation === 'number') transform.rotation.set(0, rotation, 0)
    else transform.quaternion.copy(rotation)
    transform.updateMatrix()
    batches.get(key).pieces.push([transform.matrix.clone(), new T.Color(color)])
  }
  function rod(root, finish, color, start, end, radius) {
    const axis = end.clone().sub(start)
    part(root, radius < .03 ? thread : post, finish, color, start.clone().lerp(end, .5), [radius, axis.length(), radius],
      new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
  }
  function cord(root, point, count, radius) {
    let start = point(0)
    for (let step = 1; step <= count; step++) {
      const end = point(step / count)
      rod(root, gilt, gold, start, end, radius)
      start = end
    }
  }
  function shadow(root, left, level, depth, width, length) {
    part(root, plane, shade, 0x2b130e, vec(left, level, depth), [width, length, 1], flat)
  }
  const room = group(scene, '小帐 · 绫幕与木骨')
  const boards = [0xc98d63, 0xb77850, 0xc58559, 0xbb7952, 0xd0976b]
  for (let plank = 0; plank < 25; plank++) {
    part(room, box, wood, boards[plank % 5], vec(0, -.046, (plank - 12) * .32), [8, .09, .32])
    part(room, box, wood, walnut, vec(0, 0, (plank - 12.5) * .32), [8, .004, .008])
  }
  const polar = (angle, radius, level) => {
    const depth = -radius * cos(angle)
    return vec(radius * sin(angle), level, depth > 0 ? depth * 1.38 : depth)
  }
  const arc = PI * .76, bays = 12, step = 2 * arc / bays, eave = 4.54
  const inner = (across, along) => {
    const angle = arc * (2 * across - 1)
    const pleat = .038 * cos(3 * turn * bays * across + along * 1.8)
    return polar(angle, 3.37 + pleat - .09 * sin(PI * along), along * eave)
  }
  room.add(new T.Mesh(fabric(288, 14, 64, 15, inner), linen))
  const hem = (across, along) => {
    const drape = .32 + .29 * sin(bays * PI * across) ** 2
    return polar(arc * (2 * across - 1), 3.14 + .027 * cos(4 * bays * turn * across), eave - drape * (1 - along))
  }
  room.add(new T.Mesh(fabric(288, 4, 58, 2, hem), trim))
  cord(room, across => hem(across, 0), 192, .021)
  const roof = fabric(192, 12, 40, 10, (across, along) =>
    polar(turn * across, 3.52 * (1 - along), eave + 1.21 * along - .075 * sin(bays * turn * across) ** 2))
  room.add(new T.Mesh(roof, silk))
  for (let bay = 0; bay <= bays; bay++) {
    const angle = -arc + bay * step
    const at = (level, radius = 3.15) => polar(angle, radius, level)
    part(room, post, wood, walnut, at(eave / 2), [.073, eave, .073])
    for (const level of [.1, .76, .87, 3.86, 4.03]) part(room, post, gilt, gold, at(level), [.089, .044, .089])
    rod(room, wood, walnut, at(eave - .16), at(5.46, .38), .056)
    if (bay === bays) continue
    const next = level => polar(angle + step, 3.15, level)
    for (const level of [.08, .73, .88, eave - .1]) rod(room, wood, walnut, at(level), next(level), .063)
    cord(room, along => polar(angle + along * step, 3.13, 3.96 - .51 * sin(PI * along)), 16, .014)
    part(room, bead, gilt, gold, polar(angle + .5 * step, 3.13, 3.41), [.051, .093, .051])
    for (let cell = 0; cell < 4; cell++) {
      const postAt = (offset, level) => at(level).lerp(next(level), (cell + offset) / 4)
      for (const offset of [0, 1]) rod(room, wood, 0x995d38, postAt(offset, .1), postAt(1 - offset, .73), .018)
      part(room, bead, gilt, gold, postAt(.5, .415), [.037, .037, .037])
    }
  }
  rod(room, wood, walnut, vec(-2.49, 4.43, -1.65), vec(2.49, 4.43, -1.65), .062)
  for (const side of sides) {
    part(room, bead, gilt, gold, vec(side * 2.49, 4.43, -1.65), [.084, .084, .084])
    const drape = (across, along) => {
      const gather = Math.exp(-((along - .37) ** 2) * 24)
      const fold = cos(turn * 5 * across)
      const width = 1.04 - .65 * gather + .36 * along ** 5
      const left = 1.86 - width * (.61 - across) + .12 * gather - .25 * along ** 4
      return vec(side * left, .048 + 4.4 * along + .032 * fold * (1 - along),
        -2.54 + .42 * left + fold * (.117 - .069 * gather))
    }
    room.add(new T.Mesh(fabric(60, 32, 5, 16, drape), silk))
    shadow(room, side * 1.8, .007, -1.78, 2.26, 1.04)
    cord(room, along => drape(0, along), 32, .021)
    for (const level of [.355, .385]) cord(room, across =>
      drape(across, level).add(vec(0, -.066 * sin(PI * across), .082)), 24, .022)
    const knot = drape(0, .36).add(vec(0, -.03, .1))
    part(room, bead, gilt, gold, knot, [.079, .079, .079])
    part(room, post, trim, 0xffffff, knot.clone().add(vec(0, -.19, 0)), [.046, .28, .046])
  }

  const scroll = group(scene, '本命画轴')
  rod(scroll, gilt, bronze, vec(0, 1.68, 0), vec(0, 3.6, 0), .013)
  const frame = (width, height, depth, surface, color) =>
    part(scroll, box, surface, color, vec(0, 0, depth), [width, height, .038])
  frame(1.82, 2.55, -.1, trim, 0xffffff)
  frame(1.65, 2.29, -.061, gilt, gold)
  frame(1.62, 2.26, -.022, linen, rice)
  frame(1.51, 2.14, .017, wood, walnut)
  for (const side of sides) {
    const level = side * 1.254
    rod(scroll, wood, walnut, vec(-1.03, level, 0), vec(1.03, level, 0), .046)
    for (const end of sides) {
      const tip = vec(end * 1.03, level, 0)
      part(scroll, bead, gilt, gold, tip, [.065, .058, .058])
    }
    rod(scroll, gilt, gold, vec(side * .883, -1.21, -.073), vec(side * .883, 1.21, -.073), .009)
    rod(scroll, gilt, bronze, vec(.81 * side, 1.29, 0), vec(0, 1.68, 0), .014)
  }
  for (const radius of [1.27, 1.34]) part(scroll, wire, gilt, gold, vec(0, 0, -.17), [radius, radius, radius])
  for (let index = 0; index < 48; index++) {
    const angle = turn * index / 48
    const spoke = radius => vec(radius * sin(angle), radius * cos(angle), -.17)
    rod(scroll, gilt, gold, spoke(1.34), spoke(index % 4 ? 1.39 : 1.49), .012)
  }
  const picture = new T.Mesh(plane, new T.MeshBasicMaterial({ toneMapped: false }))
  picture.name = '本命画像'
  picture.position.z = .041
  picture.visible = false
  scroll.add(picture)

  const altar = group(scene, '灯案')
  altar.position.z = -2.06
  shadow(altar, 0, .009, 0, 4.65, 1.85)
  part(altar, box, wood, walnut, vec(0, .378, 0), [2.7, .115, .68])
  part(altar, box, gilt, gold, vec(0, .382, 0), [2.72, .025, .7])
  part(altar, box, trim, 0xffffff, vec(0, .444, 0), [1.7, .022, .71])
  part(altar, box, trim, 0xffffff, vec(0, .324, .363), [1.7, .24, .022])
  part(altar, box, gilt, gold, vec(0, .232, .38), [1.7, .017, .015])
  for (let index = -4; index <= 4; index++) {
    part(altar, box, gilt, gold, vec(index * .178, .34, .38), [.061, .061, .014],
      new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), PI / 4))
  }
  for (const side of sides) {
    for (const depth of [-.19, .19]) {
      const foot = vec(side * 1.08, .17, depth)
      part(altar, post, wood, walnut, foot, [.088, .34, .088])
      part(altar, post, gilt, bronze, foot.setY(.042), [.106, .084, .106])
    }
    const left = side * 1.076
    part(altar, post, gilt, bronze, vec(left, .523, .063), [.12, .171, .12])
    part(altar, drum, gilt, gold, vec(left, .615, .063), [.179, .042, .179])
    part(altar, bead, shine, 0xffea9f, vec(left, .717, .063), [.064, .128, .064])
  }

  const seats = group(scene, '听音席')
  shadow(seats, 0, .006, 0, 5.7, 4.95)
  part(seats, drum, trim, 0xffffff, vec(0, .014, 0), [1.73, .027, 1.51])
  part(seats, drum, silk, 0xffffff, vec(0, .027, 0), [1.51, .009, 1.32])
  for (const side of sides) {
    cord(seats, across => {
      const angle = across * turn
      const radius = 1.12 + side * .24 * sin(angle * 8)
      return vec(radius * sin(angle), .034, .87 * radius * cos(angle))
    }, 192, .009)
  }
  for (const radius of [1.43, 1.53, 1.68]) part(seats, wire, gilt, gold, vec(0, .034, 0), [radius, .87 * radius, .47], flat)
  for (let index = 0; index < 60; index++) {
    const angle = turn * index / 60
    const center = vec(1.606 * sin(angle), .034, 1.4 * cos(angle))
    part(seats, box, gilt, gold, center, [.056, .012, .056], angle + PI / 4)
  }
  const pad = new T.CylinderGeometry(1, 1, .046, 64)
  const top = pad.attributes.uv
  for (let index = 0; index < top.count; index++) top.setXY(index, top.getX(index) * 7, top.getY(index) * 7)
  for (const side of sides) {
    const radius = side > 0 ? .69 : .561
    const at = level => vec(.68 * side, level, side > 0 ? 0 : -.13)
    shadow(seats, at(0).x, .036, at(0).z, radius * 3.9, radius * 3.9)
    part(seats, drum, trim, 0xffffff, at(.103), [radius, .142, radius])
    part(seats, drum, gilt, gold, at(.101), [radius + .008, .023, radius + .008])
    part(seats, pad, linen, 0xffd89c, at(.192), [radius * .93, 1, radius * .93])
    for (const ratio of [.78, .87]) part(seats, wire, gilt, bronze, at(.214), [radius * ratio, radius * ratio, .4], flat)
  }

  const lamp = group(scene, '绢纱灯')
  const shell = new T.Mesh(lampShade(), paper)
  lamp.add(shell)
  part(lamp, post, wood, walnut, vec(0, 1.95, 0), [.011, 3.3, .011])
  for (const side of sides) {
    part(lamp, post, gilt, bronze, vec(0, .307 * side, 0), [.148, .046, .148])
    part(lamp, post, gilt, gold, vec(0, .336 * side, 0), [.102, .019, .102])
  }
  part(lamp, post, linen, 0xc35430, vec(0, -.54, 0), [.039, .361, .039])
  part(lamp, bead, gilt, gold, vec(0, -.426, 0), [.061, .074, .061])
  for (const { root, form, finish, pieces } of batches.values()) {
    const batch = new T.InstancedMesh(form, finish, pieces.length)
    pieces.forEach(([matrix, color], index) => {
      batch.setMatrixAt(index, matrix)
      batch.setColorAt(index, color)
    })
    root.add(batch)
  }
  const twin = lamp.clone()
  scene.add(twin)
  return { scroll, picture, seats, lamps: [lamp, twin] }
}

function portraitLoader(picture) {
  const loader = new T.TextureLoader()
  let source
  let generation = 0
  return src => {
    if (src === source) return
    const request = ++generation
    source = src
    picture.visible = false
    picture.material.map?.dispose()
    picture.material.map = null
    if (!src) return
    loader.load(src, map => {
      if (request !== generation) {
        map.dispose()
        return
      }
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const aspect = map.image.width / map.image.height
      const height = Math.min(2.11, 1.48 / aspect)
      picture.scale.set(height * aspect, height, 1)
      picture.material.map = map
      picture.material.needsUpdate = true
      picture.visible = true
    }, undefined, () => {
      if (request === generation) source = undefined
    })
  }
}

function illumination(scene, room, materials) {
  const sun = new T.DirectionalLight(0xfff1d9, 2.14)
  sun.position.set(-3, 5, 4)
  const rim = new T.DirectionalLight(0xffe5b5, 1.23)
  rim.position.set(3, 3, -4)
  const altarLight = new T.PointLight(0xffba64, 1.8, 3.6)
  altarLight.position.set(0, 1.66, -1.42)
  const handLight = new T.PointLight(0xffc567, 0, 1.54)
  scene.add(new T.HemisphereLight(0xfff8ee, 0xf6d1b7, 1.82), sun, rim, altarLight, handLight)
  function halo(parent, size) {
    const glow = new T.Sprite(new T.SpriteMaterial({
      map: materials.wash, color: 0xffbc57, transparent: true, depthWrite: false, blending: T.AdditiveBlending
    }))
    glow.scale.setScalar(size)
    parent.add(glow)
    return glow
  }
  const lanterns = room.lamps.map(lamp => halo(lamp, 1.93))
  const candles = sides.map(side => {
    const glow = halo(scene, .76)
    glow.position.set(side * 1.076, .71, -1.93)
    return glow
  })
  const flare = halo(scene, .96)
  const ripple = new T.Mesh(new T.TorusGeometry(1, .008, 6, 96), new T.MeshBasicMaterial({
    color: 0xffde80, transparent: true, blending: T.AdditiveBlending, depthWrite: false
  }))
  ripple.rotation.x = PI / 2
  scene.add(ripple)
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(.021), materials.shine, 66)
  const matrix = new T.Matrix4()
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sparks.frustumCulled = false
  scene.add(sparks)
  return (time, player, hand, ring) => {
    const pulse = smooth(ring, 0, .22) * (1 - smooth(ring, .63, 1))
    const beat = pulse * (.67 + .33 * cos(ring * 36))
    const response = smooth(ring, .24, .52) * (1 - smooth(ring, .56, 1))
    altarLight.intensity = 1.72 + .12 * sin(2.3 * time) + response * 2.2
    materials.paper.color.setScalar(1.04 + .034 * sin(time * 2) + response * .42)
    materials.shine.color.set(0xffe299).multiplyScalar(1 + response * .48)
    for (let index = 0; index < lanterns.length; index++) {
      const sway = sin(time * 1.24 + index * 2.2)
      room.lamps[index].rotation.z = .024 * sway
      lanterns[index].material.opacity = .56 + .05 * sway + .4 * response
      candles[index].material.opacity = .72 + .091 * sin(time * 7 + index) + .27 * response
    }
    handLight.intensity = .18 * beat
    flare.visible = pulse > 0
    if (flare.visible) {
      const swing = .47 * sin(ring * 18)
      const center = handLight.position.set(.21 * sin(swing), -.21 * cos(swing), 0)
      player.localToWorld(center.add(hand.position))
      flare.position.copy(center)
      flare.material.opacity = beat
    }
    ripple.visible = response > 0
    if (ripple.visible) {
      ripple.position.copy(player.position)
      ripple.position.y += .026
      ripple.scale.setScalar(.12 + (ring - .24) * 2.23)
      ripple.material.opacity = response * .84
    }
    sparks.count = pulse ? 66 : 48
    for (let index = 0; index < sparks.count; index++) {
      const phase = (index * .618 + time * .063) % 1
      const angle = index * 2.4 + time * .12
      const size = sin(phase * PI) * (.65 + .27 * sin(time * 2.2 + index)) * (index < 48 ? 1 : pulse)
      matrix.makeScale(size, size * 1.36, size)
      if (index < 48) {
        matrix.setPosition(2.76 * cos(angle), .22 + 3.51 * phase, -1.69 + .66 * sin(angle))
      } else {
        const radius = .19 + .43 * ring
        const origin = handLight.position
        matrix.setPosition(origin.x + radius * cos(angle * 3), origin.y + ring * phase + radius * .54 * sin(angle * 3),
          origin.z + radius * sin(angle) * .49)
      }
      sparks.setMatrixAt(index, matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}

export function makeChamber() {
  const scene = new T.Scene()
  scene.name = '本命私帐'
  scene.background = new T.Color(0xffeac7)
  const materials = finishes()
  const room = buildRoom(scene, materials)
  const paint = portraitLoader(room.picture)
  const illuminate = illumination(scene, room, materials)
  const pearl = new T.Color(0xffedca)
  let player, lamb, hand

  function enter(profile, guest, pet, src) {
    if (player?.parent === scene && guest !== player) scene.remove(player)
    if (lamb?.parent === scene && pet !== lamb) scene.remove(lamb)
    player = guest
    lamb = pet
    hand = player.getObjectByName('hand1')
    scene.add(player, lamb)
    const [accent, hem] = palette[profile.element] ?? palette.木
    materials.silk.color.set(accent)
    materials.trim.color.set(hem)
    materials.linen.color.set(accent).lerp(pearl, .81)
    paint(src)
  }

  function compose(camera) {
    const narrow = 1 - smooth(camera.aspect, .5, 1.16)
    const stack = 1 - smooth(camera.aspect, .52, .91)
    const lens = Math.max(.455 + .175 * narrow, .37 / camera.aspect)
    const field = T.MathUtils.radToDeg(2 * Math.atan(lens))
    camera.position.set(.62 * (1 - stack) + .12 * narrow, 2.04 + 1.6 * narrow, 4.15)
    camera.rotation.set(-.186 - .16 * narrow, 0, 0, 'YXZ')
    camera.fov = field
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    room.seats.position.x = .62 * (1 - stack)
    room.scroll.position.set(0, 1.765 + narrow, -2.26)
    room.scroll.scale.setScalar(.96 + .2 * narrow)
    for (let index = 0; index < room.lamps.length; index++) {
      const scale = 1 + .19 * narrow
      const left = index ? 2.58 - .88 * narrow : -1.24 - .83 * smooth(camera.aspect, 1, 1.57) - .25 * stack
      room.lamps[index].scale.setScalar(scale)
      room.lamps[index].position.set(left, 2.33 + .57 * narrow, -1.09 - .41 * narrow)
    }
  }

  function update(camera, time, pose = 'idle', ratio = 0) {
    compose(camera)
    if (!player) return
    const progress = T.MathUtils.clamp(ratio, 0, 1)
    const ringing = pose === 'sitRing'
    const settle = ringing ? 1 : pose === 'sit' ? progress : 0
    const turnToFront = smooth(settle, 0, .34)
    const kneel = Math.max(0, (settle - .3) / .7)
    player.position.set(room.seats.position.x + .68, .216, 0)
    const bearing = Math.atan2(-player.position.x, room.scroll.position.z)
    player.rotation.set(0, T.MathUtils.lerp(bearing, .046, turnToFront), 0)
    if (pose === 'bow') player.translateZ(-.416 * smooth(progress, .02, .34) * (1 - smooth(progress, .72, .99)))
    player.visible = true
    player.userData.pose(time, pose, pose === 'sit' ? kneel : progress)
    lamb.position.set(room.seats.position.x - .68, .216, -.13)
    lamb.rotation.set(0, .4 - .21 * turnToFront, 0)
    lamb.visible = true
    lamb.userData.pose(time, settle ? 'sit' : 'idle', settle)
    illuminate(time, player, hand, ringing ? progress : 0)
  }
  return { scene, enter, update }
}
