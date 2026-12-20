import * as T from './three.module.js'
import { fairway, drum } from './layout.js'
import { stock,displayCase } from './wares.js'
import { streetLife } from './street-life.js'
import { makeGuest } from './characters.js'
import { visitorModel } from './outdoor.js'
import { paint, washTexture } from './textile.js'

export const fairs = [
  ['山居常集','平日','听一听匠人留在器物里的声音。','对印 · 山水相逢','山居小印','山',0x276362],
  ['迎春庙会','正月初一至十五','看狮头，拓一枚朱红的福印。','拓下福字','迎春福印卡','福',0xb92c1a],
  ['端午香市','五月初三至初五','把一缕草木香，系在五彩线上。','收紧五色结','五彩艾草香囊','艾',0x347344],
  ['中秋灯市','八月十三至十五','猜一则灯谜，把月亮带回家。','猜一则灯谜','月下金鱼灯','月',0xa05920]
]
export function fairFor(date) {
  try {
    const format = new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'})
    if(format.resolvedOptions().calendar!=='chinese') return 0
    const parts = Object.fromEntries(format.formatToParts(date).map(part=>[part.type,Number(part.value)]))
    if(parts.month===1 && parts.day<=15) return 1
    if(parts.month===5 && parts.day>=3 && parts.day<=5) return 2
    if(parts.month===8 && parts.day>=13 && parts.day<=15) return 3
  } catch {}
  return 0
}

export const shops = [
  ['春笺社','阿笺','兔',0xa93f31,'山水卡片','翻过卡片，山的背面藏着一场雨。','雨过西岭','02325420'],
  ['云结坊','绫娘','羊',0x286659,'锦缎祈福袋','袋口的两根线，一根留给你，一根留给挂念的人。','绕青丝','43123531'],
  ['福印铺','小篆','虎',0xae642b,'朱砂祈福卡','这一笔，想替谁写个平安？','一纸平安','03563210'],
  ['桂花蒸坊','阿糕','猪',0x925139,'桂花糕食笺','刚出笼的，趁热。带张食笺回去留个念想吧。','炊烟起','22435320'],
  ['寸山堂','石青','龙',0x305d75,'内画山水壶','隔着壶壁看，远山近得伸手就能摸到。','一寸江山','60213240'],
  ['听风窑','陶陶','牛',0x38665b,'青瓷风铃','轻轻碰一下，听瓷的尾音走多远。','松间答','76451320'],
  ['花灯记','照夜','鸡',0x9f3b2b,'绢面花灯','把灯举高一点，回去的路也亮一点。','灯火渡','34356753'],
  ['山茶寮','小满','猴',0x664458,'山茶小盏','先坐一会儿，等茶叶在水里舒展开。','水初沸','13423120']
].map(([name,keeper,animal,tint,item,line,tune,notes],index)=>{
  const side = index%2 ? 1 : -1
  const row = Math.floor(index/2)
  const depth = fairway.rows[row]+side*[.33,-.35,.3,-.2][row]
  const yaw = -side*(Math.PI/2-[.25,.06,.19,.1][row])
  return {name,keeper,animal,tint,item,line,tune,notes,index,id:'shop'+index,side,depth,yaw,
    x:side*fairway.shops[row],z:depth}
})
export const specials = fairs.map((fair,index)=>({
  name:fair[0],keeper:'守灯人',item:fair[4],tint:fair[6],index:index+8,
  tune:['山中有信','春来早','水上竞渡','桂影圆'][index],notes:['02453210','33565530','02234352','65753120'][index]
}))
export const catalogue = [...shops,...specials,...stock(shops)]

export function street(scene,theme,builders) {
  const {place,block,footprint,spot,piece,box,post,line,sample,lantern,surface,portico,moon,screen,wash,vec,rotation,pine,maple,skyline,spots} = builders
  const ink=0x1b3346, wood=0x67382a, red=0xc13b23, jade=0x238572, gold=0xf2c575, cream=0xffebbf
  const accent=fairs[theme][6]
  const sides=[-1,1], pi=Math.PI
  const steam=[],sellers=[],counters=[]
  const penumbra = typeof document==='undefined' ? null : washTexture()
  function plaque(text,width,height,color,left,level,depth,yaw,vertical=false) {
    if(typeof document==='undefined') return
    const map=paint(vertical?144:512,vertical?540:144,(brush,wide,tall)=>{
      brush.fillStyle='#'+color.toString(16).padStart(6,'0')
      brush.fillRect(0,0,wide,tall)
      brush.strokeStyle='#f2c585'
      brush.lineWidth=3
      brush.strokeRect(6,6,wide-12,tall-12)
      brush.lineWidth=1
      brush.strokeRect(12,12,wide-24,tall-24)
      brush.fillStyle='#fff0ba'
      brush.textAlign='center'
      brush.textBaseline='middle'
      brush.font='bold 92px "Kaiti SC","Songti SC",serif'
      ;[...text].forEach((letter,index)=>{
        const ratio=(index+.5)/text.length
        brush.fillText(letter,vertical?wide/2:32+ratio*(wide-64),vertical?27+ratio*(tall-54):tall*.54)
      })
    })
    const label=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    label.position.set(left,level,depth)
    label.rotation.y=yaw
    scene.add(label)
  }
  function merchandise(index,offset,color) {
    const base=1.09, depth=1.21
    const ornament=(form,finish,shade,rise,width,height,length,spin)=>piece(form,finish,shade,
      vec(offset,base+rise,depth),vec(width,height,length),spin)
    box('wood',0xbb7542,offset,base-.047,depth,.55,.093,.51)
    if(index===0 || index===2) {
      const paper=index===0?cream:red
      box('silk',paper,offset,base+.3,depth,.4,.6,.04)
      box('gold',gold,offset,base+.071,depth+.026,.36,.016,.015)
      ornament('cap','gold',gold,.323,.174,.18,.056)
      if(!index){
        piece('bud','light',0xe65f32,vec(offset+.08,base+.48,depth+.034),vec(.05,.05,.011))
        for(const side of sides) piece('cap','silk',color,vec(offset+side*.068,base+.2,depth+.039),vec(.11,.117,.011))
      }
    } else if(index===1) {
      ornament('bead','silk',color,.202,.22,.234,.188)
      ornament('twig','silk',color,.449,.16,.152,.14,rotation(pi))
      ornament('post','gold',gold,.369,.146,.048,.146)
      box('gold',gold,offset,base+.21,depth+.181,.11,.111,.026,.15)
    } else if(index===3) {
      for(let tier=0;tier<2;tier++) {
        post('wood',0xe0a463,offset,base+.08+tier*.147,depth,.27,.145,'round')
        post('wood',wood,offset,base+.02+tier*.147,depth,.275,.018)
      }
      for(const side of sides) piece('bead','silk',cream,vec(offset+.12*side,base+.32,depth),vec(.124,.09,.122))
    } else if(index===4) {
      ornament('bead','gold',0xa5d5cc,.278,.222,.29,.129)
      ornament('post','stone',cream,.533,.087,.13,.083)
      ornament('bead','gold',red,.606,.102,.061,.108)
      piece('cap','silk',0x316165,vec(offset,base+.253,depth+.123),vec(.14,.132,.02))
    } else if(index===5) {
      ornament('twig','gold',color,.185,.221,.32,.213)
      post('gold',gold,offset,base+.04,depth,.231,.052)
      ornament('bead','gold',gold,.389,.056,.085,.056)
    } else if(index===6) {
      lantern(offset,base+.31,depth,.54,.012,color!==red)
    } else {
      ornament('twig','gold',color,.147,.212,.22,.21,rotation(pi))
      post('gold',gold,offset,base+.26,depth,.217,.022)
      post('wood',0x814a23,offset,base+.276,depth,.184,.011)
    }
  }
  function vapor(left,depth) {
    for(let index=0;index<8;index++){
      const puff=new T.Sprite(new T.SpriteMaterial({map:penumbra,color:0xfff5dc,transparent:true,depthWrite:false}))
      scene.add(puff)
      steam.push({puff,left,depth,index})
    }
  }
  function actor(animal,color,left,level,depth,yaw,size=1,index) {
    const guest=index==null?makeGuest(animal,color):visitorModel(animal,color,index)
    guest.position.set(left,level,depth)
    guest.rotation.y=yaw
    guest.scale.setScalar(size)
    scene.add(guest)
    return guest
  }
  skyline()
  box('land',0x8e9a62,0,-.1,0,74,.2,72)
  box('stone',0x817669,0,.005,1,18.45,.01,50)
  for(let row=-23;row<=25;row++){
    for(let col=-6;col<=6;col++){
      const shade=Math.abs(col)<3?[0xc6b79e,0xcabfa9,0xd0c3ae,0xc1b49d]:[0xafa593,0xb5a58f,0xb8af99,0xaea189]
      box('stone',shade[(row*row+col*col+row+col)%4],col*1.41+(row%2)*.26,.018,row,1.393,.025,.974)
    }
    for(const side of sides){
      const verge=3.58+.92*Math.exp(-(((row-drum.z)/3.9)**2))
      box('stone',row%3?ink:jade,side*verge,.029,row,.18,.018,.972)
      box('gold',0xd5ae74,side*(verge-.14),.03,row,.036,.018,.978)
    }
  }
  for(const [depth,size] of [[drum.z,3.98],[15.4,2.46],[-16.2,2.44]]){
    post('stone',0x9f8d72,0,.026,depth,size,.018,'round')
    post('stone',0xd8c5a1,0,.028,depth,size-.1,.017,'round')
    post('stone',0xb59e7b,0,.03,depth,size-.19,.016,'round')
    post('stone',0xc5b498,0,.031,depth,size-.24,.016,'round')
    for(let petal=0;petal<12;petal++){
      const angle=petal*pi/6
      const ray=ratio=>vec(size*ratio*Math.sin(angle),.039,depth+size*ratio*Math.cos(angle))
      piece('cap','stone',0xb09a77,ray(.435),vec(size*.094,.003,size*.37),rotation(0,angle))
      piece('cap','stone',0xdcc9a8,ray(.464),vec(size*.044,.004,size*.28),rotation(0,angle))
    }
  }
  for(const side of sides) {
    for(let row=0;row<7;row++) {
      const depth=20-row*7
      pine(side*(row%2?16.7:18.5),depth,7+row%4,depth)
      if(row%2===0)maple(side*11.7,depth+side*1.4,6.3+row*.27)
    }
    for(const depth of [-10,9]) place(side*14.2,depth,-side*pi/2,()=>{
      portico(11.4,3.1,4.28,1.38,3)
      for(let bay=-1;bay<=1;bay++)screen(bay*3.8,-1.46,3.66,0,4.07)
    })
    for(const depth of [14.7,7.1,-9.35,-16.6]) {
      const left=side*(depth>14?8.3:9.76)
      maple(left,depth,depth>14?6.7:5.34)
      post('stone',0x837b6b,left,.17,depth,1.1,.34,'round')
      post('land',0x6e864e,left,.32,depth,1.0,.17,'round')
    }
    for(const depth of [7.1,-9.35])place(side*7.43,depth,-side*pi/2,()=>{
      box('wood',wood,0,.38,0,2.11,.14,.63)
      for(const edge of sides)box('wood',wood,.8*edge,.21,0,.14,.38,.46)
      wash(0,0,3.31,1.66)
    })
  }
  function fairTotem(side) {
    const color=theme===1?red:accent
    const left=side*5.32
    const depth=14.86
    block(left,depth,.67)
    wash(left,depth,2.65,2.33)
    for(const [level,radius,height,tint] of [[.1,.65,.18,wood],[.5,.52,.79,color],[.89,.58,.085,gold],[.977,.64,.112,wood]])post('wood',tint,left,level,depth,radius,height,'round')
    if(theme===1){
      piece('bead','silk',red,vec(left,1.59,depth),vec(.63,.58,.57))
      for(const edge of sides){
        const eye=left+edge*.29
        for(const [offset,size,tint] of [[.42,.296,cream],[.54,.24,gold],[.64,.18,ink],[.725,.075,cream]])
          piece('bead','light',tint,vec(eye,1.71,depth+offset),vec(size,size,size*.64))
        piece('bead','silk',cream,vec(eye+edge*.22,1.982,depth+.09),vec(.222,.184,.18))
        piece('bead','gold',gold,vec(eye,2.018,depth+.41),vec(.341,.097,.107))
      }
      piece('bead','silk',red,vec(left,1.422,depth+.67),vec(.195,.114,.113))
      piece('bead','silk',cream,vec(left,1.225,depth+.476),vec(.51,.122,.206))
      piece('cap','gold',gold,vec(left,2.18,depth+.171),vec(.134,.24,.157))
      for(let thread=-6;thread<=6;thread++)
        post('silk',cream,left+thread*.061,1.04+Math.abs(thread)*.026,depth+.61,.021,.36)
    }else if(theme===3) {
      piece('bead','light',0xffd590,vec(left,1.75,depth),vec(.62,.64,.62))
      for(const edge of sides) {
        piece('bead','silk',cream,vec(left+edge*.145,1.92,depth+.561),vec(.104,.28,.077))
        piece('bead','silk',0x753731,vec(left+edge*.112,1.55,depth+.797),vec(.036,.054,.022))
      }
      piece('bead','silk',cream,vec(left,1.5,depth+.6),vec(.3,.236,.212))
    }else{
      post('gold',gold,left,1.23,depth,.371,.412)
      for(let stem=-3;stem<=3;stem++){
        const length=1.14-Math.abs(stem)*.093
        line('wood',wood,[vec(left,1.34,depth),vec(left+.15*stem,1.34+length,depth+.15*Math.cos(stem))],.019)
        for(let petal=0;petal<6;petal++){
          const angle=pi*petal/3
          piece('bud','silk',theme===2?0x8fb45b:stem%2?0xe55a31:0xffdb93,
            vec(left+.15*stem+.09*Math.cos(angle),1.34+length+.08*Math.sin(angle),depth+.15*Math.cos(stem)),vec(.094,.084,.074))
        }
      }
    }
  }
  for(const side of sides)fairTotem(side)
  for(const shop of shops){
    const {index,x,z,yaw,side,tint}=shop
    const contrast=[jade,red,ink,jade,red,ink,jade,red][index]
    place(x,z,yaw,()=>{
      footprint(4.64,3.12)
      box('wood',wood,0,.128,0,4.6,.256,3.03)
      screen(0,-1.32,4.43,.25,3.41)
      for(const edge of sides) {
        for(const end of sides) post('wood',end>0?red:wood,edge*2.22,1.95,end*1.36,.095,3.67)
        for(const level of [1.16,2.91]){
          post('wood',jade,edge*2.22,level,1.36,.106,.21)
          post('gold',gold,edge*2.22,level+.1,1.36,.112,.044)
        }
        lantern(edge*1.86,2.57,1.7,.735,.43,(index+theme)%3===0)
        box('wood',wood,edge*1.3,1.1,-.85,1.52,.12,.6)
        for(let stack=0;stack<4;stack++){
          const offset=edge*(.81+.32*stack)
          post('stone',stack%2?tint:0xd4a46e,offset,1.4,-.78,.142,.52)
          post('wood',wood,offset,1.67,-.78,.145,.041)
        }
      }
      const canopy=(across,along)=>vec((across-.5)*5.12,4.24-.92*along+.26*(across*2-1)**4-.132*Math.sin(pi*along),-1.75+3.67*along)
      surface('silk',36,9,(across,along)=>[canopy(across,along),tint],18,12)
      for(let rib=0;rib<=6;rib++)line('wood',wood,sample(5,ratio=>canopy(rib/6,ratio)),.053)
      for(let scallop=0;scallop<8;scallop++){
        surface('silk',10,5,(across,along)=>{
          const point=canopy((scallop+across)/8,1)
          point.y-=along*(.27+.105*Math.sin(pi*across))
          point.z+=along*.09
          return [point,along>.78?gold:scallop%2?contrast:tint]
        },3,3)
        const jewel=canopy((scallop+.5)/8,1)
        jewel.y-=.166
        jewel.z+=.062
        piece('cap','gold',gold,jewel,vec(.089,.099,.029))
      }
      box('wood',ink,0,3.59,1.941,2.55,.75,.14)
      box('wood',wood,0,.635,1.23,4.42,.76,.67)
      box('wood',0xb76a3f,0,.954,1.23,4.62,.095,.74)
      box('silk',tint,0,.622,1.59,4.25,.632,.037)
      box('gold',gold,0,.39,1.616,4.2,.034,.016)
      for(let mark=-4;mark<=4;mark++){
        piece('cap','gold',gold,vec(mark*.46,.662,1.619),vec(.187,.214,.018))
        piece('cap','silk',mark%2?ink:contrast,vec(mark*.46,.662,1.632),vec(.14,.162,.015))
        piece('bud','gold',gold,vec(mark*.46,.662,1.646),vec(.041,.052,.023))
      }
      for(const offset of [-1.85,1.85]) merchandise(index,offset,offset>0?tint:offset===-1.14?red:0x59a998)
      wash(0,.2,7.1,6.8,0x271812)
      wash(0,1.77,5,2.44,0xffa448,.048,'glow')
      spot(shop.id,shop.name,0,3.19,1.89)
      counters.push(Object.assign(spots.at(-1),{shop,yaw,products:catalogue.filter(entry=>entry.id===shop.id)}))
    })
    const forward=(across,depth)=>[x+across*Math.cos(yaw)+depth*Math.sin(yaw),z-across*Math.sin(yaw)+depth*Math.cos(yaw)]
    const [left,depth]=forward(.48,.29)
    const vendor=actor(shop.animal,'#'+tint.toString(16),left,.56,depth,yaw,1.04)
    sellers.push(vendor)
    const [signLeft,signDepth]=forward(0,2.025)
    plaque(shop.name,2.48,.694,ink,signLeft,3.59,signDepth,yaw)
    const [bannerLeft,bannerDepth]=forward(side*2.04,1.94)
    plaque(['花笺','福袋','拓印','新蒸','内画','听瓷','花灯','热茶'][index],.52,1.49,tint,bannerLeft,2.045,bannerDepth,side>0?yaw+.93:yaw-.93,true)
    if(index===3 || index===7)vapor(...forward(-1.1,1.21))
  }
  for(const [row,depth] of [14.05,-1.05,-16.35].entries()){
    const height=row===1?7.52:6.35
    const span=row===1?10.25:6.35
    const sag=ratio=>vec(2*span*(ratio-.5),height-1.02*Math.sin(ratio*pi),depth)
    for(const side of sides){
      post('wood',wood,side*span,height/2,depth,.09,height)
      post('gold',gold,side*span,height,depth,.132,.26)
      post('stone',ink,side*span,.24,depth,.23,.46)
      for(const tier of [1,2])lantern(side*span,height-.98*tier,depth,.86,.28,tier===1)
    }
    line('wood',wood,sample(20,sag),.021)
    for(let col=1;col<10;col++){
      if(row===2 && Math.abs(col-5)<=1)continue
      const point=sag(col/10)
      if(col%2 || theme===1)lantern(point.x,point.y-.63,depth,col===5?1.04:.81,col===5?.18:.27,theme===3||col%4===1)
      else {
        surface('silk',3,7,(across,along)=>[vec(point.x+.48*(across-.5),point.y-along*(.71-.12*Math.sin(across*pi)),depth+.18*along**2),accent])
        if(theme===2)for(let thread=0;thread<5;thread++)post('silk',[red,cream,ink,gold,0x49a889][thread],point.x+(thread-2)*.075,point.y-.88,depth+.17,.024,.61)
      }
    }
  }
  place(0,fairway.stage,0,()=>{
    portico(10.2,4.5,5.16,1.74,1)
    footprint(10.2,4.5)
    screen(0,-1.83,10,.12,4.66)
    moon(0,2.67,-1.64,2.05,true)
    for(const side of sides) {
      for(let count=0;count<3;count++)lantern(side*(2.54+count*.81),3.61-.29*count,2.1,.98,.81,theme===3)
      for(let tier=0;tier<3;tier++)post('gold',gold,side*2.9,.33+tier*.38,1.62,.83-tier*.21,.38,'round')
    }
    spot('custom','岁时台',0,3.92,2.07)
  })
  plaque(fairs[theme][0],3.6,.89,accent,0,4.51,fairway.stage+2.59,0)
  for(const side of sides)plaque(fairs[theme][5],.93,1.24,accent,side*2.87,1.88,fairway.stage+1.82,0)
  const host=actor('马','#bf4b2f',-1.63,.04,fairway.stage+1.65,.34,1.12)
  const life=streetLife(scene,theme,shops,{...builders,actor,plaque,sellers},penumbra)
  for(const side of sides){
    for(let edge=fairway.stage+2;edge<=fairway.end+1;edge+=1.08)block(side*(fairway.width+.83),edge,.61)
    for(let edge=0;edge<=7;edge++) {
      block(side*edge,fairway.end+.82,.64)
      block(side*edge,fairway.stage+1.74,.64)
    }
  }
  spot('return','归山门',0,fairway.exit,1.65)
  spots.at(-1).yaw=pi
  const glow=new T.PointLight(0xffbb69,4,9)
  scene.add(glow)
  function animate(time,visitor,customer,activity) {
    if(visitor&&typeof document!=='undefined'){
      for(const spot of counters){
        if(customer===spot)continue
        const near=!customer&&Math.hypot(spot.x-visitor.x,spot.z-visitor.z)<7.5
        if(near&&!spot.display)displayCase(scene,spot,spot.products)
        if(spot.display)spot.display.visible=near
      }
    }
    const hello=time%6
    host.userData.pose(time,hello<2.3?'wave':'idle',Math.min(1,hello/2.3))
    if(visitor)glow.position.set(visitor.x*.48,3.37,visitor.z-1.65)
    glow.intensity=scene.children.find(node=>node.isHemisphereLight)?.intensity<1.3?15:4
    life(time,visitor,customer,activity)
    for(const {puff,left,depth,index} of steam) {
      const rise=(time*.39+index/8)%1
      puff.position.set(left+.19*Math.sin(index*1.2+time)+.32*rise,1.43+rise*1.62,depth+.08*Math.cos(index))
      puff.scale.setScalar(.34+rise*.84)
      puff.material.opacity=.46*Math.sin(rise*pi)
    }
  }
  return animate
}
