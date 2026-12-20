import * as T from './three.module.js'

const tau = 2 * Math.PI
export function paint(width, height, draw) {
  const cloth = document.createElement('canvas')
  cloth.width = width
  cloth.height = height
  const brush = cloth.getContext('2d')
  draw(brush, width, height)
  const map = new T.CanvasTexture(cloth)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function washTexture() {
  return paint(128,128,brush => {
    const gradient = brush.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#fff')
    gradient.addColorStop(.4,'#ffffff75')
    gradient.addColorStop(1,'#ffffff00')
    brush.fillStyle = gradient
    brush.fillRect(0,0,128,128)
  })
}

export function cedarTexture() {
  const map = paint(1024,1024,(brush,width,height) => {
    for(let row = 0; row < 16; row++) {
      const offset = 64 * row
      brush.fillStyle = ['#b77c55','#b57750','#c68a62','#ae6f49','#bd865e'][row % 5]
      brush.fillRect(0,offset,width,64)
      brush.fillStyle = '#4828219a'
      brush.fillRect(0,offset,width,2)
      brush.fillRect((row * 431) % width,offset,2,64)
      brush.fillStyle = '#ffdfa469'
      brush.fillRect(0,offset+2,width,1)
      for(let grain = 0; grain < 45; grain++) {
        brush.strokeStyle = grain % 5 ? '#673d2a24' : '#ffe9b937'
        brush.beginPath()
        const start = offset + 4 + grain * 1.28
        brush.moveTo(0,start)
        for(let column = 0; column <= width; column += 4) {
          const wave = Math.sin(column*tau/512 + row*3)
          brush.lineTo(column,start+wave*2.3+1.4*Math.sin(column*.03+grain*.43)+.4*Math.sin(column*.4))
        }
        brush.stroke()
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(4,4)
  return map
}

function rosette(brush, left, top, radius, count) {
  brush.save()
  brush.translate(left,top)
  for(let index=0;index<count;index++) {
    brush.rotate(tau/count)
    brush.beginPath()
    brush.moveTo(0,0)
    brush.bezierCurveTo(-radius*.22,-radius*.5,-radius*.16,-radius*.72,0,-radius)
    brush.bezierCurveTo(radius*.16,-radius*.72,radius*.22,-radius*.5,0,0)
    brush.stroke()
  }
  for(const ratio of [.15,.32,.88,1,1.05]) {
    brush.beginPath()
    brush.arc(0,0,radius*ratio,0,tau)
    brush.stroke()
  }
  brush.restore()
}

export function carpetTexture() {
  return paint(512,2048,(brush,width,height) => {
    brush.fillStyle = '#8d3426'
    brush.fillRect(0,0,width,height)
    brush.fillStyle = '#c3673b'
    brush.fillRect(36,0,440,height)
    brush.fillStyle = '#a4412c'
    brush.fillRect(48,0,416,height)
    brush.strokeStyle = '#f6c373'
    brush.lineWidth = 2
    for(const inset of [7,11,33,42,58]) brush.strokeRect(inset,inset,width-inset*2,height-inset*2)
    for(let row=0;row<4;row++) {
      brush.strokeStyle = '#d48a4a'
      rosette(brush,256,256+row*512,176,16)
      brush.strokeStyle = '#deb370'
      for(const side of [22,490]) for(let index=0;index<16;index++) {
        brush.beginPath()
        const top = row*512 + index*32
        brush.moveTo(side,top)
        brush.lineTo(side+8,top+16)
        brush.lineTo(side,top+32)
        brush.lineTo(side-8,top+16)
        brush.closePath()
        brush.stroke()
      }
    }
    brush.fillStyle = '#43131c2b'
    for(let row=0;row<height;row+=3) brush.fillRect(0,row,width,1)
  })
}

export function riverScreen() {
  return paint(2048,1024,(brush,width,height) => {
    const sky = brush.createLinearGradient(0,0,0,height)
    for(const [stop,tone] of [[0,'#142838'],[.47,'#226066'],[.75,'#e2b880'],[1,'#416561']]) sky.addColorStop(stop,tone)
    brush.fillStyle = sky
    brush.fillRect(0,0,width,height)
    brush.lineWidth = 2
    brush.strokeStyle = '#e9cc8780'
    rosette(brush,1024,465,385,48)
    for(let star=0;star<910;star++) {
      const left = 1024 + Math.sin(star*341.26)*1012
      const top = 325+300*Math.sin(star*52.72)+Math.sin(left/239)*76
      brush.fillStyle = star % 5 ? '#fff5cb76' : '#ffd98a'
      const size = star%13 ? 2 : 5
      brush.fillRect(left,top,size,size)
    }
    for(let thread=0;thread<36;thread++) {
      brush.strokeStyle = thread % 4 ? '#aee5cf4a' : '#fcd27cba'
      brush.beginPath()
      for(let left=0;left<=width;left+=4) {
        const offset = 320 + 88*Math.cos(left*.009 + thread*.018) + 111*Math.sin(left*.003+thread*.031)
        brush.lineTo(left, offset + thread*3)
      }
      brush.stroke()
    }
    for(let band=0;band<5;band++) {
      brush.fillStyle = ['#86aaa0','#537e79','#355d5b','#1d4349','#173437'][band]
      brush.strokeStyle = '#dbb56c'
      brush.beginPath()
      brush.moveTo(0,height)
      for(let left=0;left<=width;left+=3) {
        const ridge = Math.abs(Math.sin(left*.006+band*1.54))**.58 * 117
        const haze = 34*Math.sin(left*.021+band)+15*Math.sin(left*.053+band)+5*Math.cos(left*.2)
        brush.lineTo(left,694+band*76-ridge-haze+64*Math.cos(left/225+1.5))
      }
      brush.lineTo(width,height)
      brush.fill()
      brush.stroke()
    }
    brush.fillStyle = '#fcdfa819'
    for(let thread=0;thread<width;thread+=4) brush.fillRect(thread,0,1,height)
    for(const edge of [8,16,40]) {
      brush.strokeStyle = '#e1b46a'
      brush.lineWidth = edge===16 ? 6 : 2
      brush.strokeRect(edge,edge,width-edge*2,height-edge*2)
    }
  })
}

export function lanternBanner(words) {
  return paint(160,768,(brush,width,height) => {
    brush.fillStyle = '#a83d2b'
    brush.fillRect(0,0,width,height)
    brush.strokeStyle = brush.fillStyle = '#f5db9e'
    brush.lineWidth = 3
    for(const inset of [8,16]) brush.strokeRect(inset,inset,width-inset*2,height-inset*2)
    rosette(brush,80,85,36,8)
    rosette(brush,80,683,36,8)
    brush.textAlign = 'center'
    brush.textBaseline = 'middle'
    brush.font = '84px "Songti SC", STSong, serif'
    Array.from(words).forEach((letter,index)=>brush.fillText(letter,80,206+index*119))
  })
}
