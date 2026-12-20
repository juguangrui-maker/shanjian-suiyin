import * as T from './three.module.js'
import { paint } from './textile.js'

const goods=[
  ['card','莲心玉佩','jade','兔儿爷公仔','rabbit','翻开一笺，远山就在案头。'],
  ['pouch','如意同心结','knot','瑞羊抱福偶','ram','两股丝线并在一起，愿有人同你分担。'],
  ['card','岁安葫芦坠','gourd','福虎守门偶','tiger','印在纸上，惦记留在心里。'],
  ['cake','桂花香囊','pouch','月兔团圆偶','rabbit','愿久别重逢，也像新蒸的点心一样暖。'],
  ['vase','青山平安扣','jade','长乐葫芦','gourd','壶里藏一座山，把自在也收进去。'],
  ['bell','云纹瓷瓶','vase','如意瓷羊','ram','一声清响，提醒你慢下来。'],
  ['lantern','流苏小铜铃','bell','朱绳双钱结','knot','灯下人声暖，回家总有光。'],
  ['cup','白瓷茶宠虎','tiger','松风随行灯','lantern','留一盏好茶，等一位老友。']
]
const meanings={
  jade:'圆环留白，愿日子从容有余。',rabbit:'长耳听风，愿每次想念都有回音。',knot:'一线绾双环，愿相知的人常相伴。',
  ram:'小羊怀抱一枚福字，愿你常被温柔以待。',gourd:'葫芦谐福禄，愿小家丰足。',tiger:'虎头守门，愿小小的你也有大勇气。',
  pouch:'一缕清芬，记住今日的好心情。',vase:'瓶谐平，留一枝春色，寄一份平安。',bell:'把风装进铃里，等它替你问好。',
  lantern:'灯火引路，愿夜归的人不孤单。',cup:'小盏留香，一人清闲，两人知心。',cake:'点心圆圆，盼年年团圆。',card:'纸短情长，寄给最牵挂的人。'
}
const songs=['玉露','团圆','双环','天河','纳福','守岁','桂香','月照','山泉','云开','听雨','踏青','回风','灯结','春芽','归山']
const calls=[
  '客官，挑一笺好山水？送出去的可不止一张纸，还有一场雨。',
  '瞧这结，收得牢，解得开。挂在腰间，走起路来还会唱。',
  '新蘸的朱砂！客官，今儿想把这声平安捎给谁？',
  '桂花糕出笼喽！先闻一闻，再听听灶边的小曲儿。',
  '小小一只壶，装得下一座山。客官，凑近些瞧！',
  '风过窑口，瓷也会唱。您挑一件，听哪个音最合耳。',
  '一盏灯照两个人。客官，挑哪一盏带回家？',
  '一路好走？来坐，茶刚好。挑件小物，我给您奏一曲。'
]
const pitches={
  jade:'从玉环里望出去，整座山都是您的。',
  rabbit:'瞧，听见您来，耳朵都竖起来了！',
  knot:'想把谁和您绾在一处？听听这根红绳怎么说。',
  ram:'抱了一路福字，就等您来接。带它回家吧？',
  gourd:'一肚儿福，一肚儿禄。给您系上红绳？',
  tiger:'别瞧个头小，守起门来可神气！',
  pouch:'结口藏心事，绳头系牵挂。给谁捎一只？',
  vase:'不必折花，一座春山就能入瓶。',
  bell:'客官，听听它尾音里藏的那阵风。',
  lantern:'夜路再长，也有人为您留一盏灯。',
  cup:'盏里有茶，茶里有歌。您先听一口？',
  cake:'桂花香最懂秋天，您尝一曲？',
  card:'正面写福，背面藏安。翻过来瞧瞧？'
}
export function shopCall(shop){return calls[shop.index]}
export function salesLine(product){
  return '「'+product.item+'」和您有缘！'+pitches[product.form]
}
export function stock(shops){
  const extras=[]
  for(const shop of shops){
    const [form,first,shape,second,kind,meaning]=goods[shop.index]
    Object.assign(shop,{form,meaning})
    for(const [slot,item,style] of [[1,first,shape],[2,second,kind]]){
      const index=shop.index*2+slot-1
      extras.push({...shop,item,form:style,meaning:meanings[style],tune:songs[index]+'调',
        notes:String(slot+5)+shop.index+shop.notes.slice(0,5)+'0',slot})
    }
  }
  return extras
}
export function compose(product,seed){
  const base=[...product.notes].map(Number)
  const answer=base.map((note,index)=>Math.min(8,Math.max(0,note+(seed+index)%3-1)))
  const turn=base.map((_,index)=>base[(index+seed)%8])
  return [...base,...answer,...turn,...answer.slice(0,4),3,2,1,0].join('')
}
const red=0xc53724,gold=0xf5bd57,cream=0xffedcf,black=0x302134,jade=0x1ba596
export function makeWare(product){
  const group=new T.Group()
  group.name=product.item
  const {form,tint}=product
  function put(geometry,color,left,up,depth,metal=false){
    const material=new T.MeshStandardMaterial({color,roughness:metal?.26:.55,metalness:metal?.48:.04})
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(left,up,depth)
    group.add(mesh)
    return mesh
  }
  function bead(color,left,up,depth,width,height=width,thick=width){
    const mesh=put(new T.SphereGeometry(1,24,16),color,left,up,depth,color===gold)
    mesh.scale.set(width,height,thick)
    return mesh
  }
  const ring=(color,up,radius,thick,depth=0)=>put(new T.TorusGeometry(radius,thick,12,48),color,0,up,depth,true)
  const tier=(color,up,top,bottom,height)=>put(new T.CylinderGeometry(top,bottom,height,36),color,0,up,0,color===gold)
  function seal(up,depth,size,text='福'){
    const map=paint(256,256,brush=>{
      brush.fillStyle='#a22c22'
      brush.fillRect(0,0,256,256)
      brush.strokeStyle=brush.fillStyle='#ffda83'
      brush.lineWidth=7
      brush.strokeRect(9,9,238,238)
      brush.font='bold 178px "Kaiti SC",serif'
      brush.textAlign='center'
      brush.fillText(text,128,189)
    })
    const label=put(new T.BoxGeometry(size,size,.022),0xffffff,0,up,depth)
    label.material.map=map
    label.rotation.z=.08
  }
  function tassel(up){
    bead(gold,0,up,0,.065)
    bead(red,0,up-.094,0,.07)
    tier(gold,up-.15,.062,.062,.05)
    for(let index=-3;index<=3;index++)
      bead(index===0?gold:red,index*.032,up-.3,0,.021,.16,.019).rotation.z=index*.11
  }
  if(['tiger','ram','rabbit'].includes(form)){
    const fur=form==='tiger'?0xffa136:cream
    bead(tint,0,-.26,0,.35,.38,.29)
    bead(fur,0,.16,0,.45,.38,.36)
    for(const side of [-1,1]){
      const ear=form==='rabbit'?.26:.126
      bead(fur,.229*side,.51,0,.105,ear,.089).rotation.z=-side*.34
      bead(0xff9482,.229*side,.51,.054,.058,ear*.73,.043).rotation.z=-side*.34
      if(form==='ram'){
        ring(gold,.346,.14,.066,.12).position.x=side*.39
        for(let curl=0;curl<3;curl++)bead(cream,.115*side*curl,.45-curl*.027,.178,.125)
      }
      bead(black,.176*side,.143,.33,.049,.063,.026)
      bead(cream,.18*side,.17,.356,.015)
      bead(0xf88779,.248*side,.051,.289,.06,.035,.022)
      bead(cream,.065*side,.026,.35,.083,.072,.049)
      bead(fur,.233*side,-.52,.095,.14,.116,.159)
      bead(fur,.234*side,-.274,.21,.103,.132,.106).rotation.z=side*.33
    }
    if(form==='tiger'){
      for(const up of [.26,.316,.37])bead(black,0,up,.36*Math.sqrt(1-((up-.16)/.38)**2),.093,.014,.024)
      for(const side of [-1,1])for(const high of [.08,.176])bead(black,.373*side,high,.199,.064,.017,.022).rotation.y=side*.9
      bead(black,0,.337,.239,.023,.081,.092).rotation.x=-.68
    }
    bead(0x9f4130,0,.063,.397,.045,.031,.018)
    seal(-.28,.30,.307)
  }else if(form==='jade'||form==='knot'||form==='gourd'){
    ring(red,.54,.106,.02)
    bead(gold,0,.403,0,.062)
    if(form==='jade'){
      ring(jade,.073,.236,.118)
      ring(gold,.073,.325,.018,.065)
      ring(gold,.073,.132,.017,.063)
      for(let index=0;index<6;index++){
        const angle=index*Math.PI/3
        bead(cream,.239*Math.cos(angle),.073+.239*Math.sin(angle),.115,.024)
      }
    }else if(form==='knot'){
      for(const side of [-1,1])for(const layer of [-1,1]){
        ring(red,.08+layer*.133,.156,.047,layer*.029).position.x=side*.133
      }
      seal(.07,.089,.194)
    }else{
      bead(0xeea32c,0,-.057,0,.275,.252,.275)
      bead(gold,0,.233,0,.172,.168,.172)
      tier(red,.128,.133,.159,.068)
      seal(-.06,.27,.215)
    }
    tassel(-.262)
  }else if(form==='card'||form==='pouch'){
    if(form==='card'){
      put(new T.BoxGeometry(.72,1,.1),tint,0,0,0)
      put(new T.BoxGeometry(.675,.956,.11),gold,0,0,0)
      put(new T.BoxGeometry(.647,.925,.12),tint,0,0,0)
      ring(gold,0,.277,.012,.063)
      seal(0,.073,.328)
      seal(0,-.073,.328,'安')
    }else{
      bead(tint,0,-.105,0,.435,.424,.268)
      tier(tint,.36,.29,.167,.264)
      tier(gold,.238,.235,.235,.077)
      for(const side of [-1,1])ring(red,.223,.093,.026,.221).position.x=side*.083
      seal(-.112,.27,.327)
    }
  }else if(form==='vase'||form==='cup'||form==='cake'){
    if(form==='vase'){
      bead(jade,0,-.096,0,.367,.426,.367)
      tier(jade,.302,.139,.193,.301)
      tier(gold,.45,.179,.181,.042)
      seal(-.116,.365,.244,'山')
    }else if(form==='cup'){
      tier(cream,-.061,.453,.281,.52)
      tier(gold,.204,.472,.462,.037)
      tier(0x945127,.224,.425,.42,.012)
      seal(-.061,.382,.21,'茶')
    }else{
      for(let petal=0;petal<10;petal++){
        const angle=petal*Math.PI/5
        bead(0xffc868,.31*Math.cos(angle),0,.31*Math.sin(angle),.167,.225,.167)
      }
      tier(0xffdc8a,0,.325,.34,.461)
      seal(0,.453,.184,'桂')
    }
    tier(gold,form==='vase'?-.49:form==='cup'?-.34:-.246,.34,.371,.052)
  }else{
    ring(gold,.495,.101,.022)
    if(form==='lantern'){
      bead(red,0,.09,0,.382,.381,.382)
      for(let rib=0;rib<6;rib++)ring(gold,.09,.383,.009).rotation.y=rib*Math.PI/6
      seal(.09,.386,.278)
    }else{
      bead(jade,0,.129,0,.345,.316,.345)
      tier(jade,-.079,.309,.39,.236)
      seal(.064,.35,.218,'音')
    }
    tier(gold,.45,.115,.145,.077)
    tier(gold,-.215,form==='bell'?.4:.243,form==='bell'?.4:.249,.065)
    tassel(-.264)
  }
  return group
}
export function displayCase(scene,spot,products){
  if(spot.display)return spot.display
  const stand=new T.Group()
  stand.position.set(spot.shop.x,0,spot.shop.z)
  stand.rotation.y=spot.yaw
  products.forEach((entry,index)=>{
    const model=makeWare(entry)
    model.scale.setScalar(.68)
    model.position.set((index-1)*1.18,1.493,1.43)
    stand.add(model)
  })
  scene.add(stand)
  spot.display=stand
  return stand
}
