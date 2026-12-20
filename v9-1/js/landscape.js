const { PI, sin, cos, abs, min, max, exp, floor, pow } = Math
const turn = 2 * PI, shore = 432, margin = 96, span = 1280 + 2 * margin
const clamp = value => min(1, max(0, value))
const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value))
const mix = (start, end, amount) => start + (end - start) * amount

export { layer, wash, oval, glow, path, smooth, mix, clamp }

const climates = {
  金: ['#344e64', '#e5c79b', '#fff0c9', '#597878', '#173943', '#091f2b', '#edbe6f'],
  木: ['#346660', '#acc8aa', '#ffedb9', '#48887a', '#174b45', '#092929', '#bad579'],
  火: ['#39273e', '#db6d4b', '#ffd390', '#934c4b', '#482336', '#21192a', '#ff9149'],
  土: ['#705457', '#e2aa77', '#ffebbf', '#987463', '#563f3d', '#2a2228', '#ecad61'],
  水: ['#193554', '#69a0ae', '#dff5df', '#3e7383', '#16394f', '#071f34', '#9de5e6'],
  潮金: ['#113349', '#648788', '#ffdc91', '#315566', '#102e41', '#051826', '#ffca5a'],
  星河: ['#040919', '#142f57', '#82a9bc', '#203f60', '#102139', '#050d20', '#a6d5ff'],
  石隙: ['#142438', '#7299b3', '#ebffff', '#36566b', '#132a3b', '#060f1a', '#bcf4ff'],
  涌泉: ['#184f56', '#6bb3a5', '#f5f5ce', '#347976', '#0a3a43', '#041e2b', '#99ffdf'],
  归帆: ['#46597a', '#eea184', '#ffe6ad', '#587583', '#273e59', '#101e36', '#ffda93'],
  奔溪: ['#275061', '#8ab8b9', '#eff5dc', '#38707a', '#142f38', '#06141e', '#d1ffff'],
  玄海: ['#060912', '#23344a', '#aea799', '#263644', '#0d1825', '#03060d', '#e2c8a4'],
  灯: ['#160f24', '#692b3a', '#fc9960', '#552b3a', '#28182a', '#110f20', '#ffac52'],
  银: ['#425476', '#a0b4c0', '#fff6dd', '#63798c', '#2b3c56', '#121e36', '#f8edcb']
}

const scenes = {
  海中金: ['潮金', 'sea', 'sails', 'reed', 78],
  炉中火: ['灯', 'bowl', 'kiln', 'maple', 58],
  大林木: ['木', 'forest', 'grove', 'pine', 46],
  路旁土: ['土', 'plain', 'road', 'reed', 62],
  剑锋金: ['银', 'spire', 'cliffs', 'pine', 49],
  山头火: ['火', 'spire', 'beacon', 'maple', 88],
  涧下水: ['石隙', 'gorge', 'cleft', 'fern', 0],
  城头土: ['土', 'ridge', 'gate', 'pine', 79],
  白蜡金: ['银', 'bowl', 'sails', 'plum', 71],
  杨柳木: ['木', 'plain', 'bridge', 'willow', 54],
  泉中水: ['涌泉', 'bowl', 'falls', 'fern', 43],
  屋上土: ['土', 'bowl', 'roofs', 'plum', 54],
  霹雳火: ['灯', 'spire', 'storm', 'pine', 0],
  松柏木: ['木', 'spire', 'pines', 'pine', 60],
  长流水: ['归帆', 'plain', 'voyage', 'willow', 64],
  沙中金: ['金', 'dune', 'sand', 'reed', 67],
  山下火: ['火', 'ridge', 'village', 'pine', 45],
  平地木: ['木', 'plain', 'grove', 'fern', 85],
  壁上土: ['土', 'gorge', 'wall', 'maple', 0],
  金箔金: ['金', 'ridge', 'pagoda', 'maple', 95],
  覆灯火: ['灯', 'plain', 'lamps', 'willow', 40],
  天河水: ['星河', 'river', 'galaxy', 'pine', 65],
  大驿土: ['土', 'plain', 'post', 'willow', 71],
  钗钏金: ['银', 'river', 'bridge', 'plum', 80],
  桑柘木: ['木', 'bowl', 'village', 'mulberry', 63],
  大溪水: ['奔溪', 'rapids', 'torrent', 'pine', 0],
  沙中土: ['土', 'dune', 'sails', 'reed', 83],
  天上火: ['火', 'sea', 'sun', 'reed', 117],
  石榴木: ['木', 'ridge', 'roofs', 'fruit', 67],
  大海水: ['玄海', 'sea', 'home', 'reed', 38]
}

function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function layer(width, height, paint) {
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const brush = sheet.getContext('2d')
  brush.lineCap = brush.lineJoin = 'round'
  paint(brush)
  return sheet
}

function wash(brush, top, bottom, ...colors) {
  const tint = brush.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, index) => tint.addColorStop(index / (colors.length - 1), color))
  return tint
}

function oval(brush, left, top, width, height, color, angle = 0) {
  brush.fillStyle = color
  brush.beginPath()
  brush.ellipse(left, top, width, height, angle, 0, turn)
  brush.fill()
}

function glow(brush, left, top, width, height, color, opacity) {
  brush.save()
  brush.translate(left, top)
  brush.scale(width, height)
  const light = brush.createRadialGradient(0, 0, 0, 0, 0, 1)
  light.addColorStop(0, color)
  light.addColorStop(.34, color + '80')
  light.addColorStop(1, color + '00')
  brush.globalAlpha *= opacity
  brush.fillStyle = light
  brush.fillRect(-1, -1, 2, 2)
  brush.restore()
}

function path(brush, fill, stroke, weight, ...points) {
  brush.beginPath()
  brush.moveTo(points[0], points[1])
  for (let index = 2; index < points.length; index++) {
    const point = points[index]
    if (typeof point === 'number') brush.lineTo(point, points[++index])
    else if (point.length === 4) brush.quadraticCurveTo(...point)
    else brush.bezierCurveTo(...point)
  }
  if (fill) {
    brush.fillStyle = fill
    brush.fill()
  }
  if (stroke) {
    brush.lineWidth = weight
    brush.strokeStyle = stroke
    brush.stroke()
  }
}

function cloud(brush, random, left, top, breadth, height, shade) {
  for (let strand = 0; strand < 38; strand++) {
    const offset = random() * 2 - 1
    const radius = breadth * (.12 + random() * .63)
    const center = left + offset * breadth * .66
    const level = top + (random() - .5) * height + height * .24 * sin(offset * 5)
    const depth = height * (.04 + .4 * random())
    path(brush, shade + '09', strand % 9 ? null : shade + '36', .7,
      center - radius, level, [center, level - depth * 2, center + radius, level - depth],
      [center + radius * .3, level - depth, center - radius, level])
  }
}

function sky(brush, scene, random) {
  const { colors, motif, moon, night, terrain } = scene
  const [zenith, air, haze, jade, ink, dark, gold] = colors
  brush.translate(margin, 0)
  brush.fillStyle = wash(brush, -10, shore, zenith, air, haze)
  brush.fillRect(-margin, 0, span, shore + 1)
  if (night) {
    const galaxy = motif === 'galaxy'
    for (let index = 0; index < (galaxy ? 3300 : 410); index++) {
      const left = random() * span - margin
      const band = galaxy && index > 540
      const level = band ? 347 - left * .32 + 42 * sin(left / 213)
        + (random() + random() + random() - 1.5) * 86 : random() * 318
      if (band && index % 19 === 0) glow(brush, left, level, 98, 51, index % 3 ? '#6ebcff' : '#d4b5f6', .065)
      const size = .3 + random() ** 6 * 1.1
      oval(brush, left, level, size, size, index % 5 ? '#e9faff66' : '#ffe6bdbb')
      if (size > 1.36) glow(brush, left, level, 10, 10, gold, .56)
    }
  }
  const [sun, high, radius] = moon
  if (radius) {
    const light = night ? '#ffefcf' : '#fff2ba'
    glow(brush, sun, high, radius * 4.6, radius * 4.6, light, night ? .31 : .54)
    glow(brush, sun, high, radius * 1.48, radius * 1.48, light, .65)
    oval(brush, sun, high, radius, radius, wash(brush, high - radius, high + radius, '#fffbe7', light, haze))
    for (let fleck = 0; fleck < 420; fleck++) {
      const angle = random() * turn, length = random() ** .5 * (radius - 3)
      oval(brush, sun + length * cos(angle), high + length * sin(angle), 2.6, .85, jade + '0a')
    }
    if (motif === 'bridge' || motif === 'pagoda') {
      brush.strokeStyle = '#fff2bb98'
      brush.lineWidth = 1
      brush.beginPath()
      brush.arc(sun, high, radius + 12, 0, turn)
      brush.stroke()
    }
  }
  if (motif === 'storm') {
    let left = 835
    for (let level = 0; level < 345; level += 13) {
      const next = left + random() * 38 - 24
      glow(brush, left, level, 59, 46, '#ffbd82', .22)
      path(brush, null, '#ffdeae', 1.4, left, level, next, level + 13)
      if (random() < .25) path(brush, null, '#ffda9c95', .9, left, level, left + 41, level + 16, left + 34, level + 29, left + 74, level + 51)
      left = next
    }
  }
  for (let index = 0; index < (night ? 5 : 12); index++) {
    cloud(brush, random, random() * 1300, (night ? 212 : 70) + random() * 174,
      70 + random() * 250, 8 + random() * 29, index % 4 ? haze : gold)
  }
  if (terrain === 'gorge') glow(brush, 699, 202, 96, 374, '#e2ffff', .96)
  ridge(brush, scene, random, 0)
  ridge(brush, scene, random, 1)
  brush.fillStyle = wash(brush, shore, 735, motif === 'home' ? jade : haze, jade, ink, dark, dark)
  brush.fillRect(-margin, shore, span, 304)
  for (let stroke = 0; stroke < 1260; stroke++) {
    const depth = random() ** 1.6
    const left = random() * span - margin
    const top = shore + depth * 293
    oval(brush, left, top, 1 + random() ** 2 * (12 + depth * 64), .24 + depth * random(), stroke % 3 ? haze + '17' : dark + '25')
  }
}

function ridge(brush, scene, random, plane) {
  const { terrain, colors, motif } = scene
  const [, air, haze, jade, ink, dark, gold] = colors
  const [height, width] = {
    spire: [351, 64], forest: [290, 136], ridge: [267, 115], river: [201, 97],
    plain: [122, 172], bowl: [287, 155], sea: [68, 173], dune: [112, 157],
    gorge: [427, 244], rapids: [330, 126]
  }[terrain]
  const peaks = []
  const near = plane === 2
  const centers = near ? [0, 212, 355, 472, 992, 1150, 1340] :
    [0, 166, 322, 461, 561, 706, 889, 1074, 1221, 1370]
  for (const center of centers) {
    const distance = abs(center - 741) / 741
    const rise = height * (near ? .17 + distance : .43 + distance * .56)
    peaks.push([center + random() * 99 - 47, rise * (.67 + random() * .48), width * (.55 + .88 * random())])
  }
  const noise = Array.from({ length: span + 2 }, () => random() - .5)
  const edge = new Float32Array(span + 1)
  for (let index = 0; index <= span; index++) {
    const left = index - margin
    let rise = 0, grain = 0
    for (const [center, elevation, spread] of peaks) {
      const distance = abs(left - center) / spread
      rise = max(rise, elevation * exp(-distance * distance * .65))
    }
    for (let step = 64; step >= 1; step /= 2) {
      const start = floor(index / step)
      grain += mix(noise[start], noise[start + 1], index / step - start) * pow(step, .78) * 1.9
    }
    if (terrain === 'gorge') rise = 470 * (1 - exp(-max(0, abs(left - 699) - 16) / (near ? 127 : 86)))
    if (terrain === 'sea' && motif === 'home') rise *= .45
    const rugged = terrain === 'dune' ? .06 : min(1.6, rise / 95)
    const altitude = near ? rise : (plane ? .72 : .88) * rise + (plane ? 29 : 73) * min(1, height / 200)
    edge[index] = shore - max(0, altitude + grain * rugged - (near ? 36 : 0))
  }
  const summit = left => edge[min(span, max(0, floor(left + margin)))]
  const highest = Math.min(...edge)
  const tone = [air, jade, ink][plane]
  brush.save()
  brush.beginPath()
  brush.moveTo(-margin, shore)
  for (let index = 0; index <= span; index++) brush.lineTo(index - margin, edge[index])
  brush.lineTo(span - margin, shore)
  brush.fillStyle = wash(brush, highest, shore, tone, near ? ink : jade, near ? jade : air, near ? ink : haze)
  brush.globalAlpha = near ? 1 : plane ? .74 : .45
  brush.fill()
  brush.clip()
  for (let index = 0; index < (near ? 490 : 188); index++) {
    const left = random() * span - margin, top = summit(left) - 3
    const length = (shore - top) * (.18 + random())
    const skew = (left < 700 ? 1 : -1) * length * (.12 + random() * .35)
    const wide = 3 + random() ** 2 * 78
    const shade = summit(left + 8) > top + 4 && index % 3 ? haze : dark
    path(brush, shade + (near ? '13' : '0c'), null, 0, left, top, left + wide, top - wide,
      left + skew * .45 + wide * .44, top + length * .43, left + skew, top + length,
      left + skew * .29, top + length * .54)
    for (let line = 0; line < 6; line++) {
      const start = left + random() * wide * .64, level = summit(start) + random() ** 2 * 47
      const drop = min(163, length * random()) * .88
      path(brush, null, line ? shade + '1a' : gold + '45', .38 + random() * 1.25,
        start, level, [start + skew * .14, level + drop * .69, start + skew * .57, level + drop])
    }
  }
  brush.fillStyle = wash(brush, shore - min(140, height * .51), shore, haze + '00', haze + (near ? '4e' : 'ab'), haze + '25')
  brush.fillRect(-margin, shore - 145, span, 145)
  brush.restore()
  if (!near) return
  for (let left = -margin; left < span - margin; left += 1 + random() * 4) {
    const top = summit(left)
    if (top > shore - 8) continue
    if (random() < .62) path(brush, null, gold + '80', .8, left, top, left + 3, summit(left + 3))
    if (terrain !== 'sea' && terrain !== 'dune' && random() < .49) {
      const height = (4 + random() ** 2 * 17) * (terrain === 'forest' ? 2 : 1)
      fir(brush, left, top + 4, height, random, ink, jade)
    }
  }
  if (motif === 'falls' || motif === 'torrent') {
    const center = 369, top = summit(center) + 12
    for (let line = 0; line < 50; line++) {
      const left = center + random() ** 2 * 31
      path(brush, null, haze + '4a', random() * 1.8 + .2, left, top + random() * 14,
        [left + 23, top + 25, left - 17, 355, left + 30 + random() * 23, 426])
    }
    glow(brush, 408, 411, 136, 51, haze, .66)
  }
  if (motif === 'beacon') {
    const left = edge.indexOf(highest) - margin
    glow(brush, left, highest, 107, 108, '#ff932c', .95)
    path(brush, '#ffe5a0', null, 0, left - 5, highest, left + 7, highest - 31, left + 5, highest)
  }
}

function fir(brush, left, base, height, random, ink, leaf) {
  path(brush, null, ink, max(.7, height * .048), left, base, left - height * .045, base - height)
  for (let tier = 0; tier < 6; tier++) {
    const level = base - height * (.32 + tier * .127)
    const width = height * (.25 - tier * .031) * (.55 + random() * .66)
    path(brush, ink, null, 0, left - width, level, left - height * .04, level - height * .23, left + width, level - 1, left, level - 2)
    oval(brush, left + width * .39, level - height * .09, width * .74, height * .042, leaf + '9a', .21)
  }
}

function tree(brush, scene, random, left, base, size, kind) {
  const [, , haze, jade, ink, dark, gold] = scene.colors
  brush.save()
  brush.translate(left, base)
  brush.scale(size, size)
  const pine = kind === 'pine'
  const leaves = { maple: '#dc6739', fruit: '#df482c', plum: '#ffd3bb', mulberry: '#97af5d' }
  function bough(start, level, angle, length, width, depth) {
    const end = start + cos(angle) * length, top = level + sin(angle) * length
    const bend = start + (.35 + random() * .4) * (end - start) - width * .85
    const joint = mix(level, top, .51) + width * 1.3
    path(brush, dark, null, 0, start - width, level, [bend - width, joint, end, top - width * .37],
      end + width * .5, top, [bend + width * .6, joint + width, start + width, level])
    path(brush, null, gold + '75', max(.48, width * .13), start + width, level, [bend + width * .45, joint + width, end, top])
    if (depth > 0) {
      for (const side of [-1, 1]) {
        bough(end, top, angle * .73 - .36 + side * (.35 + random() * .66),
          length * (.59 + random() * .27), width * .61, depth - 1)
      }
      return
    }
    if (kind === 'willow') {
      for (let index = 0; index < 6; index++) {
        const root = end + random() * 23, drop = random() * 138 + 32
        path(brush, null, ink, 1.2, root, top, [root + 36, top + 35, root - 17, top + drop])
        for (let step = 0; step < 19; step++) {
          const ratio = step / 19
          oval(brush, root + 72 * ratio - 89 * ratio ** 2, top + 70 * ratio + (drop - 70) * ratio ** 2,
            1.5, 8, step % 4 ? ink : jade, ratio - .26)
        }
      }
      return
    }
    for (let tuft = 0; tuft < 12; tuft++) {
      const offset = random() - .5, center = end + offset * (pine ? 98 : 65)
      const rise = top - random() * (pine ? 16 : 50) + offset ** 2 * 66
      oval(brush, center, rise, pine ? 21 : 10, pine ? 8 : 12, tuft % 4 ? dark + 'eb' : ink)
      for (let leaf = 0; leaf < 19; leaf++) {
        const tip = center + (random() - .5) * 36, level = rise - random() * 14
        const color = leaf % 6 ? ink : leaf % 4 ? jade : gold + '9a'
        if (pine) path(brush, null, color, 1.3, center, rise, tip, level - 6)
        else oval(brush, tip, level, 2 + random() * 4, 1.9 + random() * 2,
          leaf % 3 ? color : leaves[kind] || haze, random() * PI)
      }
    }
  }
  bough(0, 0, -1.18, 124, 16, 4)
  bough(21, -67, -.48, 106, 8, 3)
  brush.restore()
}

function pavilion(brush, left, base, scale, tiers, colors) {
  const [, , haze, , ink, dark] = colors
  brush.save()
  brush.translate(left, base)
  brush.scale(scale, scale)
  for (let floor = 0; floor < tiers; floor++) {
    const width = 63 - floor * 6
    brush.fillStyle = dark
    brush.fillRect(-width * .61, -33, width * 1.22, 34)
    for (let pane = -4; pane <= 4; pane++) {
      brush.fillStyle = pane % 3 ? '#ffc370' : '#a25a37'
      brush.fillRect(pane * width * .116 - 2, -24, 4, 16)
    }
    path(brush, ink, haze, 1.3, -width, -41, [-width * .48, -28, -9, -60], 9, -60,
      [width * .48, -28, width, -41], [width * .71, -17, -width * .81, -29], -width, -41)
    for (let tile = -6; tile <= 6; tile++) path(brush, null, dark, 1, tile, -58, tile * width * .126, -32)
    brush.translate(0, -39)
  }
  path(brush, null, dark, 3, 0, -21, 0, -42)
  oval(brush, 0, -37, 3, 4, haze)
  brush.restore()
}

function rock(brush, random, left, base, width, height, colors) {
  const [, , haze, jade, ink, dark] = colors
  brush.save()
  brush.beginPath()
  brush.moveTo(left - width, base)
  for (let step = -12; step <= 12; step++) {
    const ratio = step / 12
    const top = base - (1 - abs(ratio) ** 2.5) * height * (.93 + .12 * random() + ratio * .26)
    brush.lineTo(left + width * ratio, top)
  }
  brush.closePath()
  brush.fillStyle = wash(brush, base - height, base, jade, ink, dark, dark)
  brush.fill()
  brush.strokeStyle = haze + '99'
  brush.lineWidth = 1.1
  brush.stroke()
  brush.clip()
  for (let cut = 0; cut < 70; cut++) {
    const start = left + (random() * 2 - 1) * width, top = base - random() * height
    path(brush, null, cut % 4 ? dark + '53' : haze + '22', random() ** 2 * 6 + .5, start, top, start - height * .27, top + height * random())
  }
  brush.restore()
}

function bank(brush, scene, random) {
  const { motif, colors, terrain } = scene
  const [, , haze, jade, ink, dark, gold] = colors
  brush.translate(margin, 0)
  ridge(brush, scene, random, 2)
  if (terrain === 'sea' || motif === 'voyage') {
    if (motif === 'home') return
    for (let sail = 0; sail < 3; sail++) {
      const left = 260 + sail * 89, height = 43 - sail * 11
      path(brush, ink, null, 0, left - 29, 426, left + 24, 426, left + 15, 431, left - 17, 431)
      path(brush, haze, ink, .7, left, 424, left, 424 - height, [left + 7, 419 - height * .4, left + height * .46, 422])
    }
    return
  }
  if (motif === 'cleft') return
  const base = motif === 'bridge' ? 393 : 414
  if (motif === 'bridge') {
    path(brush, dark, gold, 1.3, 187, 432, [425, 274, 656, 432], 607, 432, [419, 311, 248, 432])
    for (let step = 0; step <= 34; step++) {
      const ratio = step / 34, left = 187 + 469 * ratio, level = 432 - ratio * (1 - ratio) * 316
      path(brush, null, dark, 2, left, level, left, level - 9)
    }
    path(brush, null, ink, 2, 187, 423, [425, 265, 656, 423])
  }
  if (['post', 'road', 'sand', 'gate', 'wall'].includes(motif)) {
    path(brush, ink, null, 0, -96, 433, -96, 361, [242, 338, 564, 433])
    path(brush, gold, null, 0, 118, 360, [563, 385, 231, 393, 487, 432], 420, 432, [227, 381, 538, 389, 118, 360])
    if (motif === 'gate' || motif === 'wall') {
      brush.fillStyle = dark
      brush.fillRect(0, 369, 445, 53)
      for (let tooth = 0; tooth < 37; tooth++) brush.fillRect(tooth * 12, 363, 7, 7)
      pavilion(brush, 314, 370, 1, motif === 'gate' ? 2 : 1, colors)
    }
  }
  if (motif === 'grove' || motif === 'pines') {
    for (let index = 0; index < 65; index++) fir(brush, 60 + random() * 411, 426, random() ** 2 * 105 + 22, random, dark, jade)
  }
  if (['pagoda', 'post', 'lamps', 'roofs', 'village', 'kiln', 'bridge'].includes(motif)) {
    const count = motif === 'village' || motif === 'roofs' ? 6 : 1
    for (let index = 0; index < count; index++) {
      const left = 277 + index * 44, top = base - random() * 13
      glow(brush, left, top - 23, 120, 92, '#ff9a40', motif === 'kiln' ? .95 : .33)
      pavilion(brush, left, top, count > 1 ? .54 : .86, motif === 'pagoda' ? 5 : motif === 'post' ? 2 : 1, colors)
    }
    if (motif === 'kiln') {
      oval(brush, 370, 415, 52, 48, dark)
      oval(brush, 370, 415, 23, 28, '#ff7c28')
      glow(brush, 370, 410, 102, 94, '#ffab3a', .92)
    }
  }
  for (const side of [0, 1]) {
    const width = side ? 286 : 475
    for (let index = 0; index < 13; index++) {
      rock(brush, random, side ? 1280 - width * random() : width * random(), 432, 38 + random() * 60, random() * 24 + 11, colors)
    }
  }
}

function shoreFrame(brush, scene, random) {
  const { colors, foliage, motif } = scene
  const [, , haze, jade, ink, dark, gold] = colors
  brush.translate(margin, -110)
  if (foliage !== 'reed' && foliage !== 'fern') {
    tree(brush, scene, random, -68, 685, motif === 'pines' ? 1.54 : 1.25, foliage)
  }
  for (const side of [0, 1]) {
    brush.save()
    if (side) {
      brush.translate(1280, 0)
      brush.scale(-1, 1)
    }
    for (let step = 0; step < 12; step++) {
      rock(brush, random, step * 30 - 65, 747, 86 + random() * 27, (13 - step) * (side ? 8 : 15) * (.57 + random() * .54), colors)
    }
    for (let stalk = 0; stalk < 105; stalk++) {
      const left = random() * 279, base = 651 + left * .34 + random() * 44
      const height = (side ? 109 : 158) * random() * (1.43 - left / 296)
      const tip = left + (random() - .23) * height * .78
      const shade = stalk % 5 ? dark : ink
      path(brush, shade, stalk % 7 ? null : gold + '9a', .85, left, base,
        [left - 9, base - height * .68, tip, base - height], [left, base - height * .65, left + 5, base])
      if (foliage === 'reed' && stalk % 5 === 0) {
        for (let thread = 0; thread < 15; thread++) path(brush, null, thread % 3 ? gold + '9b' : haze + '90', 1.1,
          tip, base - height, tip + random() * 24, base - height - random() * 32)
      }
      if (foliage === 'fern') {
        for (let leaf = 0; leaf < 12; leaf++) oval(brush, mix(left, tip, leaf / 12), base - height * leaf / 12,
          12 - leaf * .7, 2, leaf % 3 ? ink : jade, leaf % 2 ? -.61 : .61)
      }
    }
    brush.restore()
  }
}

function skiff(brush, scene, random) {
  const [, , haze, , ink, dark, gold] = scene.colors
  brush.translate(160, 151)
  if (['falls', 'torrent', 'cleft'].includes(scene.motif)) {
    rock(brush, random, -10, 0, 104, 32, scene.colors)
    rock(brush, random, -82, 4, 67, 23, scene.colors)
    return
  }
  path(brush, dark, gold, 1.3, -135, -28, [-74, -11, 73, -15, 126, -34],
    [120, -20, 94, -3], [-8, 4, -102, -2], -135, -28)
  path(brush, null, '#956043', 2.3, -120, -19, [-17, 0, 111, -23])
  for (let rib = 0; rib < 13; rib++) {
    const left = -89 + rib * 6
    path(brush, null, rib % 4 ? '#60402c' : dark, 6.3, left - 7, -21, [left - 4, -77, left + 17, -57], left + 24, -17)
    path(brush, null, rib % 4 ? '#bc8c55' : gold, 1.1, left - 6, -22, [left - 4, -76, left + 17, -57])
  }
  path(brush, dark, haze, 1, -18, -17, [-9, -94, 10, -58, 11, -17])
  path(brush, null, '#b28c5e', 3, -146, -3, -43, -39)
  path(brush, ink, null, 0, -151, -1, -143, -9, -109, -15, -113, -10)
}

function pilgrim(brush, scene, clock, lift, light, chime, look) {
  const [, , haze, , ink, dark, gold] = scene.colors
  const hand = -60 - lift * 33, swing = sin(clock * 1.27) * 2
  brush.save()
  brush.translate(28, -3)
  path(brush, dark, null, 0, -45, -16, [-31, -25, -27, -28, -23, -52], [-13, -73, 1, -62],
    [7, -51, 8, -39], [37, -36, 34, -20], 19, -15)
  path(brush, wash(brush, -64, -16, '#bd6a44', '#75332d', dark), '#edb277', 1.2,
    -43, -18, [-21, -25, -29, -62, -9, -65], [4, -69, 5, -46], [10, -37, 24, -32], [-4, -39, -10, -20])
  path(brush, null, '#eda871', 1, -28, -21, [-12, -47, -21, -49, -9, -57])
  brush.save()
  brush.translate(-7, -70)
  const facing = 1 - 2 * look
  brush.rotate(-.16 * facing)
  oval(brush, facing, 0, 8.6, 10, '#e9b67c')
  oval(brush, -3 * facing, -4 + 3 * (1 - abs(facing)), 10, 10, dark)
  oval(brush, -5 * facing, -15, 5.7, 5.7, dark)
  path(brush, null, gold, 1.5, -15, -9, 6, -14)
  path(brush, dark, null, 0, -11 * facing, -4, [-7 * facing, 19, -23 * facing + swing, 30], [-11 * facing, 26, 2 * facing, 2])
  brush.restore()
  path(brush, '#9d4632', '#ffd08a', 1, -8, -60, [9, -44, 31, hand + 1], 34, hand + 9,
    [24, hand + 34, 12, -36], [-1, -35, -11, -47])
  path(brush, null, '#f9ca8f', 4.5, 31, hand + 5, 40, hand)
  brush.translate(40, hand)
  brush.rotate(.046 * swing + chime * .07)
  path(brush, null, '#dcae6b', 1.3, -7, 13, 0, 0, 7, 13)
  glow(brush, 0, 27, 110, 106, '#ff872b', .25 + .54 * light)
  glow(brush, 0, 27, 45, 45, '#ffac36', .6 + .38 * light)
  oval(brush, 0, 27, 11.5, 14.5, '#ff862d')
  oval(brush, 0, 27, 8, 14, '#ffdb76')
  oval(brush, 0, 27, 4 + light * 2, 11, '#fffbd2')
  for (const level of [12, 39]) {
    brush.fillStyle = '#6d3123'
    brush.fillRect(-7, level, 14, 3)
  }
  for (let bell = 0; bell < 7; bell++) {
    const left = (bell - 3) * 3.2
    const base = 49 + cos(bell - 3) * 3 + chime * sin(bell * 2)
    const tip = left + swing * .45 + chime * 3 * sin(clock * 8 + bell)
    path(brush, null, '#eb994f', .8, left * .64, 42, tip, base)
    oval(brush, tip, base, 1.45, 1.65, haze)
  }
  brush.restore()
}

function ripple(brush, left, top, radius, color, opacity, ratio = .129) {
  brush.globalAlpha = clamp(opacity)
  brush.strokeStyle = color
  brush.lineWidth = 1.24
  brush.beginPath()
  brush.ellipse(left, top, radius, radius * ratio, 0, .14, PI - .16)
  brush.moveTo(left - radius * cos(.45), top - radius * ratio * sin(.45))
  brush.ellipse(left, top, radius, radius * ratio, 0, PI + .45, turn - .49)
  brush.stroke()
  brush.globalAlpha = 1
}

function water(brush, scene, clock, pulse, high, left, base, chime, rise) {
  const { colors, moon, motif, marks } = scene
  const [, , haze, , , dark, gold] = colors
  const lamp = left + 68, home = motif === 'home'
  glow(brush, moon[0], 463, motif === 'cleft' ? 39 : 150, 118, gold, home ? .09 : .35 + pulse * .15)
  if (!scene.hall) glow(brush, lamp, base + 32, 50, 86, '#ffa02d', .32 + rise * .29)
  for (let index = 0; index < marks.length; index++) {
    const [offset, depth, length, phase] = marks[index]
    const flicker = sin(phase + clock * (1.2 + depth))
    const beam = index < 108, warm = !scene.hall && index >= 108 && index < 169
    const center = warm ? lamp : beam ? moon[0] : 640
    const spread = warm ? 23 : beam ? (motif === 'cleft' ? 24 : 51 + depth * 103) : 768
    const across = center + spread * offset + 7 * sin(phase + clock * .68)
    const level = (warm ? base : shore) + depth * (warm ? 151 : 292) + flicker * depth * (3 + pulse * 2)
    brush.globalAlpha = (.52 + .32 * flicker + .13 * high) * (warm ? .92 : beam && !home ? .76 : .3)
    oval(brush, across, level, (2 + length * (warm ? 17 : 45)) * (.87 + flicker * .28),
      .35 + depth * 1.33, warm ? '#ffbd5d' : beam ? gold : index % 3 ? haze : dark)
  }
  brush.globalAlpha = 1
  if (home) {
    for (let wave = 0; wave < 12; wave++) {
      const cycle = (clock * .062 + wave / 12) % 1
      const radius = (1 - cycle) ** 2 * 943 + 17
      for (let crest = 0; crest < 5; crest++) {
        const start = wave * 3.43 + crest * 1.27 + clock * .027
        brush.beginPath()
        for (let step = 0; step <= 26; step++) {
          const angle = start + step * .041
          const swell = radius * (1 + .046 * sin(7 * angle + wave) + .014 * sin(angle * 23 - clock * .41))
          brush.lineTo(lamp + cos(angle) * swell, base + .19 * sin(angle) * swell + 1.8 * sin(angle * 31 + clock))
        }
        brush.globalAlpha = sin(PI * cycle) * (.26 + pulse * .22 + rise * .24)
        brush.strokeStyle = cycle > .6 ? '#ffd78a' : '#9abcca'
        brush.lineWidth = .86 + .57 * cos(start)
        brush.stroke()
      }
    }
    brush.globalAlpha = 1
  }
  if (motif === 'falls') {
    glow(brush, lamp, base, 124, 36, gold, .74)
    for (let wave = 0; wave < 7; wave++) {
      const age = (clock * .24 + wave / 7) % 1
      ripple(brush, lamp, base, 219 * age, haze, (1 - age) * .87, .21)
    }
    for (let stream = 0; stream < 23; stream++) {
      const [offset, depth, length, phase] = marks[stream]
      const height = (13 + depth * 33) * (.61 + pulse * .55 + chime * .63 + .16 * sin(clock * 3 + phase))
      path(brush, null, '#ccfff982', .68 + length, lamp, base + 1, [lamp + offset * 19, base - height, lamp + offset * 68, base + 5])
    }
  }
  if (motif === 'torrent') {
    for (let strand = 0; strand < 148; strand++) {
      const [offset, depth, length, phase] = marks[strand]
      const start = (clock * (.23 + .07 * depth) + phase) % 1
      brush.globalAlpha = sin(start * PI) * (.36 + .49 * length)
      brush.beginPath()
      for (let step = 0; step <= 11; step++) {
        const distance = start + .023 * step
        const center = 639 + 129 * sin(distance * 7) + offset * (112 + 414 * distance)
        brush.lineTo(center + 8 * sin(distance * 28 + offset * 9), shore + distance ** 1.4 * 271)
      }
      brush.strokeStyle = strand % 4 ? '#eaffff' : gold
      brush.lineWidth = .6 + length * (3.9 + pulse * 2)
      brush.stroke()
    }
    brush.globalAlpha = 1
    brush.drawImage(scene.stones, -margin, shore)
    for (const [center, level, width] of scene.boulders) {
      for (let curl = 0; curl < 7; curl++) {
        const age = (clock * .62 + curl / 7) % 1
        brush.globalAlpha = .68 * sin(age * PI)
        const start = center - width - age * 22
        const top = level + shore + 23 * age
        path(brush, null, '#efffff', 1 + 2 * sin(age * PI), start, top - 17,
          [center - width * .87, top + 4, center + width * .38, top + 7, center + width, top - 10])
      }
    }
    brush.globalAlpha = 1
  }
  if (scene.hall) return
  for (let wave = 0; wave < 3; wave++) {
    const age = (clock * .147 + wave / 3) % 1
    ripple(brush, left, base + 2, 86 + age * 108, haze, (1 - age) * .48)
    if (chime > .001) ripple(brush, lamp, base, 13 + (1 - chime) * (226 + wave * 86), '#ffe3a3', chime * .8)
  }
}

function seasons(brush, scene, clock, weights) {
  const shades = ['#ffaba2', '#54cc98', '#ff8833', '#badcff']
  for (let season = 0; season < 4; season++) {
    const strength = weights[season]
    if (strength < .003) continue
    brush.globalAlpha = .157 * strength
    brush.fillStyle = shades[season]
    brush.fillRect(-margin, 0, span, 720)
    for (let index = 0; index < (season === 3 ? 79 : 36); index++) {
      const [offset, depth, length, phase] = scene.marks[index]
      const wind = sin(clock * .74 + phase)
      const left = 640 + offset * 740 + 48 * wind
      const level = (depth * 820 + clock * (17 + length * 24)) % 820 - 44
      brush.globalAlpha = strength * (.36 + length * .59)
      if (season === 1) {
        path(brush, null, '#d2f6e0', .94, left, level, left - 9, level + 31)
        const cycle = (clock * .8 + phase) % 1
        ripple(brush, left, 453 + depth * 234, 26 * cycle, '#cefffd', strength * (1 - cycle) * .66)
      } else {
        oval(brush, left, level, (season === 3 ? 1.9 : season ? 8 : 5) * (.5 + length),
          1 + length * 2, season === 3 ? '#fffdfa' : season ? '#ffad43' : '#ffd3cb', wind * 2.2)
      }
    }
  }
  brush.globalAlpha = 1
}

export function createLandscape(canvas, profile, { hall = false } = {}) {
  const brush = canvas.getContext('2d')
  const { number, name, element, nayin } = profile
  const [climate, terrain, motif, foliage, radius] = scenes[nayin] || [element, 'river', 'grove', 'pine', 66]
  const random = seeded(number * 7919 + name.charCodeAt(0) * 131 + name.charCodeAt(1))
  const night = ['星河', '玄海', '灯'].includes(climate)
  const moon = [terrain === 'gorge' ? 699 : 746 + random() * 114,
    motif === 'galaxy' ? 146 : 148 + random() * 86, radius * (.89 + .19 * random())]
  const colors = climates[climate]
  const scene = { terrain, motif, foliage, colors, night, moon, hall }
  const backdrop = layer(span, 736, context => sky(context, scene, random))
  const middle = layer(span, shore, context => bank(context, scene, random))
  const frame = layer(span, 639, context => shoreFrame(context, scene, random))
  const craft = hall ? null : layer(320, 161, context => skiff(context, scene, random))
  const mist = layer(820, 100, context => {
    for (let wisp = 0; wisp < 11; wisp++) {
      glow(context, 252 + random() * 315, 48 + random() * 17, 229, 13 + random() * 27, colors[2], .139)
    }
    cloud(context, random, 411, 52, 288, 19, colors[2])
  })
  if (motif === 'torrent') scene.stones = layer(span, 305, context => {
    context.translate(margin, 0)
    scene.boulders = [[759, 61, 62], [293, 126, 129], [977, 163, 113], [865, 186, 58], [467, 274, 151], [375, 283, 58]]
    for (const [left, base, width] of scene.boulders) {
      rock(context, random, left, base, width, width * .47, colors)
      glow(context, left, base, width * 1.5, 17, '#e7ffff', .61)
    }
  })
  scene.marks = Array.from({ length: 274 }, () => [random() * 2 - 1, random() ** 1.39, random() ** 2, random() * turn])
  const still = ['cleft', 'falls', 'torrent'].includes(motif)
  const weights = [0, 0, 0, 0]
  const offset = random() * turn
  let last = -1, breath = 0, pulse = 0, high = 0, lift = 0, light = 0, chime = 0
  return function draw({ time, progress = 0, energy = 0, bass = 0, treble = 0, ring = 0, phase = 'intro', season = -1 }) {
    const reset = last < 0 || time < last || time - last > 1
    const delta = reset ? 10 : time - last
    last = time
    const ease = (from, to, speed) => mix(from, to, 1 - exp(-delta * speed))
    breath = ease(breath, energy, 3.2)
    pulse = ease(pulse, bass, 4)
    high = ease(high, treble, 3.7)
    chime = max(ring, reset ? 0 : chime * exp(-delta * 1.9))
    lift = ease(lift, ({ intro: .12, quiet: .22, listen: .47, release: .72, wish: 1, ring: 1, season: .84, finish: .51 })[phase] ?? .5, 1.4)
    light = ease(light, ['wish', 'ring', 'finish'].includes(phase) ? 1 : phase === 'intro' ? .26 : .53, 1.24)
    for (let index = 0; index < 4; index++) weights[index] = ease(weights[index], season === index ? 1 : 0, 1.15)
    const drift = sin(time * .067 + offset), travel = smooth(progress)
    const zoom = 1.035 + .108 * sin(progress * PI) ** 2 + .019 * lift + .008 * breath
    const scale = max(canvas.width / 1280, canvas.height / 720) * zoom
    brush.save()
    brush.setTransform(scale * (number % 2 ? -1 : 1), 0, 0, scale, canvas.width / 2, canvas.height / 2)
    brush.translate(-640 + 11 * drift, -360 + 4 * sin(time * .048))
    brush.lineCap = brush.lineJoin = 'round'
    brush.drawImage(backdrop, -margin, 0)
    const [sun, top, size] = moon
    glow(brush, sun, top, size + 113, size + 113, colors[2], .08 + breath * .14 + chime * .21)
    if (motif === 'galaxy' || motif === 'cleft') {
      for (let ray = 0; ray < 8; ray++) {
        const center = sun + (ray - 4) * 9 + drift * 11
        path(brush, wash(brush, top, shore, '#daedff00', '#daedff16', '#daedff00'), null, 0,
          center, top, center - 84, shore, center + 6, shore)
      }
    }
    brush.globalAlpha = .52
    brush.drawImage(mist, 203 + 87 * drift, 250 + 13 * sin(time * .093))
    brush.globalAlpha = 1
    const pan = 24 * drift + 24 * (travel - .5)
    brush.drawImage(middle, pan - margin, 0)
    brush.save()
    brush.translate(pan - margin, shore)
    brush.scale(1, -.68)
    brush.globalAlpha = .45
    for (let row = 0; row < shore; row += 12) {
      const sway = (1.4 + row * .026) * sin(row * .18 + time * 1.54)
      brush.drawImage(middle, 0, shore - row - 12, span, 12, sway, -row - 12, span, 12.4)
    }
    brush.restore()
    brush.globalAlpha = .53 + .26 * breath
    brush.drawImage(mist, -179 - 85 * drift, 359, 1090, 108)
    brush.drawImage(mist, 693 + 71 * drift, 365)
    brush.globalAlpha = 1
    const voyage = motif === 'voyage'
    const left = voyage ? 385 + 488 * travel : still ? 598 + pan : 551 + 61 * drift + 97 * travel
    const base = (voyage ? 601 - travel * 96 : 573) + (still ? 0 : sin(time * 1.33) * 2.1)
    water(brush, scene, time, pulse, high, left, base, chime, light)
    if (!hall && (motif === 'galaxy' || motif === 'cleft')) {
      const hand = base - 63 - lift * 33, reach = left + 68
      const end = mix(top, hand, .65 + .35 * smooth(lift * 1.64))
      brush.globalAlpha = .18 + .48 * lift + .22 * chime
      path(brush, wash(brush, top, hand, '#edfaff00', '#afe6ff26', '#fff4bcbb'), null, 0,
        sun + pan - 41, top, sun + pan + 38, top, reach + 2, end, reach - 2, end)
      for (let line = 0; line < 5; line++) {
        const start = sun + (line - 2) * 12
        path(brush, null, '#ebfbff5a', .72, start, top + size, [start - 53 + 33 * drift, 295, reach + 14 * sin(time * .52 + line), 392, reach, end])
      }
      brush.globalAlpha = 1
      glow(brush, reach, end, 31, 33, '#fff3bd', lift * .83)
    }
    if (craft) {
      brush.save()
      brush.translate(left, base)
      if (!still) brush.rotate(.012 * sin(time * .94))
      brush.save()
      brush.scale(1, -.65)
      brush.globalAlpha = .44
      brush.drawImage(craft, -160, -151)
      brush.restore()
      brush.drawImage(craft, -160, -151)
      const look = voyage ? smooth((progress - .48) * 8) * (1 - smooth((progress - .71) * 8)) : 0
      pilgrim(brush, scene, time, lift, min(1, light + .21 * breath + .45 * chime), chime, look)
      brush.restore()
    }
    if (motif === 'lamps' || motif === 'village' || motif === 'kiln') {
      for (let lamp = 0; lamp < 7; lamp++) {
        const center = 191 + lamp * 55, level = 412 - (lamp % 3) * 11 - 64 * lift
        glow(brush, center, level, 38, 43, '#ff872d', .7 + .28 * breath)
        oval(brush, center, level, 4, 6, '#ffdf84')
      }
    }
    seasons(brush, scene, time, weights)
    brush.drawImage(frame, -margin + pan * 1.86, 110)
    brush.restore()
  }
}
