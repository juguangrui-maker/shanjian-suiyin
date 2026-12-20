import { layer, wash, oval, glow, path, smooth, mix, clamp } from './landscape.js'

const { PI, sin, cos, min, max, abs } = Math
const turn = PI * 2, sides = [-1, 1]
const ink = '#182436', bronze = '#773c26', gold = '#e6a648', silk = '#ffe7a2'
const jade = '#43c7ae', teal = '#0a5558', red = '#b62625', pearl = '#fff6d9'
const folios = new WeakMap()
const seasonalLines = [
  '春芽破土，愿所盼有始。', '夏荷听雨，愿身心清凉。',
  '秋叶归根，愿所行有成。', '冬雪覆山，愿家人安暖。'
]

export function blessingLine({ act, windowProgress, mood, prayer, personal, season }) {
  if (windowProgress == null || windowProgress < .029 || windowProgress > .966) return ''
  if (act === 0) {
    if (windowProgress < .34) return mood || '静听一水，安放此心。'
    if (windowProgress < .68) return personal?.words || '一灯初明，照见心愿。'
    return prayer || '愿心有所栖，夜有所安。'
  }
  if (act === 2) return windowProgress > .9 ? '二十四节气，愿你四季平安。' : seasonalLines[season] || ''
  if (act !== 1) return ''
  if (windowProgress < .13) return mood || '云从山起，灯自水来。'
  if (windowProgress < .235) return personal?.words || '轻放心事，静候灯明。'
  if (windowProgress < 1/3) return '云开一隙，愿光入怀。'
  if (windowProgress < .46) return '若愿，轻合双目。且听水声。'
  if (windowProgress < .58) return personal?.poem || '心灯不灭，风过亦明。'
  if (windowProgress < .69) return prayer || '愿来路清明，去处安稳。'
  if (windowProgress < .82) return '尘随流水去，明月照归途。'
  if (windowProgress < .91) return '岁灯为你长明。'
  return '一灯还座，静候同声。'
}

function sprite(width, height, paint, center = 0, level = 0) {
  const sheet = layer(Math.ceil(width * 1.5), Math.ceil(height * 1.5), brush => {
    brush.scale(1.5, 1.5)
    brush.translate(width / 2 - center, height / 2 - level)
    paint(brush)
  })
  return (brush, left = center, top = level) => brush.drawImage(sheet, left - width / 2, top - height / 2, width, height)
}

function pair(brush, paint) {
  for (const side of sides) {
    brush.save()
    brush.scale(side, 1)
    paint(brush, side)
    brush.restore()
  }
}

function jewel(brush, left, top, radius, color) {
  oval(brush, left, top, radius + 2.6, radius * 1.23 + 2.6, bronze)
  oval(brush, left, top, radius + 1.5, radius * 1.23 + 1.5, silk)
  oval(brush, left, top, radius, radius * 1.23, color)
  oval(brush, left - radius * .31, top - radius * .54, radius * .34, radius * .27, pearl, -.64)
}

function horn(brush) {
  const ivory = wash(brush, -98, 6, '#fff5c8', '#edba63', '#ad5627', '#ffde85')
  path(brush, ivory, bronze, 4, 38, -65, [67, -122, 130, -94, 124, -36],
    [120, 13, 65, 20, 66, -18], [66, -43, 94, -44, 90, -24],
    [84, -36, 73, -23, 81, -15], [103, 1, 120, -74, 65, -39], 38, -65)
  path(brush, null, silk, 3, 46, -67, [84, -115, 134, -73, 117, -28],
    [106, 2, 71, 5, 71, -18])
  for (const [left, top, bend, rise, end, base] of [
    [64,-84,64,-59,75,-47], [81,-89,77,-65,83,-49], [97,-86,89,-70,92,-49],
    [112,-75,97,-66,98,-44], [120,-60,104,-56,101,-37], [123,-43,110,-41,100,-27],
    [119,-25,108,-29,98,-20], [108,-8,104,-18,94,-15], [94,1,97,-8,90,-12]
  ]) {
    path(brush, null, '#995121', 2.3, left, top, [bend, rise, end, base])
    path(brush, null, '#fff1af', 1.6, left - 3, top, [bend - 3, rise, end - 2, base])
  }
}

function portrait(brush) {
  const hair = wash(brush, -56, 85, '#96b2b6', pearl, '#a9c4c8', '#628692')
  const skin = wash(brush, -41, 65, '#ffcc83', '#ffdfae', '#ef965c', '#ac5939')
  const metal = wash(brush, -110, -34, silk, '#a55726', gold, silk)
  oval(brush, 0, 0, 72, 81, ink)
  pair(brush, context => {
    horn(context)
    oval(context, 60, 12, 15, 23, '#da8154')
    oval(context, 62, 9, 9, 14, '#f9b777')
    jewel(context, 67, 35, 5, jade)
    path(context, hair, teal, 2, 35, -49, [86, -32, 38, 39, 77, 84],
      [41, 71, 43, 39, 38, 19])
  })
  oval(brush, 0, 1, 54, 61, skin)
  pair(brush, context => {
    glow(context, 34, 21, 21, 13, '#e45339', .54)
    path(context, hair, '#934b31', 1.7, 7, -10, [11, -28, 38, -15, 49, -29],
      [41, -10, 37, -13, 32, -9], [39, -9, 42, -11], [35, -3, 17, -11, 7, -10])
    path(context, null, pearl, 2.4, 11, -14, [23, -20, 39, -15, 46, -24])
    path(context, null, '#be6747', 1.1, 35, 9, 43, 6)
  })
  path(brush, red, null, 0, 0, -29, 4, -19, 0, -12, -4, -19)
  oval(brush, 0, 14, 10, 8, '#e98955')
  oval(brush, -1, 11, 7, 5, '#ffcf93')
  path(brush, null, '#8f382a', 3, -13, 27, [0, 40, 13, 27])
  path(brush, wash(brush, -102, -30, '#1a807b', '#0a404d', ink), metal, 4, -64, -34,
    -51, -83, [-15, -83, 0, -108], [15, -83, 51, -83], 64, -34, [0, -51, -64, -34])
  pair(brush, context => {
    path(context, jade, gold, 2.4, 10, -68, [32, -64, 47, -102], [52, -68, 20, -54])
    path(context, red, gold, 2.6, 35, -61, [58, -75, 63, -90], [67, -58, 50, -45])
    for (let bead = 1; bead <= 5; bead++) oval(context, bead * 10, -46 + bead ** 2 * .29, 3, 3, silk)
  })
  path(brush, metal, silk, 1.4, -66, -45, [0, -61, 66, -45], 63, -31, [0, -44, -63, -31], -66, -45)
  jewel(brush, 0, -105, 9, '#d44527')
  path(brush, red, silk, 3, 0, -98, [35, -63, 0, -36], [-35, -63, 0, -98])
  jewel(brush, 0, -65, 9, '#159b8a')
}

function whiskers(brush) {
  const silver = wash(brush, 19, 150, '#fffbe4', '#d6e6db', '#80a7ad', pearl)
  path(brush, silver, '#48717b', 2, -50, 18, [-17, 47, 17, 47, 50, 18],
    [60, 82, 27, 119, -6, 145], [1, 121, -55, 113, -50, 18])
  for (let lock = -4; lock <= 4; lock++) {
    const left = lock * 11
    path(brush, null, lock % 2 ? '#7194a777' : '#fffcecbb', 2.2, left, 44 - lock * lock,
      [left * 1.27, 74, left * .31 + 14, 112, left * .45, 130 - abs(left) * .46])
  }
  pair(brush, context => {
    path(context, silver, '#547784', 2, 3, 24, [36, -5, 47, 62, 65, 40],
      [54, 79, 18, 30, 3, 24])
    path(context, null, pearl, 2.5, 7, 24, [32, 17, 41, 58, 60, 47])
  })
}

function robe(brush) {
  const cloth = wash(brush, 41, 252, '#48c1ab', '#13565b', '#0b3848', '#187778')
  path(brush, cloth, silk, 3, -76, 55, [0, 10, 76, 55], [75, 145, 92, 181, 141, 226],
    [24, 268, -141, 226], [-98, 190, -87, 153, -76, 55])
  pair(brush, context => {
    path(context, teal, gold, 3, 26, 106, [47, 164, 91, 231], 117, 223,
      [62, 132, 63, 94])
    path(context, '#aa3027', silk, 2, 34, 53, 65, 53, [19, 133, -16, 158], -39, 144)
    path(context, null, '#81e1bd', 2.8, 19, 150, 44, 240)
    for (let row = 0; row < 3; row++) {
      path(context, null, row % 2 ? jade : gold, 2.3, 0, 201 + row * 10,
        [29, 171 + row * 10, 49, 211 + row * 8], [69, 172 + row * 8, 107, 197 + row * 10])
    }
  })
  path(brush, '#962522', gold, 3, -74, 133, [0, 149, 74, 133], 79, 154, [0, 172, -79, 154], -74, 133)
  jewel(brush, 0, 154, 13, jade)
  for (const side of sides) {
    path(brush, null, silk, 2, 0, 168, side * 16, 189)
    jewel(brush, side * 16, 190, 4.7, red)
  }
}

function sleeve(brush) {
  const fabric = wash(brush, -31, 124, '#48baa5', '#106369', '#082e46', '#105157')
  path(brush, fabric, silk, 3, -19, -17, [27, -39, 51, 3, 88, -30], 119, -9,
    [132, 52, 112, 111, 71, 121], [34, 129, 3, 83, -19, 38])
  path(brush, '#ab3126', gold, 2.8, 73, -20, [82, 53, 52, 90, 28, 94],
    41, 110, [87, 96, 104, 43, 93, -29])
  path(brush, ink, gold, 4, 92, -30, [147, -36, 122, 68, 70, 101],
    [97, 58, 95, -12, 92, -30])
  path(brush, null, jade, 3, -4, 33, [32, 63, 70, -9, 41, -5], [23, -4, 38, 20, 47, 5])
  path(brush, null, silk, 2, 0, 40, [30, 77, 80, 12, 64, -7])
  for (let bead = 0; bead < 7; bead++) oval(brush, 84 - bead ** 2 * 1.08, -9 + bead * 17, 2.8, 2.8, silk)
}

function lantern(brush) {
  const scarlet = wash(brush, -46, 46, '#9c1221', '#f13e23', '#ff672c', '#dc201c', '#8e1421')
  path(brush, null, silk, 2.7, -23, -41, 0, -81, 23, -41)
  oval(brush, 0, 0, 47, 46, bronze)
  oval(brush, 0, 0, 45, 45, scarlet)
  glow(brush, 0, 2, 35, 45, '#ffd463', .98)
  pair(brush, context => {
    for (const rib of [12, 28, 41]) {
      path(context, null, '#ffcb69', 1.8, rib * .39, -41, [rib * 1.23, -24, rib * 1.23, 24, rib * .39, 41])
    }
    for (const level of [-41, 41]) {
      path(context, teal, gold, 2.4, -1, level - 6, 24, level - 6, 24, level + 6, -1, level + 6)
      oval(context, 13, level, 3, 3, silk)
    }
  })
  path(brush, '#cc201e', silk, 2.6, 0, -24, 18, 0, 0, 24, -18, 0, 0, -24)
  path(brush, pearl, null, 0, 0, -15, [2, -7, 14, 4, 0, 11], [-13, 6, -4, -5, 0, -15])
  jewel(brush, 0, 49, 4, '#19aa94')
}

function cloudSeat(brush) {
  path(brush, wash(brush, -44, 41, '#fffbe2', '#a0ddd1', '#408592', '#215971'), silk, 2.5,
    -237, 8, [-192, 12, -193, -39, -148, -16], [-143, -43, -111, -51, -82, -27],
    [-50, -59, 5, -49, 19, -27], [74, -63, 103, -24, 105, -13],
    [129, -40, 167, -37, 175, -5], [199, 7, 204, -22, 245, -5],
    [198, -6, 202, 18, 153, 13], [149, 43, 93, 17, 66, 26],
    [20, 51, -20, 47, -75, 29], [-121, 23, -146, 40, -175, 14], [-201, 20, -221, 11, -237, 8])
  for (const [left, top, size] of [[-153, -1, .7], [-85, 3, .95], [6, 11, 1.12], [98, -4, .92], [157, -9, .6]]) {
    brush.save()
    brush.translate(left, top)
    brush.scale(size, size)
    path(brush, null, '#fffad1', 3, -86, 9, [-25, 6, -18, -41, 17, -22],
      [51, 2, -14, 22, 1, -6], [6, -13, 17, -8, 12, -4])
    path(brush, null, '#4a95a1', 2, -56, 14, [-5, -6, -2, 32, 41, 1])
    brush.restore()
  }
}

function lambFace(brush) {
  const milk = wash(brush, -64, 56, '#fdfdf0', '#ffe9bd', '#d48159')
  pair(brush, context => {
    path(context, pearl, bronze, 2, 44, -14, [65, -29, 72, -7, 98, -14],
      [90, 7, 62, 16, 46, 3])
    path(context, '#ee987a', null, 0, 53, -7, 84, -7, [73, 5, 55, 1])
    context.save()
    context.translate(23, -4)
    context.scale(.51, .58)
    horn(context)
    context.restore()
  })
  oval(brush, 0, 4, 62, 53, bronze)
  oval(brush, 0, 4, 60, 51, milk)
  oval(brush, 0, 22, 39, 30, '#fff4d9')
  pair(brush, context => {
    oval(context, 38, 22, 11, 6, '#f6917a')
    path(context, null, '#72371e', 2.7, 0, 29, [5, 38, 13, 29])
  })
  path(brush, '#66311d', bronze, 2, -7, 22, [0, 18, 7, 22], [0, 35, -7, 22])
  for (const [left, top, size] of [[-42,-26,21],[41,-27,22],[23,-40,22],[-21,-42,23],[1,-33,26]]) {
    oval(brush, left, top + 3, size, size, '#d79c66')
    oval(brush, left, top, size, size, pearl)
    oval(brush, left - 4, top - 8, size * .5, size * .44, '#ffffff')
  }
  path(brush, null, '#d6b981', 3, 19, -22, [-7, -3, -21, -37, 0, -38], [10, -39, 10, -27, 3, -29])
  jewel(brush, 0, -7, 4.6, red)
}

function lambBody(brush) {
  const wool = wash(brush, -44, 44, '#fffef1', '#ffeec8', '#d6a273')
  oval(brush, 0, 0, 66, 43, wool)
  for (let curl = 0; curl < 13; curl++) {
    const angle = curl / 13 * turn
    const left = 54 * cos(angle), level = 31 * sin(angle)
    oval(brush, left, level + 2, 18, 16, '#ab734b')
    oval(brush, left, level, 19, 16, wool)
    oval(brush, left - 4, level - 6, 8, 5, '#fffdf0')
  }
  path(brush, '#1c8d86', gold, 2.4, -42, -42, [-4, -52, 32, -36], 24, 13, -9, 27, -42, 9, -42, -42)
  path(brush, null, silk, 2, -31, -31, -32, 5, -10, 17, 14, 6, 20, -21)
  jewel(brush, -12, -3, 9, red)
}

function eyes(brush, clock, animal, bow) {
  const blink = smooth((cos(clock * 1.43 + (animal ? 1.93 : 0)) - .969) / .031)
  const open = 1 - max(blink, bow)
  pair(brush, context => {
    context.translate(animal ? 26 : 24, animal ? 8 : 4)
    if (open > .05) {
      context.save()
      context.scale(1, open)
      oval(context, 0, 0, animal ? 9 : 8, animal ? 12 : 6, '#47251a')
      oval(context, 0, -1, animal ? 7 : 5, animal ? 10 : 5, '#1e1820')
      oval(context, -2, animal ? -5 : -2, animal ? 3.5 : 2.2, animal ? 3.7 : 2.3, '#ffffff')
      if (animal) oval(context, 3, 4, 1.9, 1.9, '#fff7b7')
      context.restore()
    }
    path(context, null, bronze, animal ? 3.6 : 2.6, -10, 0, [0, 6 - open * (animal ? 24 : 16), 10, -2])
  })
}

function companion(brush, art, left, base, size, clock, blessing) {
  const bounce = sin(clock * 2.32)
  brush.save()
  brush.translate(left, base)
  brush.scale(size, size)
  glow(brush, 0, -81, 203, 188, '#ffbf58', .22 + blessing * .48)
  brush.save()
  brush.translate(-6, -2)
  brush.scale(.66, .66)
  art.cloud(brush)
  brush.restore()
  brush.translate(-14, -80 - abs(bounce) * (9 + 11 * blessing))
  for (let leg = 0; leg < 4; leg++) {
    const hoof = (leg < 2 ? -37 : 42) + (leg % 2 ? 8 : -8)
    const step = sin(clock * 2.32 + leg * 2.4)
    brush.save()
    brush.translate(hoof, 19)
    brush.rotate(.19 * step + .21 * bounce)
    oval(brush, 0, 19, 10, 23, '#ffd7a2')
    oval(brush, 0, 39, 10, 9, bronze)
    brush.restore()
  }
  oval(brush, -72, -8 + bounce * 8, 16, 18, pearl)
  art.fleece(brush)
  brush.translate(43, -42 + 6 * sin(clock * 1.43))
  brush.rotate(-.12 + .104 * sin(clock * 1.49))
  path(brush, null, red, 9, -41, 39, [0, 72, 38, 39])
  jewel(brush, 0, 65, 10, gold)
  path(brush, null, bronze, 2.5, -8, 70, 8, 70)
  art.lamb(brush)
  eyes(brush, clock, true, 0)
  brush.restore()
}

function sleeveAngle(clock, carries, lift, blessing) {
  const reach = carries ? -.02 - .67 * lift : .28 - .77 * blessing
  return reach + .045 * sin(clock * 1.16 + (carries ? 1 : -1))
}

function guardian(brush, art, clock, lift, bow, blessing, pulse) {
  const sway = sin(clock * 1.12)
  brush.save()
  brush.translate(0, 236)
  brush.scale(1.17, 1)
  art.cloud(brush)
  brush.restore()
  art.robe(brush, 0, 133)
  for (const side of sides) {
    const carries = side === 1
    const angle = sleeveAngle(clock, carries, lift, blessing)
    brush.save()
    brush.translate(side * 61, 83)
    brush.scale(side, 1)
    brush.rotate(angle)
    art.arm(brush, 46, 42)
    brush.translate(111, -14)
    brush.rotate(-angle)
    if (carries) {
      brush.save()
      brush.rotate(.073 * sway + .025 * sin(clock * 2.17))
      brush.translate(0, 81)
      glow(brush, 0, 0, 156, 165, '#ff7927', .5 + .32 * blessing + pulse * .16)
      art.lamp(brush)
      glow(brush, 0, 2, 48, 44, '#ffd65a', .18 + .26 * pulse)
      brush.translate(0, 54)
      brush.rotate(.16 * sin(clock * 1.12 - .65))
      path(brush, red, '#ffba4d', 1.6, 0, 0, [11, 13, 2, 25, 10, 41], -8, 42, [-3, 26, -12, 11, 0, 0])
      path(brush, null, gold, 3, -6, 12, 6, 12)
      brush.restore()
      oval(brush, -3, 0, 13, 12, '#edab76')
      for (let finger = 0; finger < 3; finger++) oval(brush, finger * 6 - 5, -1, 3.8, 8.6, '#ffd09a', -.14)
    } else {
      brush.rotate(.25 - blessing * .78)
      path(brush, '#f7b678', bronze, 1.8, -9, -9, [9, -25, 17, -20, 6, -12],
        [17, -10, 41, -22, 39, -13], [34, 4, 13, 12, -7, 7])
      path(brush, null, '#ffdeae', 3.8, 12, -11, [26, -12, 35, -17])
      glow(brush, 23, -29, 65, 67, '#ffdc70', .2 + .79 * blessing)
      oval(brush, 22, -26, 3.4 + blessing * 5, 3.4 + blessing * 5, pearl)
    }
    brush.restore()
  }
  brush.save()
  brush.translate(0, 13 * bow + 2 * sway)
  brush.rotate(.028 * sin(clock * .92))
  art.face(brush, 0, -12)
  eyes(brush, clock, false, bow)
  brush.rotate(.045 * sin(clock * 1.09) + .07 * bow)
  art.beard(brush, 0, 73)
  brush.restore()
}

function floret(brush, left, top, size) {
  brush.save()
  brush.translate(left, top)
  brush.scale(size, size)
  const petal = wash(brush, -24, 0, '#fff8dd', '#ffb2ac', '#dc5252')
  for (let petalIndex = 0; petalIndex < 5; petalIndex++) {
    brush.rotate(turn / 5)
    path(brush, petal, '#ffd8bc', 1, 0, 0, [-18, -9, -9, -29, 0, -21], [10, -29, 18, -8, 0, 0])
    path(brush, null, silk, 1.3, 0, 0, -2, -11)
    oval(brush, -2, -10, 2, 2, '#fff5a0')
  }
  oval(brush, 0, 0, 5, 5, gold)
  brush.restore()
}

function maple(brush, left, top, size, angle) {
  brush.save()
  brush.translate(left, top)
  brush.rotate(angle)
  brush.scale(size, size)
  for (let blade = -2; blade <= 2; blade++) {
    brush.save()
    brush.rotate(blade * .68)
    const length = 48 - abs(blade) * 8
    path(brush, wash(brush, -length, 0, '#ffce63', '#ea5019', '#a0201d'), '#ffab57', 1,
      0, 0, -11, -16, -7, -16, -9, -25, -6, -24, 0, -length, 7, -23, 9, -25, 7, -14, 11, -17, 0, 0)
    path(brush, null, '#ffd474', 1, 0, 0, 0, -length * .8)
    brush.restore()
  }
  path(brush, null, gold, 2, 0, 0, 0, 19)
  brush.restore()
}

function branch(brush, season) {
  const winter = season === 3
  const autumn = season === 2
  path(brush, '#251e30', '#d69955', 2, -5, 409, [66, 366, 104, 264, 135, 219],
    235, 185, 330, 89, 255, 183, 380, 148, 247, 198, 142, 239, [112, 291, 96, 379, -5, 479])
  path(brush, null, '#513447', 10, 98, 284, 82, 177, 132, 92)
  path(brush, null, '#211e2b', 5, 117, 119, 109, 60, 130, 29)
  for (const [left, top, angle] of [[67,333,-2],[93,268,-.03],[90,197,-2.3],[120,126,-.68],
    [138,242,.46],[167,214,-1.4],[216,199,-1.12],[270,156,-.03],[291,132,-1.28],[321,170,.34]]) {
    brush.save()
    brush.translate(left, top)
    brush.rotate(angle)
    path(brush, null, ink, 4, 0, 0, 43, -22, 94, -27)
    path(brush, null, winter ? '#effaff' : gold, winter ? 7 : 1.3, 0, -4, 43, -25, 94, -30)
    for (let bud = 0; bud < 4; bud++) {
      const across = 23 + bud * 20, rise = -17 - bud * 4
      const tilt = bud % 2 ? .89 : -.87
      if (winter) {
        oval(brush, across, rise - 10, 16, 6, '#f3fbff', -.18)
        if (bud === 2) floret(brush, across, rise, .53)
      } else if (autumn) {
        maple(brush, across, rise, .64 + .15 * sin(left + bud), tilt + 1.21)
      } else {
        oval(brush, across + 9, rise, 28, 8, bud % 2 ? '#8dcc81' : '#d3ed8e', tilt)
        path(brush, null, '#fff8ad', 1, across - 5, rise - 17 * sin(tilt), across + 24, rise + 17 * sin(tilt))
        if (bud % 2) floret(brush, across - 7, rise - 12, .64 + .13 * sin(top))
      }
    }
    brush.restore()
  }
  if (winter) {
    path(brush, null, '#cfeaff', 12, -5, 405, [63, 364, 101, 258, 135, 216], 234, 181, 326, 89)
    path(brush, null, '#ffffff', 7, 245, 184, 380, 144)
  }
}

function lotus(brush) {
  for (const [left, top, size] of [[92, 375, .64], [275, 457, .94], [99, 515, 1.24]]) {
    brush.save()
    brush.translate(left, top)
    brush.scale(size, size)
    oval(brush, 0, 13, 134, 40, '#062d3c')
    oval(brush, 0, 0, 139, 44, wash(brush, -44, 47, '#6acd98', '#177569', '#0a3743'))
    for (let vein = 0; vein < 17; vein++) {
      const angle = turn * vein / 17
      path(brush, null, '#9ef2c99c', 1.5, 0, 3, [36 * cos(angle), 15 * sin(angle), 131 * cos(angle), 42 * sin(angle)])
    }
    oval(brush, 38, 9, 8, 4, '#d1ffff')
    brush.restore()
  }
  for (const [left, top, size] of [[111,219,.64],[229,322,1],[64,399,.44]]) {
    path(brush, null, '#35836d', 6, left, top, [left + 22, top + 71, left - 17, top + 142])
    brush.save()
    brush.translate(left, top)
    brush.scale(size, size)
    glow(brush, 0, -45, 140, 120, '#ffd894', .46)
    for (let tier = 0; tier < 3; tier++) {
      for (let index = -2; index <= 2; index++) {
        brush.save()
        brush.rotate(index * (.37 + tier * .18))
        const height = 109 - tier * 22 + abs(index) * 5
        const pigment = wash(brush, -height, 3, '#fb6688', '#ffccd1', '#fff9d2', '#e2956a')
        path(brush, pigment, '#fff4c8', 1.5, 0, 0, [-50, -25, -16, -height * .64, 0, -height],
          [23, -height * .58, 47, -24, 0, 0])
        path(brush, null, '#ffedce', 1.3, 0, 0, [-8, -44, 0, -height * .94])
        brush.restore()
      }
    }
    brush.restore()
  }
}

function ornaments(brush, art, clock, season, weight) {
  if (weight <= .002) return
  if (!art.scenery[season]) {
    art.scenery[season] = sprite(454, 604, context => {
      if (season === 1) lotus(context)
      else branch(context, season)
    }, 227, 302)
  }
  for (const side of sides) {
    brush.save()
    brush.globalAlpha *= weight
    const opposite = side === (season % 2 ? -1 : 1)
    const scale = opposite ? .56 : .88
    brush.translate(side === 1 ? 0 : 1280, 705 + 25 * (1 - weight))
    brush.scale(side * scale, scale)
    brush.rotate(.024 * sin(clock * .78 + season))
    art.scenery[season](brush, 227, -302)
    brush.restore()
  }
}

function folio(canvas) {
  if (!folios.has(canvas)) {
    folios.set(canvas, {
      face: sprite(262, 228, portrait, 0, -12),
      beard: sprite(146, 165, whiskers, 0, 73),
      robe: sprite(300, 250, robe, 0, 133),
      arm: sprite(190, 189, sleeve, 46, 42),
      lamp: sprite(106, 154, lantern, 0, -13),
      cloud: sprite(510, 120, cloudSeat),
      fleece: sprite(174, 106, lambBody),
      lamb: sprite(207, 149, lambFace),
      flash: sprite(40, 40, context => {
        glow(context, 0, 0, 19, 19, '#ffad4b', .76)
        path(context, pearl, null, 0, 0, -10, 1.6, -2, 7, 0, 1.6, 2, 0, 10, -1.6, 2, -7, 0, -1.6, -2)
      }),
      scenery: [], seasons: [0, 0, 0, 0],
      energy: 0, high: 0, bass: 0, echo: 0
    })
  }
  return folios.get(canvas)
}

function blessingWater(brush, art, clock, left, base, strength, tint, dust) {
  brush.save()
  brush.translate(left, base)
  glow(brush, 0, 5, 462, 62, tint, .19 + .29 * strength)
  for (let ring = 0; ring < 5; ring++) {
    const age = (clock * .136 + ring * .2) % 1
    const radius = 60 + age * 464
    brush.globalAlpha = sin(PI * age) * (.24 + .42 * strength)
    brush.strokeStyle = ring % 2 ? tint : silk
    brush.lineWidth = 1.5 + art.bass
    for (const side of sides) {
      brush.beginPath()
      const angle = side * PI * .5
      brush.ellipse(0, 0, radius, radius * .117, 0, angle - 1.38, angle + 1.38)
      brush.stroke()
    }
  }
  brush.restore()
  for (let mote = 0; mote < 108; mote++) {
    const side = mote % 2 ? -1 : 1
    const seed = mote * 2.39996
    const age = (mote * .613 + clock * (.078 + .005 * (mote % 7))) % 1
    const across = left + side * (195 + 415 * age + 42 * sin(seed + clock * .6))
    const rise = 78 + 118 * (1 + cos(seed * 4)) + 90 * strength
    const top = base - rise * sin(age * PI) + 30 * sin(age * turn + seed)
    const amount = sin(age * PI)
    const size = 1.7 + sin(seed) + art.high * .6
    if (dust > .01) {
      brush.globalAlpha = amount * dust * .9
      oval(brush, across, top, size * 1.34, size * 3, '#181324', seed + clock * .65)
    }
    brush.globalAlpha = amount * (1 - dust) * (.44 + strength * .49)
    if (mote % 5) oval(brush, across, top, size, size * 1.14, mote % 3 ? silk : tint)
    else art.flash(brush, across, top)
    brush.globalAlpha = amount * .45
    oval(brush, left + side * (57 + 470 * age), base + 22 + 91 * age + 11 * sin(seed), size * 5, 1.6, tint)
  }
  brush.globalAlpha = 1
}

function stoles(brush, clock, strength) {
  for (const side of sides) {
    brush.save()
    brush.scale(side, 1)
    const swell = 49 * sin(clock * .75 + side)
    const trail = 305 + 113 * strength
    const tail = 130 + swell + 25 * sin(clock * 1.1)
    path(brush, wash(brush, -10, 195, '#ffbd5d', '#af2523', '#df4839', '#ffc058'), silk, 1.6,
      44, 67, [184, -58, 221, tail + 92, trail, tail],
      [trail - 32, tail + 27, trail - 62, tail + 32],
      [192, tail + 78, 173, -14, 44, 89])
    path(brush, null, '#ffdb8a', 1.4, 54, 71, [171, -40, 239, tail + 124, trail - 31, tail + 16])
    brush.restore()
  }
}

function benediction(brush, art, left, top, target, level, clock, intensity, tint) {
  if (intensity < .002) return
  brush.save()
  const crest = min(top, level) - 65 + 16 * sin(clock * .83)
  const middle = (left + target) * .5 - 26
  const pigment = brush.createLinearGradient(left, top, target, level)
  pigment.addColorStop(0, '#fff6c9')
  pigment.addColorStop(.63, tint)
  pigment.addColorStop(1, '#ffebaa')
  for (let band = 0; band < 4; band++) {
    const bend = crest + 12 * band + 12 * sin(clock * 1.2 + band)
    brush.globalAlpha = intensity * (band === 0 ? .78 : .31)
    path(brush, null, pigment, band === 0 ? 2.6 : 1.4, left, top, [middle, bend, target, level])
    for (let thread = 0; thread < 5; thread++) {
      const age = (clock * .52 + band * .067 + thread / 5) % 1
      const start = (1 - age) ** 2, end = age ** 2, curve = 2 * age * (1 - age)
      const across = left * start + middle * curve + target * end
      const rise = top * start + bend * curve + level * end
      brush.globalAlpha = intensity * sin(age * PI)
      if (thread === 0) art.flash(brush, across, rise)
      else oval(brush, across, rise, 2.4, 2.4, pearl)
    }
  }
  brush.globalAlpha = intensity
  glow(brush, target, level, 56, 39, '#ffd76b', .81)
  art.flash(brush, target, level)
  brush.restore()
}

function votiveLights(brush, art, clock, ratio, tint) {
  for (let index = 0; index < 7; index++) {
    const across = 103 + index * 178 + 47 * sin(clock * .19 + index)
    const rise = smooth((ratio - index * .057) / .19)
    const level = 577 - rise * (73 + 24 * cos(index * 2.1)) + 4 * sin(clock * 1.22 + index)
    const size = .57 + .12 * sin(index * 3.56)
    brush.save()
    brush.translate(across, level)
    brush.scale(size, size)
    brush.globalAlpha = rise * (1 - smooth((ratio - .82) / .17))
    glow(brush, 0, -12, 90, 94, '#ff9932', .81)
    for (const side of sides) {
      path(brush, tint, silk, 1.9, 0, 3, [side * 8, -12, side * 44, -16], [side * 30, 6, 0, 3])
    }
    path(brush, pearl, gold, 1.2, 0, -3, [-16, -10, 3, -24, 3 * cos(clock + index), -32], [12, -12, 10, -9, 0, -3])
    glow(brush, 0, 13, 44, 7, '#ffc460', .91)
    art.flash(brush, 0, -14)
    brush.restore()
  }
}

function reveal(brush, elapsed) {
  if (elapsed >= 1.62) return
  const open = smooth(elapsed / 1.62)
  const width = 640 * open, height = 360 * open
  brush.fillStyle = '#030813'
  brush.beginPath()
  brush.rect(0, 0, 1280, 720)
  brush.rect(640 - width, 360 - height, width * 2, height * 2)
  brush.fill('evenodd')
  if (open > 0) {
    brush.globalAlpha = sin(open * PI)
    brush.strokeStyle = silk
    brush.lineWidth = 2.5
    brush.strokeRect(640 - width, 360 - height, width * 2, height * 2)
  }
}

export function lightScript(canvas, shot, signals) {
  const { act, windowProgress, personal } = signals
  if (windowProgress == null) return
  const brush = canvas.getContext('2d')
  const art = folio(canvas)
  const clock = shot.time, ratio = clamp(windowProgress)
  const reset = art.act !== act || !Number.isFinite(art.time) || clock < art.time || clock - art.time > 1 || ratio < art.progress
  const delta = reset ? 12 : clock - art.time
  const ease = (from, to, speed) => mix(from, to, 1 - Math.exp(-delta * speed))
  art.time = clock
  art.act = act
  art.progress = ratio
  art.energy = ease(art.energy, shot.energy || 0, 3.5)
  art.high = ease(art.high, shot.treble || 0, 3.8)
  art.bass = ease(art.bass, shot.bass || 0, 3.2)
  art.framing = ease(art.framing ?? 0, shot.expanded ? 1 : 0, 5.1)
  art.echo = max(shot.ring || 0, reset ? 0 : art.echo * Math.exp(-2.1 * delta))
  if(signals.interlude){
    brush.save()
    brush.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
    for(let seasonIndex=0;seasonIndex<4;seasonIndex++){
      const amount=smooth((ratio*4-seasonIndex+.38)/.65)*(1-smooth((ratio*4-seasonIndex-.72)/.65))
      ornaments(brush,art,clock,seasonIndex,amount)
    }
    for(let index=0;index<90;index++){
      const left=(index*113+ratio*465)%1280
      const top=400+163*sin(index*9.83+ratio*5)+162*cos(index*3.83+ratio*5.2)
      brush.globalAlpha=sin(PI*ratio)*(.56+.42*sin(index+ratio*14))
      art.flash(brush,left,top)
    }
    brush.restore()
    return
  }
  const main = act === 1, year = act === 2
  const season = year ? signals.season : -1
  const tint = /^#[a-f0-9]{6}$/i.test(personal?.color) ? personal.color : '#ffdf94'
  const descent = smooth((ratio - .012) / (main ? .129 : .18))
  const departure = smooth((ratio - .91) / .09)
  const lift = smooth((ratio - .18) / .23) * (1 - .79 * departure) * (.82 + .18 * cos(clock * .37))
  const sweep = main ? smooth((ratio - .24) / .36) : smooth(ratio * 2.8)
  const bow = smooth((ratio - .79) / .082) * (1 - smooth((ratio - .872) / .087))
  const blessing = clamp((.24 + .59 * sweep + .17 * sin(clock * .63)) * (1 - departure) + art.echo * .29)
  const dust = main ? .96 * (1 - smooth((ratio - .12) / .55)) : 0
  const drift = sin(clock * .31)
  const size = (main ? 1.06 : year ? .85 : .91) * (.73 + .27 * descent - .1 * departure)
  const center = 674 + 24 * drift + 27 * sin(ratio * turn)
  const face = 272 + art.framing * 69 - 88 * (1 - descent) + 7 * sin(clock * .94) - 31 * departure
  const waterline = face + 262 * size
  brush.save()
  brush.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0)
  brush.lineJoin = brush.lineCap = 'round'
  brush.fillStyle = wash(brush, 0, 720, '#04091d38', main ? '#05112a66' : '#0617311c', '#020e2144')
  brush.fillRect(0, 0, 1280, 720)
  const tones = ['#e4aba3', '#46d8a2', '#ff924b', '#e0f4ff']
  for (let index = 0; index < 4; index++) {
    art.seasons[index] = ease(art.seasons[index], season === index ? 1 : 0, 1.32)
    if (art.seasons[index] < .002) continue
    glow(brush, 621, 293, 859, 504, tones[index], .32 * art.seasons[index])
    ornaments(brush, art, clock, index, art.seasons[index])
  }
  blessingWater(brush, art, clock, center, waterline, blessing, tint, dust)
  if (act === 0) votiveLights(brush, art, clock, ratio, tint)
  brush.save()
  brush.globalAlpha = (.42 + .58 * smooth(ratio * 15)) * (1 - .72 * departure)
  brush.translate(center, face)
  brush.scale(size, size)
  glow(brush, 0, 16, 303, 307, '#fdbc5d', .36 + .26 * blessing)
  oval(brush, 0, 6, 164, 164, wash(brush, -155, 168, '#ffdc9459', '#ff934432', '#e6894000'))
  for (const radius of [161, 168]) {
    brush.beginPath()
    brush.arc(0, 6, radius, 0, turn)
    brush.lineWidth = radius === 161 ? 2.2 : 1
    brush.strokeStyle = '#ffde99c9'
    brush.stroke()
  }
  stoles(brush, clock, blessing)
  guardian(brush, art, clock, lift, bow, blessing, art.energy)
  brush.restore()
  const stride = sin(clock * .55)
  const lambLeft = center - (315 + 33 * stride) * size - 119 * (1 - descent)
  const lambBase = waterline - 3 + 13 * sin(clock * 1.31) - 39 * (1 - descent)
  companion(brush, art, lambLeft, lambBase, size * 1.06, clock, blessing)
  const arm = sleeveAngle(clock, false, lift, blessing)
  const palm = .25 - blessing * .78
  const giftLeft = center - size * (61 + 111 * cos(arm) + 14 * sin(arm) + 22 * cos(palm) + 26 * sin(palm))
  const giftTop = face + size * (83 + 111 * sin(arm) - 14 * cos(arm) + 22 * sin(palm) - 26 * cos(palm))
  const fleeceTop = lambBase - size * 1.06 * (185 + abs(sin(clock * 2.32)) * (9 + 11 * blessing) - 6 * sin(clock * 1.43))
  const offering = smooth((ratio - .28) / .18) * (1 - departure) * (.6 + .4 * cos(clock * .73))
  benediction(brush, art, giftLeft, giftTop, lambLeft + size * 24, fleeceTop, clock, offering, tint)
  const destination = center + 186 * size + 34 * drift
  const origin = center + (172 - 34 * lift) * size
  const level = face + (149 - 67 * lift) * size
  for (let ray = 0; ray < 34; ray++) {
    const age = (clock * .24 + ray * .618) % 1
    const wave = sin(PI * age)
    const left = mix(origin, destination, age) + wave * (81 + 49 * sin(ray * 7))
    const top = mix(level, waterline, age) + wave * 26 * cos(ray)
    brush.globalAlpha = wave * blessing
    if (ray % 6 === 0) art.flash(brush, left, top)
    else oval(brush, left, top, 1.6, 3.2, silk, .35)
  }
  brush.globalAlpha = 1
  glow(brush, destination, waterline, 137, 44, '#ffa546', .74 * blessing)
  if (shot.expanded) {
    brush.fillStyle = wash(brush, 0, 228, '#030a19ab', '#030a197a', '#030a1900')
    brush.fillRect(0, 0, 1280, 228)
  } else {
    brush.fillStyle = wash(brush, 490, 720, '#050c1900', '#050c1977', '#050c19d4')
    brush.fillRect(0, 490, 1280, 230)
  }
  if (main && ratio < .04) reveal(brush, shot.elapsed ?? ratio * 210)
  brush.restore()
}

export function storyPanel(canvas,index){
  const brush=canvas.getContext('2d')
  const art=folio(canvas)
  const sky=[
    ['#16384e','#d67f69','#ecd99f'],['#144357','#528e8a','#bfdbaf'],
    ['#312e51','#b86042','#ecc183'],['#0c2140','#38546f','#8cc5cf']
  ][index]
  const clock=[2.5,6,10.8,19.2][index]
  const [left,top,size]=[[782,294,1.28],[937,345,.78],[531,281,1.62],[817,292,1.01]][index]
  brush.save()
  brush.scale(canvas.width/1280,canvas.height/720)
  brush.fillStyle=wash(brush,0,640,...sky)
  brush.fillRect(0,0,1280,720)
  const moon=index%2?816:300
  glow(brush,moon,209,300,300,'#ffdb86',.38)
  oval(brush,moon,209,112,112,'#fff2cc')
  for(let ridge=0;ridge<3;ridge++){
    brush.fillStyle=['#30495a70','#1538469c','#10303ae8'][ridge]
    brush.beginPath()
    brush.moveTo(0,720)
    for(let x=0;x<=1280;x+=8){
      const scene=x*.012+index*3+ridge*2
      brush.lineTo(x,340+ridge*89+72*sin(scene)+32*sin(scene*1.61)+8*sin(scene*6))
    }
    brush.lineTo(1280,720)
    brush.fill()
  }
  brush.fillStyle=wash(brush,545,720,'#80bbae','#14344b')
  brush.fillRect(0,545,1280,180)
  for(let line=0;line<66;line++){
    brush.fillStyle=line%3?'#f5dfac70':'#e8ffec63'
    brush.fillRect(644+612*sin(line*1.59),551+line*2.5,32+28*cos(line),2)
  }
  ornaments(brush,art,clock,index,.97)
  brush.save()
  brush.translate(left,top)
  brush.scale(size,size)
  glow(brush,0,6,217,212,'#fee296',.44)
  guardian(brush,art,clock,.82,index===3?.96:0,.9,.12)
  brush.restore()
  companion(brush,art,[357,444,976,478][index],604,[1.18,2.04,.93,1.33][index],clock,.9)
  brush.restore()
}

export function narrator(music){
  const synth=window.speechSynthesis
  let previous='',speaking=false
  function stop(){
    if(speaking)synth?.cancel()
    speaking=false
  }
  function update(line,enabled){
    if(!line||!enabled||!music.enabled||music.paused)stop()
    if(previous===line)return
    previous=line
    if(!enabled||!line||!music.enabled||!synth||music.paused)return
    const voice=synth.getVoices().find(entry=>entry.localService&&/^zh[-_]CN/i.test(entry.lang))
    if(!voice)return
    stop()
    const phrase=new SpeechSynthesisUtterance(line)
    phrase.voice=voice
    phrase.lang=voice.lang
    phrase.rate=.85
    phrase.pitch=.89
    phrase.volume=music.volumes.effects*.7
    speaking=true
    phrase.onend=()=>{speaking=false}
    synth.speak(phrase)
  }
  return {stop,update}
}
