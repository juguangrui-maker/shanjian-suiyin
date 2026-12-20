import * as T from './three.module.js'
import { theatre,benches } from './layout.js'
import { ensemble } from './ensemble.js'
import { musicalFrame } from './pulse.js'
import { paint, lanternBanner, washTexture } from './textile.js'

const { PI, sin, cos, abs, max, min, exp } = Math
const { smoothstep, lerp } = T.MathUtils
const turn = 2 * PI
const sides = [-1, 1]
const origin = new T.Vector3(theatre.x, 0, theatre.z)
const screenWidth = 16.76, screenHeight = 8.38, screenY = 5.27, screenZ = -3.28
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

function court(root,place) {
  const stone=paint(2048,1536,brush=>{
    brush.fillStyle='#676961'
    brush.fillRect(0,0,2048,1536)
    const blocks=['#b3ad94','#aba891','#a09e91','#bbb49d','#bab39a','#b2af9d']
    for(let row=0;row<24;row++){
      for(let column=-1;column<17;column++){
        brush.fillStyle=blocks[Math.floor(17+13*sin(row*237+column*57))%blocks.length]
        brush.fillRect(128*column+64*(row%2),64*row,126.5,62.5)
      }
    }
    const gold='#edc583',pine='#255656',ink='#213c46',red='#9d3826',paper='#ffdf9d'
    for(const side of [-1,1]){
      for(const [offset,span,color] of [[926,64,pine],[946,5,gold],[916,6,red],[864,2,pine],[133,28,pine],[136,3,gold],[118,3,red]]){
        brush.fillStyle=color
        brush.fillRect(1024+side*offset-span/2,0,span,1536)
      }
    }
    brush.fillStyle=red
    brush.fillRect(911,0,226,1536)
    brush.fillStyle=gold
    for(const line of [919,925,1121,1127])brush.fillRect(line,0,3,1536)
    function rosette(across,depth,size){
      brush.save()
      brush.translate(across,depth)
      brush.scale(size,size)
      disc(brush,0,0,1,ink)
      disc(brush,0,0,.967,gold)
      disc(brush,0,0,.947,pine)
      for(let ray=0;ray<24;ray++){
        brush.rotate(turn/24)
        brush.fillStyle=ray%2?paper:red
        brush.strokeStyle=gold
        brush.lineWidth=.012
        brush.beginPath()
        brush.moveTo(0,0)
        brush.quadraticCurveTo(-.154,.55,0,ray%2?.74:.92)
        brush.quadraticCurveTo(.154,.55,0,0)
        brush.fill()
        brush.stroke()
      }
      disc(brush,0,0,.4,gold)
      disc(brush,0,0,.38,ink)
      for(let petal=0;petal<8;petal++){
        brush.rotate(turn/8)
        brush.beginPath()
        brush.ellipse(0,.205,.072,.146,0,0,turn)
        brush.fillStyle=paper
        brush.fill()
      }
      disc(brush,0,0,.102,red)
      disc(brush,0,0,.056,gold)
      brush.restore()
    }
    for(let row=0;row<10;row++)rosette(1024,85+147*row,30)
    for(const side of sides){
      for(let row=0;row<14;row++)rosette(1024+side*926,48+109*row,20)
      for(const depth of [226,1348])rosette(1024+side*617,depth,118)
    }
    rosette(1024,299,121)
    rosette(1024,1199,192)
  })
  const apron=new T.Mesh(new T.PlaneGeometry(28,21),new T.MeshStandardMaterial({map:stone,roughness:.89}))
  apron.rotation.x=-PI/2
  apron.position.set(0,.031,14.3)
  apron.receiveShadow=true
  root.add(apron)
  const carpet=new T.Mesh(new T.PlaneGeometry(18.98,3.04),new T.MeshStandardMaterial({map:stone,roughness:.77}))
  carpet.rotation.x=-PI/2
  carpet.position.set(0,.966,2.97)
  root.add(carpet)
  for(const side of sides){
    const banner=new T.Mesh(new T.PlaneGeometry(1.05,5.95),new T.MeshBasicMaterial({
      map:lanternBanner(side<0?'山水入弦':'四时乐会'),side:T.DoubleSide
    }))
    banner.position.set(side*9,6.26,3.96)
    root.add(banner)
    place('box',honey,side*9,9.26,3.96,1.44,.1,.09)
    for(let tier=0;tier<4;tier++){
      const left=side*(8.02-tier*.85),height=6.42+tier*.55
      place('post',lacquer,left,(height+10)/2,3.52,.022,10-height,.022)
      place('lamp',0xff963f,left,height,3.52,.36,.48,.36)
      place('post',honey,left,height-.47,3.52,.193,.091,.193)
      place('post',cinnabar,left,height-.8,3.52,.049,.58,.049)
    }
    for(let light=0;light<8;light++){
      const left=side*(1.14+1.17*light)
      place('post',lacquer,left,1.03,4.39,.15,.14,.15)
      place('lamp',0xffda83,left,1.16,4.39,.13,.12,.13)
    }
    for(let ornament=0;ornament<12;ornament++){
      const left=side*(4.88+.48*ornament)
      place('box',jade,left,.41,4.614,.34,.34,.06,0,PI/4)
      place('inlay',honey,left,.41,4.656,.16,.16,.026,0,PI/4)
    }
    place('inlay',honey,side*(screenWidth/2+.07),screenY,screenZ,.1,screenHeight+.22,.13)
    place('inlay',honey,0,screenY+side*(screenHeight/2+.07),screenZ,screenWidth+.2,.1,.13)
  }
}

function audience(place) {
  const reserved=benches.find(bench=>bench.reserved)
  const seat=vector(reserved.left,.181,reserved.depth)
  const cloaks = [0xbe593b, 0x366587, 0x3f8872, 0xaa7144, 0x856287]
  function listener(left, depth, index) {
    const color = cloaks[index % cloaks.length]
    const level = .181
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
  for(const [index,bench] of benches.entries()){
    const {left,depth,row,column,side,reserved}=bench
    const yaw=Math.atan2(left,depth)
    place('shade',0x352521,left,.038,depth,1.97,1,1.86)
    place('box',row<3?0x943529:ebony,left,.064,depth,1.17,.051,1.13,yaw*.48)
    place('post',honey,left,.102,depth,.499,.07,.499)
    place('post',reserved?cinnabar:column<4?jade:0x445c76,left,.151,depth,.476,.052,.476)
    if(!reserved && (index*13+row*7)%11>2 && !(side<0&&column===0&&row<3))listener(left,depth,index)
  }
  return seat.add(origin)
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
  court(root,place)
  const seat=audience(place)
  finish()
  const perform=ensemble(root)
  let clock=-1,lastTrack=null

  function animate(time,seconds=null,track=null) {
    const live=Number.isFinite(seconds)
    const position=live?max(0,seconds):Math.floor(time*12)/12%240
    if(lastTrack===track&&clock===position)return
    lastTrack=track
    clock=position
    const {beat,energy,pulse}=musicalFrame(track,clock)
    scroll.update(clock,pulse)
    light.color.setScalar(.9+pulse*.31)
    perform(clock,beat,energy,pulse,live,track)
  }

  function frame(camera,wide=false,shot=0) {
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
      const portrait=aspect<.89
      if(shot===1){
        const pan=4.23*sin(clock*.19)
        lens=portrait?.64:.364
        camera.position.set(origin.x+pan,2.34,origin.z+(portrait?8.54:8.81))
        camera.lookAt(origin.x+pan*.95,2.35,origin.z+1.89)
      }else if(shot===2){
        lens=max(.61,.74/aspect)
        camera.position.set(origin.x,14.9,origin.z+29.1)
        camera.lookAt(origin.x,1.2,origin.z+10.6)
      }else{
        lens=portrait?.77:max(.355,.616/aspect)
        camera.position.set(origin.x-.71,3.53,origin.z+14.27)
        camera.lookAt(origin.x,2.78,origin.z+1.55)
      }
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
