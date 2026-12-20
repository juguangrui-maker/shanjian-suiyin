import * as Three from './three.module.js'
import { JIAZI } from './jiazi-data.js'
import { portrait } from './paintings.js'
import { paint, washTexture } from './textile.js'
import { makeGuest } from './characters.js'
import { animals } from './destiny.js'
import { gateDepth, crossings } from './layout.js'

const { PI, sin, cos, atan2, hypot } = Math
const { lerp, smoothstep, clamp } = Three.MathUtils
const sides = [-1, 1]
const cinnabar = 0xc53824, lacquer = 0x772b24, gold = 0xf2c26b, bronze = 0xab713c
const jade = 0x22816c, ink = 0x193449, pearl = 0xffe5af, stone = 0x91a39c
const galleryCenter = 25.5
const boothYaw = .47
const waiting = [39, 40.4, 41.8, 43.2, 44.6, 46]

function lion(parts, side) {
  const { box, post, piece, vec, rotation, block, wash } = parts
  block(0, 0, .81)
  wash(0, 0, 3.6, 3)
  for (const [height, width, rise, color] of [[.12, 1.54, .24, ink], [.44, 1.32, .42, stone], [.71, 1.49, .14, ink]]) {
    box('stone', color, 0, height, 0, width, rise, width)
  }
  box('gold', bronze, 0, .63, 0, 1.39, .055, 1.39)
  piece('box', 'gold', gold, vec(0, .43, .68), vec(.24, .24, .042), rotation(0, 0, PI / 4))
  function carve(color, left, height, depth, wide, tall, length) {
    piece('bead', color === gold ? 'gold' : 'stone', color, vec(left, height, depth), vec(wide, tall, length))
  }
  carve(stone, 0, 1.35, -.16, .5, .75, .52)
  post('silk', cinnabar, 0, 1.63, .06, .52, .144)
  carve(gold, 0, 1.46, .58, .127, .154, .127)
  carve(stone, 0, 2.12, .19, .58, .55, .54)
  for (let curl = 0; curl < 11; curl++) {
    const angle = (curl - 5) * .45
    carve(0x496260, .57 * sin(angle), 2.13 + .54 * cos(angle), .09, .195, .197, .21)
    carve(bronze, .57 * sin(angle), 2.13 + .54 * cos(angle), .277, .067, .067, .049)
  }
  for (const edge of sides) {
    const raised = edge === side
    carve(stone, edge * .385, 1.19, .24, .178, .425, .18)
    carve(stone, edge * .385, raised ? 1.155 : .9, .45, .212, .14, .259)
    carve(ink, edge * .223, 2.207, .666, .097, .104, .063)
    carve(gold, edge * .21, 2.217, .721, .04, .043, .027)
    carve(stone, edge * .148, 1.972, .71, .188, .14, .109)
    piece('cap', 'gold', gold, vec(edge * .234, 2.348, .631), vec(.209, .054, .057), rotation(0, 0, edge * .26))
  }
  carve(ink, 0, 2.046, .795, .107, .068, .056)
  carve(gold, side * .385, .937, .548, .172, .172, .172)
}

function entrance(parts) {
  const { place, box, post, piece, vec, rotation, lantern, screen, deck, footprint, roof, wash, line } = parts
  place(0, gateDepth, 0, () => {
    box('gold', gold, 0, 5.87, 1.59, 4.61, 1.18, .2)
    box('wood', lacquer, 0, 5.87, 1.708, 4.46, 1.06, .057)
    for (const side of sides) {
      place(side * 5.13, 2.55, -side * .24, () => lion(parts, side))
      box('wood', jade, side * 2.415, 5.87, 1.62, .214, 1.37, .213)
      for (const edge of sides) post('gold', gold, side * 2.415, 5.87 + edge * .68, 1.62, .168, .106)
      line('gold', gold, [[2.52, 5.86], [3.07, 5.86], [3.42, 6.15], [4.22, 6.15], [4.66, 6.54]]
        .map(([offset, level]) => vec(offset * side, level, 1.56)), .052)
      lantern(3.41 * side, 5.13, 1.56, .85, .62, true)
      for (let fold = 0; fold < 5; fold++) {
        const left = side * (2.86 + fold * .71)
        piece('cap', 'gold', gold, vec(left, .036, 0), vec(.236, .005, .26), rotation(0, PI / 4))
      }
    }
    for (const offset of [-.32, .32]) box('gold', bronze, 0, .03, offset, 11.83, .009, .054)
  })
  place(-4, 39, boothYaw, () => {
    footprint(2.89, 1.94)
    deck(2.88, 1.92, .15, 8)
    screen(0, -.81, 2.48, .15, 2.95)
    roof(3.49, 2.6, 3.26, .79, .29)
    for (const side of sides) {
      for (const end of sides) {
        post('wood', cinnabar, side * 1.26, 1.69, end * .81, .084, 3.13)
        for (const level of [.35, 2.85]) post('gold', gold, side * 1.26, level, end * .81, .103, .104)
      }
      lantern(side * 1.14, 2.34, 1.09, .625, .48, true)
      box('wood', ink, side * .77, 1.68, -.69, .63, 1.79, .066)
      piece('cap', 'gold', gold, vec(side * .77, 1.7, -.63), vec(.212, .38, .025))
    }
    box('gold', gold, 0, 2.84, 1.05, 2.06, .614, .14)
    box('wood', ink, 0, 2.84, 1.13, 1.98, .54, .055)
    box('wood', lacquer, 0, .591, .47, 2.39, .87, .75)
    box('wood', ink, 0, 1.063, .47, 2.62, .118, .92)
    box('silk', jade, 0, .65, .867, 2.22, .62, .032)
    for (let index = -2; index <= 2; index++) {
      piece('cap', 'gold', gold, vec(index * .42, .65, .911), vec(.145, .192, .027))
      box('silk', pearl, -.62, 1.21 + index * .035, .5, .57, .033, .36, index * .054)
    }
    post('wood', cinnabar, .39, 1.159, .56, .154, .072)
    box('gold', bronze, .78, 1.185, .46, .198, .12, .198)
    post('wood', lacquer, .78, 1.324, .46, .056, .16)
    wash(0, 1.02, 3.1, 2, 0xff9d45, .051, 'glow')
  })
  place(3.93, 39, -boothYaw, () => {
    footprint(1.86, .78)
    box('stone', ink, 0, .185, 0, 1.85, .37, .78)
    box('gold', gold, 0, 1.55, 0, 1.58, 2.42, .194)
    box('stone', jade, 0, 1.55, .094, 1.49, 2.33, .07)
    roof(2, .94, 2.84, .46, .21)
  })
  for (const depth of waiting) {
    for (const side of sides) {
      piece('cap', 'stone', ink, vec(side * .88, .029, depth), vec(.144, .005, .228))
      piece('cap', 'gold', gold, vec(side * .88, .034, depth), vec(.077, .004, .141))
    }
  }
}

function zodiac(parts, animal, left, color) {
  const { piece, vec, rotation, post, line } = parts
  const fur = (shade, offset, rise, ahead, width, height, length, roll = 0) =>
    piece('bead', 'gold', shade, vec(left + offset, .648 + rise, .16 + ahead), vec(width, height, length), rotation(0, 0, roll))
  post('gold', bronze, left, .604, .16, .329, .087)
  post('wood', ink, left, .661, .16, .303, .047)
  const snake = animal === '蛇'
  fur(color, 0, .181, -.026, snake ? .089 : .168, .19, .161)
  fur(color, 0, .394, .027, .212, .176, .175)
  for (const side of sides) {
    fur(ink, .089 * side, .406, .185, .026, .033, .019)
    if (snake) {
      fur(color, 0, .118 + .049 * side, -.022, .24 - side * .03, .071, .183)
      continue
    }
    fur(pearl, .116 * side, .078, .103, .066, .061, .089)
    if (animal === '鸡') continue
    const ear = animal === '兔' ? .154 : animal === '鼠' ? .096 : .064
    fur(color, side * .151, .49 + ear * .63, 0, animal === '鼠' ? .097 : .059, ear, .056, -side * .46)
    if ('牛龙羊'.includes(animal)) {
      line('gold', gold, [[.118, .513], [.218, .613], animal === '羊' ? [.274, .485] : [.192, .702]]
        .map(([across, rise]) => vec(left + side * across, .648 + rise, .151)), .033)
    }
    if (animal === '猴') fur(pearl, side * .203, .365, .06, .071, .075, .057)
    if (animal === '狗') fur(color, side * .207, .367, .035, .063, .137, .089, side * .16)
    if (animal === '虎') fur(ink, side * .076, .526, .117, .022, .064, .02, -side * .43)
  }
  if (animal === '鸡') {
    for (const offset of [-1, 0, 1]) fur(cinnabar, offset * .06, .566, .049, .046, .081, .038)
    piece('cap', 'gold', gold, vec(left, 1.004, .375), vec(.066, .045, .092))
  } else if (snake) {
    fur(cinnabar, 0, .334, .204, .021, .011, .081)
  } else {
    const snout = animal === '猪' ? .093 : .064
    fur(animal === '猪' ? cinnabar : pearl, 0, .335, .198, snout, .054, animal === '马' ? .108 : .054)
    if (animal === '猪') for (const side of sides) fur(ink, side * .037, .337, .248, .012, .017, .009)
    if (animal === '虎') fur(ink, 0, .532, .12, .021, .074, .015)
    if (animal === '马') fur(bronze, 0, .556, -.052, .062, .086, .13)
  }
}

function wing(parts, side) {
  const { box, post, piece, vec, surface, line, sample, lantern, footprint, wash } = parts
  const dye = side < 0 ? jade : cinnabar
  footprint(7, 1.14)
  wash(0, 0, 9.37, 2.96)
  box('stone', ink, 0, .21, 0, 7, .42, 1.14)
  box('gold', bronze, 0, .445, 0, 7, .065, 1.14)
  box('wood', lacquer, 0, .525, 0, 6.94, .108, 1.09)
  box('wood', ink, 0, 3.04, -.325, 6.98, 5.06, .175)
  for (const edge of sides) {
    post('wood', cinnabar, edge * 3.425, 2.88, .27, .099, 4.82)
    for (const level of [.73, 4.98]) post('gold', gold, edge * 3.425, level, .27, .112, .125)
    lantern(edge * 3.399, 4.63, .706, .58, .47, side < 0)
  }
  for (let column = 0; column <= 10; column++) {
    box('gold', bronze, (column - 5) * .65, 3.055, -.156, .038, 3.16, .17)
  }
  for (let row = 0; row <= 3; row++) box('gold', gold, 0, 1.48 + row * 1.05, -.16, 6.56, .04, .173)
  for (let index = 0; index < 6; index++) {
    zodiac(parts, animals[index + (side < 0 ? 0 : 6)], (index - 2.5) * 1.08, index % 2 ? 0x80cab0 : gold)
  }
  box('wood', dye, 0, 4.928, -.158, 6.54, .51, .158)
  const canopy = (across, along) => {
    const peak = 1 - (2 * across - 1) ** 2
    const ridge = 1 - Math.abs(2 * along - 1)
    return vec((across - .5) * 7.63, 5.42 - peak * .22 + (1 + .23 * peak) * ridge ** 2, 1.08 - along * 2.1)
  }
  surface('silk', 40, 10, (across, along) => [canopy(across, along), along < .11 || along > .89 ? ink : dye], 14, 5)
  for (let rib = 0; rib <= 10; rib++) line('gold', gold, sample(10, ratio => canopy(rib / 10, ratio)), .022)
  for (const end of [0, .5, 1]) line('gold', gold, sample(20, ratio => canopy(ratio, end)), .045)
  box('wood', ink, side * 3.495, 3.053, 0, .129, 4.99, 1.175)
  for (const edge of sides) {
    box('gold', gold, side * 3.57, 3.02, edge * .531, .039, 4.79, .045)
    piece('cap', 'gold', gold, vec(side * 3.582, 3.02 + edge * 1.865, 0), vec(.045, .262, .273))
  }
}

export function buildThreshold(parts) {
  const { place, spot, footprint, box, post, line, sample, vec, roof, moon, wash } = parts
  entrance(parts)
  for (const side of sides) place(side * 4.8, galleryCenter, -side * PI / 2, () => wing(parts, side))
  place(0, 22, 0, () => {
    footprint(4.5, .76)
    wash(0, 0, 6.5, 2.17)
    box('stone', ink, 0, .226, 0, 4.5, .452, .76)
    box('wood', jade, 0, 2.28, 0, 4.26, 3.76, .243)
    roof(4.5, 1.21, 4.22, .74, .32)
    moon(0, 2.573, .229, 1.17, true)
    for (const side of sides) {
      post('wood', cinnabar, side * 2.094, 2.29, 0, .124, 3.86)
      for (let tier = 0; tier < 3; tier++) {
        line('gold', gold, sample(18, ratio => vec(side * (.58 + ratio * 1.41),
          1.31 + tier * .087 + .29 * sin(PI * ratio) + .125 * cos(ratio * 9), .179)), .017)
      }
    }
    for (const level of [.534, 4.02]) box('gold', gold, 0, level, 0, 4.45, .072, .34)
  })
  spot('gallery', '甲子陈列馆', 0, 25, 2.6)
}

const script = '"Kaiti SC","STKaiti","Songti SC",serif'

function lettering(brush, words, left, top, size, width, color = '#ffe5a1') {
  brush.textAlign = 'center'
  brush.textBaseline = 'middle'
  brush.font = 'bold ' + size + 'px ' + script
  brush.fillStyle = color
  brush.fillText(words, left, top, width)
}

function plaques(root) {
  const vertices = [], coords = [], triangles = []
  const atlas = paint(1024, 1024, brush => {
    function panel(bounds, center, width, height, yaw, background, draw) {
      const [start, top, wide, tall] = bounds
      const [left, level, depth] = center
      const base = vertices.length / 3
      for (const rise of sides) {
        for (const across of sides) {
          const offset = across * width / 2
          vertices.push(left + offset * cos(yaw), level + rise * height / 2, depth - offset * sin(yaw))
          coords.push((start + (across > 0 ? wide - 1 : 1)) / 1024, 1 - (top + (rise < 0 ? tall - 1 : 1)) / 1024)
        }
      }
      triangles.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
      brush.save()
      brush.translate(start, top)
      brush.fillStyle = background
      brush.fillRect(0, 0, wide, tall)
      brush.lineWidth = 3
      brush.strokeStyle = '#dca155'
      brush.strokeRect(6, 6, wide - 12, tall - 12)
      draw(wide, tall)
      brush.restore()
    }
    panel([0, 0, 768, 176], [0, 5.87, gateDepth + 1.751], 4.31, .955, 0, '#172f3b',
      () => lettering(brush, '云 水 大 庭', 384, 93, 126, 641))
    panel([0, 176, 416, 112], [-4 + 1.17 * sin(boothYaw), 2.84, 39 + 1.17 * cos(boothYaw)], 1.93, .507, boothYaw, '#77251f',
      () => lettering(brush, '验帖 · 问询', 208, 59, 71, 362))
    panel([0, 288, 336, 512], [3.93 - .14 * sin(boothYaw), 1.55, 39 + .14 * cos(boothYaw)], 1.39, 2.18, -boothYaw, '#163c3b', () => {
      lettering(brush, '入园小记', 168, 69, 58, 292)
      for (const [index, words] of ['依次候灯验帖', '过山门，观甲子', '随祈福人入主帐', '听乐 · 祈福 · 静坐', '观演 · 逛集 · 放生'].entries()) {
        lettering(brush, words, 168, 161 + index * 68, 34, 291, '#fff2cd')
      }
    })
    for (const side of sides) {
      const west = side < 0
      const dye = west ? '#145449' : '#87291f'
      const caption = west ? '天干有十，地支有十二。干支依次相配，六十年一轮。' : '民俗以太岁纪年，每年一位值守。化太岁寄托辞旧迎安之愿。'
      panel([west ? 768 : 896, 0, 128, 456], [side * 4.8, 3.02, 29.077], .864, 3.03, 0, dye, () => {
        const title = west ? '六十甲子' : '十二生肖'
        for (const [index, glyph] of [...title].entries()) lettering(brush, glyph, 64, 76 + index * 103, 88, 101)
      })
      panel([0, west ? 800 : 864, 1024, 64], [side * 4.857, 4.926, galleryCenter], 6.45, .422, -side * PI / 2, dye,
        () => lettering(brush, caption, 512, 33, 35, 973))
      panel([344, west ? 466 : 508, 672, 42], [side * 4.215, .231, galleryCenter], 6.48, .363, -side * PI / 2, '#172f3b', () => {
        for (let column = 0; column < 6; column++) {
          const index = column + (west ? 0 : 6)
          lettering(brush, JIAZI[index].name[1] + animals[index], 56 + column * 112, 22, 27, 92)
        }
      })
    }
    panel([344, 558, 592, 112], [0, .91, 22.15], 2.26, .445, 0, '#172f3b',
      () => lettering(brush, '甲 子 陈 列 馆', 296, 61, 77, 508))
  })
  const geometry = new Three.BufferGeometry()
  geometry.setAttribute('position', new Three.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new Three.Float32BufferAttribute(coords, 2))
  geometry.setIndex(triangles)
  const signs = new Three.Mesh(geometry, new Three.MeshBasicMaterial({ map: atlas }))
  signs.name = '山门匾额与甲子图说'
  root.add(signs)
}

function paintings(root, side) {
  const days = side < 0 ? JIAZI.slice(0, 30) : JIAZI.slice(30)
  const columns = 10, width = 160, height = 258
  const texture = paint(columns * width, height * 3, brush => {
    days.forEach((day, index) => {
      const left = index % columns * width
      const top = Math.floor(index / columns) * height
      brush.fillStyle = index % 2 ? '#173b40' : '#692925'
      brush.fillRect(left, top, width, height)
      lettering(brush, day.name, left + 80, top + 107, 51, 122)
      lettering(brush, day.name + ' · ' + day.nayin, left + 80, top + 231, 22, 141)
    })
  })
  const panel = new Three.Mesh(new Three.PlaneGeometry(6.5, 3.15), new Three.MeshBasicMaterial({ map: texture }))
  panel.name = side < 0 ? '太岁像·甲子至癸巳' : '太岁像·甲午至癸亥'
  panel.userData.numbers = days.map(day => day.number)
  panel.position.set(side * 4.915, 3.055, galleryCenter)
  panel.rotation.y = -side * PI / 2
  root.add(panel)
  const brush = texture.image.getContext('2d')
  let next = 0, settled = 0
  function loadNext() {
    if (next >= days.length) return
    const index = next++
    const image = new Image()
    function finish() {
      settled++
      if (settled % 10 === 0) texture.needsUpdate = true
      loadNext()
    }
    image.onload = () => {
      brush.drawImage(image, index % columns * width + 12, Math.floor(index / columns) * height + 12, 136, 194)
      finish()
    }
    image.onerror = finish
    image.src = portrait(days[index])
  }
  loadNext()
  loadNext()
}

function handLight(host) {
  const hand = host.getObjectByName('hand-1')
  const wrist = host.getObjectByName('hand1')
  const ticket = new Three.Group()
  ticket.name = '验帖·朱印'
  host.add(ticket)
  const slip = new Three.Mesh(new Three.BoxGeometry(.186, .282, .015), new Three.MeshStandardMaterial({ color: pearl }))
  slip.position.set(0, .105, .045)
  const seal = new Three.Mesh(new Three.BoxGeometry(.086, .086, .019), new Three.MeshStandardMaterial({ color: cinnabar }))
  seal.position.set(0, .136, .045)
  seal.rotation.z = PI / 4
  ticket.add(slip, seal)
  const frame = new Three.Group()
  frame.name = '引路灯'
  host.add(frame)
  const shaft = new Three.CylinderGeometry(1, 1, 1, 8)
  const brass = new Three.MeshStandardMaterial({ color: gold, metalness: .38, roughness: .38, emissive: 0x452007 })
  const paper = new Three.MeshBasicMaterial({ color: 0xffc65b })
  const knot = new Three.MeshStandardMaterial({ color: cinnabar })
  const lamp = new Three.Group()
  frame.add(lamp)
  lamp.position.set(-.264, .544, .095)
  function rod(parent, material, left, height, depth, radius, length) {
    const mesh = new Three.Mesh(shaft, material)
    mesh.scale.set(radius, length, radius)
    mesh.position.set(left, height, depth)
    parent.add(mesh)
    return mesh
  }
  rod(frame, brass, -.098, .198, .035, .021, .794).rotation.set(.17, 0, .445)
  rod(lamp, brass, 0, -.063, 0, .012, .13)
  rod(lamp, paper, 0, -.299, 0, .151, .322)
  for (const side of sides) rod(lamp, brass, 0, -.299 + side * .164, 0, .168, .041)
  rod(lamp, knot, 0, -.556, 0, .024, .155)
  return (time, checking) => {
    frame.position.copy(hand.position)
    lamp.rotation.z = .108 * sin(time * 2.31)
    paper.color.setRGB(1, .59 + .07 * cos(3.42 * time), .116)
    ticket.visible = checking
    if (checking) {
      ticket.position.copy(wrist.position)
      ticket.rotation.set(-.21, -.48, .14 * cos(time * 3.1))
    }
  }
}

function procession(root, actor) {
  const line = new Three.Group()
  line.name = '候灯队列'
  root.add(line)
  const visitors = [26, 15, 30, 55, 8, 21].map((day, index) =>
    actor(line, '候灯山客·' + JIAZI[day].name, day, index % 2 ? '女' : '男', [.88, .81, .95, .84, .9, .79][index]))
  return (time, phase, progress) => {
    line.visible = phase !== 'free' && phase !== 'escort'
    if (!line.visible) return
    const advance = phase === 'intro' ? 0 : phase === 'queue' ? progress : 1
    for (const [index, visitor] of visitors.entries()) {
      const side = index % 2 ? 1 : -1
      const start = waiting[index]
      const pace = clamp((advance - index * .014) / .93, 0, 1)
      const march = pace + .008 * sin(10 * PI * pace)
      const stop = 23.42 + index * 1.049
      const depth = lerp(start, stop, march)
      const aside = smoothstep(gateDepth - depth, -.54, 3.29)
      const ready = smoothstep(40.2 - depth, .1, 1.09) * (1 - smoothstep(39 - depth, .1, 1.18))
      const wave = ((time + index * 1.62) % 9) / 1.72
      const walk = pace > 0 && pace < 1
      const viewing = smoothstep(pace, .929, 1)
      visitor.position.set(side * 3.135 * aside, .046, depth)
      visitor.rotation.y = PI + ready * .98 - side * lerp(.86 * sin(aside * PI), PI / 2, viewing)
      const hello = !walk && wave < 1 && !aside && index < 2
      visitor.userData.expression?.(hello ? 'joy' : 'idle')
      visitor.userData.pose(time * 1.21 + index, walk ? 'walk' : hello ? 'wave' : 'idle', wave)
    }
  }
}

const route = [[0, 25], [3.55, 24], [3.55, 20], [0, 16], [0, -7]]
const lengths = [0]
for (let index = 1; index < route.length; index++) {
  const [left, depth] = route[index]
  lengths.push(lengths[index - 1] + hypot(left - route[index - 1][0], depth - route[index - 1][1]))
}
const distance = lengths.at(-1)

function alongRoute(player, progress) {
  if (!player) return progress * distance
  let nearest = Infinity, travelled = 0
  for (let index = 1; index < route.length; index++) {
    const [left, depth] = route[index - 1]
    const across = route[index][0] - left, forward = route[index][1] - depth
    const span = lengths[index] - lengths[index - 1]
    const ratio = clamp(((player.x - left) * across + (player.z - depth) * forward) / (span * span), 0, 1)
    const gap = (player.x - left - across * ratio) ** 2 + (player.z - depth - forward * ratio) ** 2
    if (gap < nearest) {
      nearest = gap
      travelled = lengths[index - 1] + ratio * span
    }
  }
  return travelled
}

function routePoint(travelled, point) {
  let index = 1
  while (index < route.length - 1 && lengths[index] < travelled) index++
  const ratio = clamp((travelled - lengths[index - 1]) / (lengths[index] - lengths[index - 1]), 0, 1)
  const [left, depth] = route[index - 1]
  const offset = .88 * smoothstep(travelled, lengths[3], lengths[3] + 2.85) * smoothstep(distance - travelled, 0, 2.76)
  const target = lerp(depth, route[index][1], ratio)
  const { north, south } = crossings[0]
  const arch = sin(PI * clamp((target - north) / (south - north), 0, 1))
  point.set(lerp(left, route[index][0], ratio) - offset, .046 + .066 * arch, target)
}

function usher(guide) {
  const neck = guide.getObjectByName('neck')
  const front = new Three.Vector3(), back = new Three.Vector3()
  const lead = 1.93
  const skin = guide.getObjectByProperty('isSkinnedMesh', true)
  const shadow = guide.getObjectByName('足影')
  shadow.material = shadow.material.clone()
  skin.material = skin.material.clone()
  skin.material.transparent = true
  return (time, phase, progress, player) => {
    const escort = phase === 'escort'
    const travelled = escort ? alongRoute(player, progress) : 0
    const location = Math.min(distance, travelled + lead)
    routePoint(location, guide.position)
    guide.visible = phase !== 'free' && location < distance && (!escort || progress < 1)
    if (!guide.visible) return
    skin.material.opacity = smoothstep(distance - location, 0, 1.25)
    shadow.material.opacity = skin.material.opacity * .52
    if (escort) {
      routePoint(location - .48, back)
      routePoint(location + .48, front)
      const heading = atan2(front.x - back.x, front.z - back.z)
      const initial = atan2(-3.55, 1)
      guide.rotation.y = lerp(initial, heading, smoothstep(travelled, 0, .95))
      guide.userData.pose(time * 1.55, 'walk')
      neck.rotation.y += .72 * (1 - smoothstep(Math.abs(travelled - 10), 0, 1.85))
    } else {
      const welcome = phase === 'exhibit' || phase === 'gallery' && progress > .69
      guide.rotation.y = atan2((player?.x ?? 0) - guide.position.x, (player?.z ?? 25) - guide.position.z)
      const reply = (time % 5.85) / 1.87
      guide.userData.pose(time, welcome && reply < 1 ? 'wave' : 'idle', reply)
      neck.rotation.x += welcome ? .081 * sin(2.93 * time) : 0
    }
  }
}

export function thresholdCast(scene) {
  const root = new Three.Group()
  root.name = '山门·迎灯入园'
  scene.add(root)
  const browser = typeof Image !== 'undefined'
  if (browser) {
    plaques(root)
    for (const side of sides) paintings(root, side)
  }
  const plane = new Three.PlaneGeometry(1.55, 1.11).rotateX(-PI / 2)
  const shade = new Three.MeshBasicMaterial({
    map: browser ? washTexture() : null, color: 0x2b1910, transparent: true, opacity: .52, depthWrite: false
  })
  function actor(parent, name, index, gender, scale) {
    const guest = makeGuest(animals[index % 12], '#b53927', { day: JIAZI[index], gender })
    guest.name = name
    guest.scale.setScalar(scale)
    const shadow = new Three.Mesh(plane, shade)
    shadow.name = '足影'
    shadow.position.y = .008
    guest.add(shadow)
    parent.add(guest)
    return guest
  }
  const host = actor(root, '提灯人', 40, '男', 1.06)
  host.position.set(-1.6, .046, 39)
  const light = handLight(host)
  const guide = actor(root, '祈福人', 27, '女', 1.02)
  guide.userData.expression?.('joy')
  const escort = usher(guide)
  const queue = procession(root, actor)
  function animate(time, phase, progress, playerPosition) {
    const ratio = clamp(progress ?? 0, 0, 1)
    const gap = playerPosition ? hypot(playerPosition.x + 1.6, playerPosition.z - 39) : 10
    host.visible = gap < 28 && gap > .94
    if (host.visible) {
      const checking = phase === 'check'
      const facing = atan2((playerPosition?.x ?? 0) + 1.6, (playerPosition?.z ?? 39) - 39)
      host.rotation.y = phase === 'intro' || phase === 'queue' ? PI / 2 + .24 * sin(6 * PI * ratio) : facing
      const wave = (time % 5.4) / 1.76
      host.userData.expression?.(checking ? 'joy' : 'idle')
      host.userData.pose(time, checking ? 'ring' : wave < 1 ? 'wave' : 'idle', checking ? time % 3.4 / 3.4 : wave)
      light(time, checking)
    }
    queue(time, phase, ratio)
    escort(time, phase, ratio, playerPosition)
  }
  animate(0, 'intro', 0, { x: 0, z: 49 })
  return animate
}
