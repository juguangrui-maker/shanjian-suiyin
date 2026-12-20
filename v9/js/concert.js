import * as T from './three.module.js'
import { theatre } from './layout.js'
import { makeGuest } from './characters.js'
import { visitorModel } from './outdoor.js'
import { paint, lanternBanner, washTexture } from './textile.js'

const { PI, sin, cos, abs, max, min, exp } = Math
const { smoothstep, lerp } = T.MathUtils
const turn = 2 * PI
const sides = [-1, 1]
const origin = new T.Vector3(theatre.x, 0, theatre.z)
const screenWidth = 9.44, screenHeight = 4.72, screenY = 3.49, screenZ = -1.79
const beatLength = .6
const width = 1440, height = 720, shore = 463

function disc(brush, left, top, radius, color) {
  brush.fillStyle = color
  brush.beginPath()
  brush.arc(left, top, radius, 0, turn)
  brush.fill()
}

function pine(brush, left, base, size, lean) {
  brush.save()
  brush.translate(left, base)
  brush.scale(size, size)
  brush.rotate(lean)
  brush.fillStyle = '#112e37'
  brush.beginPath()
  brush.moveTo(-.048, 0)
  brush.quadraticCurveTo(.08, -.44, -.025, -.97)
  brush.lineTo(.018, -.97)
  brush.quadraticCurveTo(.14, -.54, .046, 0)
  brush.fill()
  for (let limb = 0; limb < 6; limb++) {
    const spread = (limb % 2 ? 1 : -1) * (.32 - limb * .055)
    const level = -.43 - limb * .11
    brush.fillStyle = '#13343a'
    brush.beginPath()
    brush.moveTo(.04, level + .17)
    brush.lineTo(spread * 1.6, level)
    brush.lineTo(.04, level + .1)
    brush.fill()
    for (let tuft = 0; tuft < 6; tuft++) {
      const offset = spread + (tuft - 2.5) * (.078 - .006 * limb)
      const rise = level - .045 * sin(tuft * .75) + .025 * cos(tuft * 5 + limb)
      disc(brush, offset, rise, .087, '#163942')
      disc(brush, offset, rise - .044, .061, '#36605a')
    }
  }
  brush.restore()
}

function tower(brush, left, base) {
  brush.save()
  brush.translate(left, base)
  for (let tier = 0; tier < 5; tier++) {
    const radius = 32 - tier * 4
    brush.fillStyle = '#18313b'
    brush.fillRect(-radius * .52, -22, 1.04 * radius, 24)
    brush.fillStyle = '#ffd88c'
    for (let window = -2; window <= 2; window++) brush.fillRect(window * radius * .19 - 1.2, -15, 2.4, 8)
    brush.fillStyle = '#192d37'
    brush.strokeStyle = '#e8bc75'
    brush.lineWidth = 1.3
    brush.beginPath()
    brush.moveTo(-radius, -25)
    brush.quadraticCurveTo(-radius * .65, -18, 0, -34)
    brush.quadraticCurveTo(radius * .65, -18, radius, -25)
    brush.quadraticCurveTo(radius * .6, -12, -radius * .6, -17)
    brush.closePath()
    brush.fill()
    brush.stroke()
    for (const side of sides) disc(brush, side * (radius - 3), -17, 1.7, '#ffae55')
    brush.translate(0, -23)
  }
  brush.fillRect(-1, -29, 2, 22)
  disc(brush, 0, -24, 3, '#ffe095')
  brush.restore()
}

function mountains(near) {
  const layer = document.createElement('canvas')
  layer.width = width + 160
  layer.height = shore
  const brush = layer.getContext('2d')
  brush.translate(80, 0)
  let seed = near ? 3471 : 917
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const peaks = near
    ? [[-30, 180, 156], [236, 56, 88], [385, 92, 72], [512, 35, 71], [996, 48, 83], [1200, 101, 87], [1440, 167, 112]]
    : [[22, 269, 173], [274, 185, 94], [454, 147, 70], [594, 81, 64], [770, 47, 89], [953, 132, 99], [1143, 254, 72], [1308, 277, 121], [1481, 167, 100]]
  for (let ridge = 0; ridge < 2; ridge++) {
    const phase = ridge * 27 + (near ? 42 : 0)
    const profile = left => {
      const offset = left + phase
      let rise = 0
      for (const [center, elevation, spread] of peaks) {
        const distance = (left - center + ridge * (near ? 56 : -96)) / spread
        rise += elevation * exp(-distance * distance)
      }
      const crags = 15 * sin(offset * .045) + 9 * cos(offset * .083) + 5 * sin(offset * .21) + 2 * sin(offset * .49)
      return shore - (near ? 9 : 45) - max(1, (rise + crags) * (ridge ? .68 : 1))
    }
    const paint = brush.createLinearGradient(0, near ? 326 : 191, 0, shore)
    paint.addColorStop(0, near ? '#173f49' : '#477b7d')
    paint.addColorStop(.68, near ? '#275959' : '#80ad9b')
    paint.addColorStop(1, near ? '#113040' : '#ffdead')
    brush.globalAlpha = ridge ? 1 : .76
    brush.beginPath()
    brush.moveTo(-80, shore)
    for (let left = -80; left <= width + 80; left += 2) brush.lineTo(left, profile(left) - random() * 4)
    brush.lineTo(width + 80, shore)
    brush.fillStyle = paint
    brush.fill()
    brush.strokeStyle = '#ffdb8e'
    brush.lineWidth = near ? 1.7 : 1.15
    brush.stroke()
    brush.save()
    brush.clip()
    for (let stroke = 0; stroke < 1900; stroke++) {
      const left = random() * layer.width - 80
      const top = profile(left) + random() ** 2 * 70
      const drop = random() ** 2 * 112
      const slope = 12 * sin(left * .043 + phase)
      brush.strokeStyle = stroke % 3 ? '#03293525' : '#f9dc872b'
      brush.lineWidth = .6 + random() * 3
      brush.beginPath()
      brush.moveTo(left, top)
      brush.quadraticCurveTo(left + slope, top + drop * .35, left + slope * 1.6, top + drop)
      brush.stroke()
    }
    brush.restore()
    if (!near) continue
    for (let left = -65; left < width + 65; left += 4 + random() * 14) {
      if (abs(left - width / 2) > 198) pine(brush, left, profile(left) + 5, 8 + random() ** 2 * 35, random() * .5 - .25)
    }
    if (!ridge) tower(brush, 381, profile(381) + 9)
  }
  pine(brush, 1307, 390, 220, -.27)
  pine(brush, 1354, 401, 158, .16)
  pine(brush, 81, 400, 114, .3)
  return layer
}

function crane(brush, left, top, size, flap) {
  brush.save()
  brush.translate(left, top)
  brush.scale(size, size)
  brush.fillStyle = '#25373c'
  brush.beginPath()
  brush.moveTo(-35, 4)
  brush.quadraticCurveTo(-9, 1, -12, -21 * flap)
  brush.quadraticCurveTo(2, -15 * flap, 4, -2)
  brush.lineTo(33, -5)
  brush.lineTo(2, 3)
  brush.fill()
  brush.fillStyle = '#fff4d5'
  brush.beginPath()
  brush.moveTo(-17, 2)
  brush.quadraticCurveTo(-4, -4, -24, -24 * flap)
  brush.quadraticCurveTo(-4, -24 * flap, 5, -3)
  brush.lineTo(23, -6)
  brush.quadraticCurveTo(0, 7, -17, 2)
  brush.fill()
  disc(brush, 21, -6, 2, '#b73c26')
  brush.restore()
}

function skiff(brush, left, top, phase) {
  brush.save()
  brush.translate(left, top)
  brush.rotate(.016 * sin(phase))
  brush.fillStyle = '#112533'
  brush.beginPath()
  brush.moveTo(-81, -18)
  brush.quadraticCurveTo(-11, -4, 82, -19)
  brush.lineTo(58, 0)
  brush.lineTo(-59, 0)
  brush.fill()
  brush.fillRect(-36, -39, 3, 29)
  brush.fillRect(22, -39, 3, 29)
  brush.beginPath()
  brush.moveTo(-52, -33)
  brush.quadraticCurveTo(-18, -65, 37, -36)
  brush.lineTo(33, -32)
  brush.fill()
  brush.strokeStyle = '#fac176'
  brush.lineWidth = 1.6
  brush.stroke()
  brush.fillRect(58, -53, 2, 35)
  brush.fillRect(58, -53, 17, 2)
  const glow = brush.createRadialGradient(71, -42, 2, 71, -42, 28)
  glow.addColorStop(0, '#ffb12fce')
  glow.addColorStop(1, '#ff832900')
  disc(brush, 71, -42, 28, glow)
  disc(brush, 71, -42, 6, '#ffdc80')
  disc(brush, 71, -42, 3.7, '#fff6c4')
  brush.restore()
}

function makeScroll() {
  const distant = mountains(false), bank = mountains(true)
  const palette = [
    [0, '#275769', '#f6b78a', '#ffe4ad', '#28666c', '#0f3543', '#ffb9aa'],
    [67.24, '#0b2243', '#448d91', '#bcf9d6', '#185066', '#091e39', '#ecff91'],
    [124.24, '#602e44', '#f88b55', '#ffe298', '#994537', '#281c35', '#ff8338'],
    [183.05, '#172645', '#84a3c3', '#f3f9ff', '#425e7b', '#101c37', '#ffffff'],
    [230.2, '#20465d', '#fe9970', '#fff2bd', '#285364', '#122e43', '#ffd688']
  ]
  const shades = palette.map(row => row.slice(1).map(color => new T.Color(color)))
  const tint = new T.Color()
  const colors = shades[0].map(tone => tone.clone())
  const figures = paint(512, 512, brush => {
    for (let frame = 0; frame < 12; frame++) {
      crane(brush, 64 + frame % 4 * 128, 56 + Math.floor(frame / 4) * 112, 1.65, sin(frame * turn / 12))
    }
    brush.translate(256, 493)
    brush.scale(2, 2)
    skiff(brush, 0, 0, 0)
  })
  figures.colorSpace = T.NoColorSpace
  const uniforms = {
    colors: { value: colors }, clock: { value: 0 }, pulse: { value: 0 },
    distant: { value: new T.CanvasTexture(distant) }, bank: { value: new T.CanvasTexture(bank) },
    figures: { value: figures }
  }
  const material = new T.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: `
      varying vec2 point;
      void main() {
        point = vec2(uv.x, 1.0 - uv.y) * vec2(${width}.0, ${height}.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform float clock, pulse;
      uniform vec3 colors[6];
      uniform sampler2D distant, bank, figures;
      const float shore = ${shore}.0;

      vec3 over(vec3 base, vec4 layer, float opacity) {
        return mix(base, layer.rgb, layer.a * opacity);
      }
      vec4 figure(vec2 pixel, float footprint) {
        return textureLod(figures, vec2(pixel.x, 512.0 - pixel.y) / 512.0, clamp(log2(footprint * 2.4), 0.0, 2.0));
      }
      float stroke(float distanceToLine, float radius, float pixel) {
        return 1.0 - smoothstep(radius - pixel, radius + pixel, abs(distanceToLine));
      }
      vec3 sky(vec2 pos, vec2 moon, float pixel) {
        vec3 base = mix(colors[0], colors[1], smoothstep(0.0, 340.0, pos.y));
        base = mix(base, colors[2], smoothstep(340.0, shore, pos.y));
        float radius = distance(pos, moon);
        vec3 gilt = vec3(1.0, .866, .57);
        base = mix(base, gilt, .59 * (1.0 - smoothstep(85.0, 305.0, radius)));
        base = mix(base, mix(colors[2], vec3(1.0, .99, .89), .38), 1.0 - smoothstep(106.0 - pixel, 106.0 + pixel, radius));
        float halos = stroke(radius - 114.0, .78, pixel) + stroke(radius - 132.0 - 4.0 * pulse, .74, pixel)
          + stroke(radius - 169.0 - 9.0 * pulse, .68, pixel);
        base = mix(base, gilt, .72 * halos);
        float wave = pos.y - 250.0 - 64.0 * sin(pos.x * .006 + clock * .16)
          - 23.0 * sin(pos.x * .014 - clock * .23) - pulse * 8.0 * sin(pos.x * .023);
        float curl = 4.6 + 2.9 * cos(pos.x * .006 + clock * .16);
        float thread = wave / curl;
        float silk = stroke(wave - floor(thread + .5) * curl, .72, pixel) * (1.0 - smoothstep(5.0, 7.0, abs(thread)));
        base = mix(base, vec3(1.0, .93, .77), silk * .37);
        vec2 farUV = vec2((pos.x + 80.0 - 18.0 * sin(clock * .055)) / 1600.0, 1.0 - pos.y / shore);
        base = over(base, texture2D(distant, farUV), .82);
        float flock = mod(clock * 39.0 + 641.0, 1960.0) - 110.0;
        float bird = floor((flock - pos.x) / 69.0 + .5);
        if (bird >= 0.0 && bird < 5.0) {
          float flight = flock - 69.0 * bird;
          float rise = 140.0 + 48.0 * sin(flight * .006 + .5 * bird) + mod(bird, 2.0) * 42.0;
          vec2 local = (pos - vec2(flight, rise)) * 1.65 / (1.0 - .11 * bird);
          if (abs(local.y) < 52.0 && abs(local.x) < 61.0) {
            float wing = mod(floor(clock * 7.2 - bird * 1.6), 12.0);
            vec2 cell = vec2(mod(wing, 4.0), floor(wing / 4.0));
            base = over(base, figure((cell + .5) * vec2(128.0, 112.0) + local, pixel), 1.0);
          }
        }
        return base;
      }
      vec3 lake(vec2 pos, vec2 moon, vec4 reflection, float pixel) {
        float depth = (pos.y - shore) / (720.0 - shore);
        vec3 water = mix(colors[2], colors[3], smoothstep(0.0, .28, depth));
        water = mix(water, colors[4], smoothstep(.24, 1.0, depth));
        water = over(water, reflection, .53);
        float row = floor(pos.y / 5.0);
        float wave = sin(row * 89.0 + clock * 3.2);
        float ripples = stroke(mod(pos.y, 5.0) - 2.5, .52, pixel);
        float light = sin(pos.x * .067 + 9.0 * wave + row * 13.0);
        water += vec3(.19, .26, .25) * ripples * smoothstep(.54, 1.0, light);
        float across = pos.x - moon.x - 17.0 * wave - (22.0 + depth * 120.0) * sin(row * 147.0);
        float lengthOfRay = (16.0 + 12.0 * wave) * (1.0 + depth) * (1.0 + .34 * pulse);
        float glint = stroke(across, lengthOfRay, 4.0) * stroke(mod(pos.y, 5.0) - 2.5, .68 + depth, pixel);
        water = mix(water, vec3(1.0, .89, .61), .76 * glint);
        vec2 boat = vec2(720.0 + 146.0 * sin(clock * .064 - .93), 559.0 + 6.0 * sin(clock * 1.38));
        vec2 local = pos - boat;
        local.y -= .016 * sin(clock * 1.6) * local.x;
        if (abs(local.x) < 108.0 && local.y > -76.0 && local.y < 6.0) {
          water = over(water, figure(vec2(256.0, 493.0) + 2.0 * local, pixel), 1.0);
        }
        return water;
      }
      void main() {
        float pixel = clamp(fwidth(point.y) * .65, .6, 3.0);
        vec2 moon = vec2(720.0 + 54.0 * sin(clock * .058), 223.0 + 25.0 * cos(clock * .081));
        float pan = 80.0 - 46.0 * sin(clock * .073 + .9);
        float depth = point.y - shore;
        float drift = depth > 0.0 ? 5.0 * sin(point.y * .67 + clock * 2.0) : 0.0;
        vec4 forest = texture2D(bank, vec2((point.x + pan + drift) / 1600.0, max(-depth, depth * 1.92) / shore));
        vec3 color = depth < 0.0 ? over(sky(point, moon, pixel), forest, 1.0) : lake(point, moon, forest, pixel);
        float snow = smoothstep(178.0, 188.0, clock) - smoothstep(225.0, 235.0, clock);
        float updraft = 1.69 * clamp(clock - 67.24, 0.0, 57.0);
        vec2 wind = vec2(clock * 18.0 + 24.0 * sin(clock * .8 + point.y * .005), 22.0 * (clock - updraft));
        vec2 cell = (point - wind) / 88.0;
        float seed = fract(sin(dot(floor(cell), vec2(28.71, 67.235))) * 4523.3);
        vec2 fleck = (fract(cell) - vec2(.18 + .64 * seed, .5 + .32 * cos(seed * 53.0))) * 88.0;
        float angle = clock + 31.0 * seed;
        fleck = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * fleck;
        fleck.x *= .4 + snow * .56;
        float petal = stroke(length(fleck), 1.2 + 2.2 * seed, pixel);
        color = mix(color, colors[5], petal * (.54 + .24 * cos(seed * 70.0 + clock * 2.0) + .19 * pulse));
        gl_FragColor = sRGBTransferEOTF(vec4(color, 1.0));
        #include <colorspace_fragment>
      }`
  })
  function update(clock, pulse) {
    let season = 0
    while (season < palette.length - 1 && clock > palette[season + 1][0] + 4.8) season++
    const next = min(season + 1, palette.length - 1)
    const change = smoothstep(clock, palette[next][0] - 4.8, palette[next][0] + 4.8)
    for (let index = 0; index < colors.length; index++) {
      colors[index].lerpColors(shades[season][index], shades[next][index], change).convertLinearToSRGB()
    }
    uniforms.clock.value = clock
    uniforms.pulse.value = pulse
  }
  return { material, update }
}

const jade = 0x237e6c, cinnabar = 0xc23e29, honey = 0xf4c376
const lacquer = 0x51282a, ebony = 0x1c3143, silk = 0xffebbf
const vector = (left, level, depth) => new T.Vector3(left, level, depth)

function scenery(root) {
  const solid = new T.MeshStandardMaterial({ roughness: .76 })
  const paper = paint(128, 64, brush => {
    const glow = brush.createLinearGradient(0, 0, 0, 64)
    for (const [stop, color] of [[0, '#962e1a'], [.2, '#ffc674'], [.5, '#fff9cf'], [.8, '#ffc674'], [1, '#962e1a']]) {
      glow.addColorStop(stop, color)
    }
    brush.fillStyle = glow
    brush.fillRect(0, 0, 128, 64)
    brush.fillStyle = '#90271370'
    for (let rib = 0; rib < 128; rib += 8) brush.fillRect(rib, 0, .9, 64)
  })
  const light = new T.MeshBasicMaterial({ map: paper, toneMapped: false })
  const shadow = new T.MeshBasicMaterial({ map: washTexture(), transparent: true, opacity: .72, depthWrite: false })
  const forms = {
    box: [new T.BoxGeometry(), solid],
    post: [new T.CylinderGeometry(1, 1, 1, 12), solid],
    ball: [new T.SphereGeometry(1, 10, 6), solid],
    lamp: [new T.SphereGeometry(1, 12, 8), light],
    inlay: [new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false })],
    shade: [new T.PlaneGeometry().rotateX(-PI / 2), shadow]
  }
  const pose = new T.Object3D()
  const batches = new Map()
  function place(kind, color, left, level, depth, span, rise, length, yaw = 0, roll = 0) {
    pose.position.set(left, level, depth)
    pose.scale.set(span, rise, length)
    pose.rotation.set(0, yaw, roll, 'YXZ')
    pose.updateMatrix()
    if (!batches.has(kind)) batches.set(kind, [])
    batches.get(kind).push([pose.matrix.clone(), new T.Color(color)])
  }
  function finish() {
    for (const [kind, parts] of batches) {
      const [shape, material] = forms[kind]
      const mesh = new T.InstancedMesh(shape, material, parts.length)
      mesh.name = '乐会 · ' + kind
      parts.forEach(([matrix, color], index) => {
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, color)
      })
      root.add(mesh)
    }
  }
  return { place, finish, light }
}

function silkWings(root, place) {
  const fabric = paint(512, 512, brush => {
    brush.fillStyle = '#ebd8af'
    brush.fillRect(0, 0, 512, 512)
    for (const side of [0, 512]) {
      brush.save()
      brush.translate(side, 0)
      brush.scale(side ? -1 : 1, 1)
      for (const [start, span, color] of [[0, 74, '#286161'], [74, 12, '#bb432e'], [9, 3, '#fbd78d'],
        [58, 5, '#fbd78d'], [96, 3, '#c9874b'], [249, 7, '#c9874b']]) {
        brush.fillStyle = color
        brush.fillRect(start, 0, span, 512)
      }
      brush.strokeStyle = '#fcd58e'
      for (let row = 0; row < 8; row++) {
        const level = row * 64 + 32
        brush.beginPath()
        brush.moveTo(36, level - 25)
        brush.lineTo(52, level)
        brush.lineTo(36, level + 25)
        brush.lineTo(20, level)
        brush.closePath()
        brush.stroke()
        disc(brush, 36, level, 5, '#ffda95')
      }
      brush.restore()
    }
  })
  fabric.wrapT = T.RepeatWrapping
  fabric.repeat.y = 2
  const material = new T.MeshStandardMaterial({ map: fabric, side: T.DoubleSide, roughness: .87 })
  for (const side of sides) {
    const sail = new T.PlaneGeometry(1, 1, 32, 20)
    const { position, uv } = sail.attributes
    for (let index = 0; index < position.count; index++) {
      const across = uv.getX(index), along = uv.getY(index)
      const left = lerp(lerp(2.75, 5.62, across), lerp(1.23, 5.36, across), along)
      const fall = .55 * sin(PI * along) + .12 * sin(across * 4 * PI) ** 2
      position.setXYZ(index, side * left, lerp(6.29, 4.48, along) - fall, lerp(3.26, 11.68, along))
    }
    sail.computeVertexNormals()
    const wing = new T.Mesh(sail, material)
    wing.name = '绣绡雨棚'
    root.add(wing)
    const pole = side * 5.29
    place('post', lacquer, pole, 2.78, 11.68, .112, 5.56, .112)
    place('post', jade, pole, .18, 11.68, .24, .36, .24)
    place('ball', honey, pole, 5.58, 11.68, .123, .22, .123)
    for (const level of [.38, 3.63, 4.47, 5.38]) place('post', honey, pole, level, 11.68, .13, .08, .13)
    place('box', lacquer, side * 3.32, 4.35, 11.68, 4.46, .15, .16)
    place('box', honey, side * 3.32, 4.41, 11.77, 4.46, .025, .026)
    place('box', lacquer, side * 4.49, 3.94, 11.68, 1.82, .11, .12, 0, -side * .45)
    place('box', honey, side * 3.28, 4.93, 11.68, 4.14, .031, .031, 0, side * .22)
    for (let index = 0; index < 4; index++) {
      const left = side * (1.48 + index * 1.1)
      const level = 3.89 - .12 * (index % 2)
      place('post', lacquer, left, 4.15, 11.68, .016, .31, .016)
      place('lamp', 0xffad5b, left, level, 11.68, .16, .229, .16)
      for (const end of sides) place('post', honey, left, level + end * .202, 11.68, .103, .048, .103)
      place('post', cinnabar, left, level - .36, 11.68, .029, .29, .029)
    }
    const banner = new T.Mesh(new T.PlaneGeometry(.72, 3.456), new T.MeshBasicMaterial({
      map: lanternBanner(side < 0 ? '听雨山居' : '四时乐会'), side: T.DoubleSide
    }))
    banner.position.set(side * 5.22, 4.03, 3.52)
    root.add(banner)
    for (const level of [2.3, 5.76]) place('box', honey, side * 5.22, level, 3.52, .95, .052, .057)
    for (const edge of sides) place('post', honey, side * 5.22 + edge * .32, 6.02, 3.52, .012, .56, .012)
  }
}

function stageSet(place) {
  place('box', ebony, 0, screenY, screenZ - .08, screenWidth + .31, screenHeight + .29, .15)
  place('box', 0x943129, 0, .692, 1.63, 5.68, .006, 2.21)
  for (const side of sides) {
    place('box', honey, 0, .697, 1.63 + side * 1.018, 5.54, .003, .028)
    place('box', honey, side * 2.75, .697, 1.63, .028, .003, 2.04)
    place('inlay', honey, side * (screenWidth / 2 + .05), screenY, screenZ, .039, screenHeight + .13, .045)
    place('inlay', honey, 0, screenY + side * (screenHeight / 2 + .05), screenZ, screenWidth + .13, .039, .045)
    for (const end of sides) {
      place('box', honey, side * 4.82, screenY + end * 2.45, screenZ, .126, .126, .056, 0, PI / 4)
      const post = side * 3.83 + end * .78
      place('box', lacquer, post, 1.55, .33, .095, 1.72, .115)
      place('box', lacquer, post, .764, .33, .18, .148, .67)
      place('ball', honey, post, 2.43, .33, .068, .119, .068)
    }
    place('box', cinnabar, side * 3.83, 2.31, .33, 1.95, .122, .123)
    place('box', jade, side * 3.83, 2.456, .33, 2.05, .124, .146)
    for (let seal = -2; seal <= 2; seal++) {
      place('box', honey, side * 3.83 + seal * .39, 2.451, .413, .072, .072, .024, 0, PI / 4)
    }
    place('box', honey, side * 3.83, 2.362, .4, 1.92, .018, .015)
    for (let index = 0; index < 5; index++) {
      const left = side * (3.27 + .28 * index)
      const radius = .084 + .009 * index
      const base = 1.74 - .083 * index
      place('post', honey, left, (2.27 + base) / 2, .33, .016, 2.27 - base, .016)
      place('post', 0xba803c, left, base + radius * 1.33, .33, radius, radius * 2.66, radius)
      place('post', honey, left, base, .33, radius * 1.1, .047, radius * 1.1)
      place('post', cinnabar, left, base - .117, .33, .022, .207, .022)
    }
    for (let index = 0; index < 3; index++) {
      const left = side * (4.52 - .53 * index)
      const level = 4.58 + index * .37
      const radius = .291 - index * .04
      place('post', lacquer, left, (level + 6.17) / 2, 2.51, .013, 6.17 - level, .013)
      place('lamp', 0xff843c, left, level, 2.51, radius, radius * 1.26, radius)
      for (const end of sides) place('post', honey, left, level + end * radius * 1.12, 2.51, radius * .6, .055, radius * .6)
      place('post', cinnabar, left, level - radius * 1.85, 2.51, .031, radius * 1.39, .031)
    }
    for (let index = 0; index < 4; index++) {
      const left = side * (1.29 + index * 1.08)
      place('post', lacquer, left, .773, 2.92, .157, .16, .157)
      place('post', honey, left, .862, 2.92, .158, .036, .158)
      place('lamp', 0xffd98e, left, .94, 2.92, .128, .129, .128)
    }
    place('shade', 0x140c10, side * 1.67, .699, 1.43, 1.6, 1, 1.1)
  }
  place('shade', 0x180b0b, 0, .701, 1.86, 3.1, 1, 2)
  place('post', cinnabar, 0, .752, 1.68, .62, .12, .62)
  place('post', honey, 0, .802, 1.68, .626, .021, .626)
  for (const side of sides) {
    place('box', lacquer, side * .68, .879, 2.17, .115, .38, .32)
    place('box', honey, side * .68, .963, 2.17, .121, .024, .329)
  }
  place('box', lacquer, 0, 1.056, 2.17, 1.87, .1, .43)
  place('box', honey, 0, 1.053, 2.39, 1.84, .016, .013)
  place('box', ebony, 0, 1.133, 2.17, 1.79, .067, .294)
  for (let string = -3; string <= 3; string++) {
    place('inlay', silk, 0, 1.178, 2.17 + .037 * string, 1.69, .006, .006)
  }
  for (const side of sides) place('box', honey, side * .82, 1.162, 2.17, .035, .036, .292)
  for (let mark = -6; mark <= 6; mark++) place('ball', silk, mark * .116, 1.14, 2.32, .012, .012, .01)
}

function audience(root, place) {
  const seat = vector(-1.81, .15, 9.23)
  const companions = []
  const cloaks = [0xbe593b, 0x366587, 0x3f8872, 0xaa7144, 0x856287]
  function listener(left, depth, index) {
    const color = cloaks[index % cloaks.length]
    const level = .15
    const yaw = PI + Math.atan2(left, depth)
    const scale = .79 + .048 * (index % 3)
    function form(kind, tone, across, rise, ahead, span, tall, reach, roll = 0) {
      place(kind, tone, left + scale * (across * cos(yaw) + ahead * sin(yaw)), level + scale * rise,
        depth + scale * (ahead * cos(yaw) - across * sin(yaw)), span * scale, tall * scale, reach * scale, yaw, roll)
    }
    const hair = index % 2 ? 0x392631 : 0x292433
    form('ball', color, 0, .369, 0, .275, .323, .212)
    form('post', honey, 0, .277, 0, .253, .043, .222)
    form('ball', silk, 0, .621, 0, .239, .103, .214)
    form('ball', 0xffc299, 0, .928, .04, .389, .34, .35)
    form('ball', hair, 0, .988, -.051, .406, .381, .388)
    for (const side of sides) {
      form('ball', 0x373046, side * .124, .115, .084, .14, .126, .23)
      form('ball', color, side * .263, .395, .12, .117, .221, .117, side * .32)
      form('ball', silk, side * .172, .307, .275, .111, .095, .107)
      form('ball', ebony, side * .145, .89, .362, .032, .048, .02)
      form('ball', 0xed9273, side * .219, .831, .314, .04, .016, .026)
      form('ball', hair, side * .14, 1.14, .275, .189, .078, .075, side * .38)
      const bun = index % 2 ? 1.228 : .91
      form('ball', hair, side * .316, bun, -.199, .144, .152, .147)
      form('ball', cinnabar, side * .316, bun + .046, -.191, .156, .043, .155, side * .22)
      form('ball', honey, side * .411, bun, -.282, .037, .044, .044)
      form('post', honey, side * .42, bun - .103, -.245, .014, .221, .014)
      form('ball', index % 3 ? silk : honey, side * .154, 1.363, 0, .089, index % 3 ? .176 : .101, .074, -side * .36)
    }
  }
  for (const side of sides) {
    for (let row = 0; row < 2; row++) {
      const depth = row ? 10.89 : seat.z
      const center = side * 3.16
      place('shade', 0x261a18, center, .029, depth, 5.35, 1, 2.87)
      place('box', row ? ebony : 0x983427, center, .043, depth, 4.02, .036, 1.33)
      for (const edge of sides) {
        place('box', honey, center, .064, depth + .576 * edge, 3.93, .008, .028)
        place('box', honey, center + 1.921 * edge, .064, depth, .028, .008, 1.16)
      }
      for (let column = 0; column < 3; column++) {
        const left = side * (-seat.x + column * 1.35)
        const reserved = left === seat.x && depth === seat.z
        place('post', honey, left, .099, depth, .493, .076, .493)
        place('post', reserved ? cinnabar : jade, left, .123, depth, .465, .054, .465)
        if (left === seat.x) continue
        if (row && side > 0 && column > 0) {
          const guest = visitorModel(column === 1 ? '虎' : '兔', column === 1 ? '#286d69' : '#c04732', column + 11)
          guest.scale.setScalar(column === 1 ? .85 : .79)
          root.add(guest)
          companions.push({ guest, neck: guest.getObjectByName('neck'), left, depth, side: column === 1 ? 1 : -1 })
          continue
        }
        listener(left, depth, (side < 0 ? 0 : 6) + row * 3 + column)
      }
    }
  }
  function attend(time, live, beat) {
    for (const { guest, neck, left, depth, side } of companions) {
      const phase = live ? 12 : (time + 32 - (side < 0 ? .42 : 0)) % 32
      const distance = 1 - smoothstep(phase, .8, 5.3) + smoothstep(phase, 26.4, 30.9)
      const seated = smoothstep(phase, 6.1, 7.8) - smoothstep(phase, 23.8, 25.5)
      const turn = smoothstep(phase, 25.5, 26.4) - smoothstep(phase, 30.9, 31.98)
      const hello = (phase - 4.8) / 1.26
      const look = smoothstep(phase, 4.35, 4.95) - smoothstep(phase, 5.75, 6.2)
      const yaw = PI + Math.atan2(left, depth) - side * (1.44 * look + PI * turn)
      guest.position.set(left + distance * .53, .04 + .11 * (1 - smoothstep(distance, 0, .14)), depth + distance * 3.83)
      guest.rotation.y = yaw
      guest.userData.expression?.(hello > 0 && hello < 1 ? 'joy' : 'idle')
      if (seated > 0) {
        guest.userData.pose(time, 'sit', seated)
        neck.rotation.x += .062 * cos(beat * .5 + side * .2) * seated
        neck.rotation.y += side * .38 * seated * Math.max(0, sin(time * .67 + side * .34)) ** 6
      } else if (hello > 0 && hello < 1) {
        guest.userData.pose(time, 'wave', hello)
      } else {
        guest.userData.pose(time, distance > 0 && distance < 1 ? 'walk' : 'idle')
      }
    }
  }
  return { seat: seat.add(origin), attend }
}

function fan(color) {
  const folds = 24
  const cloth = new T.PlaneGeometry(1, 1, folds, 5)
  const { position } = cloth.attributes
  const shades = []
  const band = [lacquer, honey, color, silk, cinnabar, honey]
  for (let row = 0; row < 6; row++) {
    const radius = [.016, .216, .245, .55, .565, .594][row]
    for (let col = 0; col <= folds; col++) {
      const angle = (col / folds - .5) * 2.15
      position.setXYZ(row * (folds + 1) + col, radius * sin(angle), radius * cos(angle), col % 2 ? radius * .052 : 0)
      new T.Color(band[row]).multiplyScalar(col % 2 ? .67 : 1).toArray(shades, shades.length)
    }
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  cloth.computeVertexNormals()
  return new T.Mesh(cloth, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
}

function troupe(root) {
  const solo = makeGuest('龙', '#a82b27')
  solo.position.set(0, .812, 1.68)
  solo.scale.setScalar(1.12)
  const neck = solo.getObjectByName('neck')
  const hands = sides.map(side => ({
    side, wrist: solo.getObjectByName('hand' + side), sleeve: solo.getObjectByName('cuff' + side)
  }))
  root.add(solo)
  const dancers = sides.map(side => {
    const guest = makeGuest(side < 0 ? '兔' : '虎', side < 0 ? '#368e84' : '#b65536')
    guest.position.set(side * 1.67, .69, 1.43)
    guest.scale.setScalar(1.1)
    const prop = fan(side < 0 ? 0x3bada0 : 0xe45332)
    guest.add(prop)
    root.add(guest)
    return { side, guest, prop, hand: guest.getObjectByName('hand' + side) }
  })
  const down = vector(0, -1, 0), axis = new T.Vector3()
  return (clock, beat, energy) => {
    solo.userData.pose(clock, 'sit', 1)
    neck.rotation.x += .047 * cos(beat * .5) * energy
    neck.rotation.y = .12 * sin(beat * .125)
    for (const { side, wrist, sleeve } of hands) {
      const pluck = side === 1 ? beat : beat * .5 + PI
      wrist.position.x += side * (.053 + energy * .057 * sin(pluck))
      wrist.position.y += energy * (.021 + .021 * sin(pluck - PI / 2))
      wrist.position.z += .022 + energy * .024 * cos(pluck)
      sleeve.quaternion.setFromUnitVectors(down, axis.subVectors(wrist.position, sleeve.position).normalize())
      wrist.quaternion.copy(sleeve.quaternion)
    }
    for (const { side, guest, prop, hand } of dancers) {
      const step = beat * .5 + (side < 0 ? PI : 0)
      guest.userData.pose(step / 6.1, 'dance', .067 + .16 * energy)
      guest.rotation.y = side * (-.15 + .38 * energy * sin(beat * .125))
      prop.position.copy(hand.position)
      prop.position.z += .038
      prop.rotation.set(.14 * sin(step), .24 * cos(step), -side * (1.12 - .68 * energy * sin(beat * .5)))
    }
  }
}

export function makeConcert(scene) {
  const root = new T.Group()
  root.name = '四时乐会'
  root.position.copy(origin)
  scene.add(root)
  const { place, finish, light } = scenery(root)
  const scroll = makeScroll()
  const screen = new T.Mesh(new T.PlaneGeometry(screenWidth, screenHeight), scroll.material)
  screen.name = '江山入弦'
  screen.position.set(0, screenY, screenZ)
  root.add(screen)
  stageSet(place)
  silkWings(root, place)
  const { seat, attend } = audience(root, place)
  finish()
  const perform = troupe(root)
  let clock = -1, playing = false

  function animate(time, seconds = null) {
    const live = Number.isFinite(seconds)
    const position = live ? max(0, seconds) : Math.floor(time * 24) / 24 % 240
    if (live === playing && clock === position) return
    playing = live
    clock = position
    const offset = .04 + .2 * max(0, 1 - clock / 38.4) ** 2
    const beat = playing ? turn * (clock - offset) / beatLength : clock * 2.4
    const energy = playing ? (.44 + .33 * smoothstep(clock, 17, 39) + .23 * smoothstep(clock, 98, 106))
      * (1 - smoothstep(clock, 224, 234)) : .16
    const pulse = energy * (.5 + .5 * cos(beat)) ** 3
    scroll.update(clock, pulse)
    light.color.setScalar(.84 + pulse * .24)
    perform(clock, beat, energy)
    attend(live ? clock : time, live, beat)
  }

  function frame(camera, wide = false) {
    const aspect = camera.aspect
    let lens
    if (wide) {
      const distance = 1.58
      const half = .497 * min(screenHeight, screenWidth / aspect)
      const slack = screenWidth / 2 - half * aspect
      const pan = min(.38, slack * .7) * sin(clock * .064 - .93)
      camera.position.set(origin.x + pan, screenY, origin.z + screenZ + distance)
      camera.rotation.set(0, 0, 0, 'YXZ')
      lens = half / distance
    } else {
      const narrow = 1 - smoothstep(aspect, .54, 1.65)
      const portrait = 1 - smoothstep(aspect, .54, .96)
      lens = max(.36 + .17 * narrow, min(.66, .265 / aspect))
      const back = (1.82 + .18 * portrait) / lens
      camera.position.set(origin.x - lerp(.64, 1.99, narrow), 1.67 + .16 * portrait, seat.z + back)
      camera.lookAt(origin.x, 2.12 + .18 * portrait, origin.z)
    }
    const fov = T.MathUtils.radToDeg(2 * Math.atan(lens))
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }

  animate(0, null)
  return { animate, seat, frame }
}
