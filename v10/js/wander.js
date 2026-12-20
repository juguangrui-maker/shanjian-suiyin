import * as T from './three.module.js'
import { paint } from './textile.js'
import { find,makeButton,open,list,primary,panel,toast } from './interface.js'

const stems='甲乙丙丁戊己庚辛壬癸'
export const toolsOfYear=['青竹简','藤玉环','日轮','朱灯','镇山印','陶埙','青锋','金镜','沧浪珠','雨铃']
export const zodiac=['不佩星冠','白羊','金牛','双子','巨蟹','狮子','处女','天秤','天蝎','射手','摩羯','水瓶','双鱼']
export function regalia(player,stem,star){
  const index=Math.max(0,stems.indexOf(stem))
  const gold=0xfbc465,red=0xd44a2c
  const tint=[0x50b795,0x53ac83,0xff7d23,0xdb4922,0xa75426,0xb78a5b,0xd4f4f2,0xa7dfdb,0x4db4cf,0x5c8dc1][index]
  const gear=new T.Group()
  gear.name=toolsOfYear[index]
  player.getObjectByName('waist').add(gear)
  gear.position.set(.014,.246,-.229)
  gear.rotation.z=-.24
  function part(shape,color,left=0,up=0,depth=0){
    const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color,metalness:color===gold?.48:.12,roughness:.31}))
    mesh.position.set(left,up,depth)
    gear.add(mesh)
    return mesh
  }
  const ring=(radius,width,color=gold)=>part(new T.TorusGeometry(radius,width,8,24),color)
  const stone=(radius,color,up=0)=>part(new T.SphereGeometry(radius,14,11),color,0,up)
  const stemPiece=(top,bottom,height,color,up)=>part(new T.CylinderGeometry(top,bottom,height,16),color,0,up)
  if(index===0){
    for(let bar=-2;bar<3;bar++)stemPiece(.033,.033,.35,tint,0).position.x=bar*.058
    for(const end of [-1,1])part(new T.BoxGeometry(.31,.021,.086),gold,0,end*.119)
  }else if(index===1||index===2||index===7){
    ring(.148,.023)
    ring(.112,.023,tint)
    if(index!==1)stone(.097,tint).scale.z=.48
    if(index===2)for(let ray=0;ray<8;ray++)part(new T.OctahedronGeometry(.037),gold,.19*Math.cos(ray*.7854),.19*Math.sin(ray*.7854))
    if(index===7)stemPiece(.022,.027,.13,gold,-.198)
  }else if(index===3||index===9){
    stemPiece(.075,.136,.18,tint,0)
    stemPiece(.056,.12,.08,gold,.115)
    stone(.044,gold,-.123)
    if(index===3)stone(.112,red).scale.y=1.14
  }else if(index===4){
    part(new T.BoxGeometry(.23,.161,.18),tint)
    stemPiece(.053,.07,.11,gold,.1)
  }else if(index===6){
    gear.rotation.z=-.69
    stemPiece(.03,.046,.54,tint,.066)
    part(new T.BoxGeometry(.218,.035,.055),gold,0,-.15)
    stemPiece(.021,.023,.15,red,-.225)
  }else{
    stone(.135,tint).scale.y=index===5?1.26:1
    if(index===8)ring(.172,.017)
    else for(let hole=-1;hole<=1;hole++)stone(.026,0x56251b,-.03).position.set(hole*.068,-.019,hole?-.12:-.131)
  }
  stone(.031,gold,-.209)
  stemPiece(.017,.028,.104,red,-.278)
  if(star){
    const mark=paint(192,192,brush=>{
      brush.fillStyle='#17514a'
      brush.fillRect(0,0,192,192)
      brush.fillStyle='#ffdb8e'
      brush.font='128px serif'
      brush.textAlign='center'
      brush.fillText(String.fromCodePoint(0x2647+star,0xfe0e),96,143)
    })
    const face=player.getObjectByName('face')
    const crown=new T.Mesh(new T.CircleGeometry(.103,30),new T.MeshBasicMaterial({map:mark}))
    crown.position.set(0,.268,.331)
    face.add(crown)
    const rim=new T.Mesh(new T.TorusGeometry(.106,.014,8,26),new T.MeshStandardMaterial({color:gold}))
    crown.add(rim)
  }
}

export function characterMenu(state,music){
  const lines=['照常走走','开心 · 一蹦一跳','有些累 · 慢慢走','健谈 · 和山客打招呼']
  list(lines.map((line,index)=>[line,()=>{
    state.personality=index
    panel.close()
    toast(['山风正好，照自己的步子走。','踩着拍子，把脚步放轻。','不必强打精神，今天慢一点也好。','走近市集的山客，听一声问候。'][index])
  }]))
  primary('音乐星球 · 和山客对一曲',()=>starsGame(music))
}
function starsGame(music){
  open('音乐星球','太小岁　／　听音小游戏','<p>听山客敲三颗星，再依次点亮。没有倒计时，随时可以重听。</p><div id="stars-game"></div><p id="answer" aria-live="polite"></p>')
  const labels='宫商角徵羽'
  const answer=find('#answer')
  const goal=Array.from({length:3},()=>Math.floor(Math.random()*5))
  let cursor=0,shown=false
  function play(){
    cursor=0
    if(!music.enabled)music.toggle()
    music.motif(goal.join(''))
    answer.textContent=shown?'山客：'+goal.map(note=>labels[note]).join('　'):'请接这一句　○ ○ ○'
  }
  for(const [note,name] of [...labels].entries()){
    const button=makeButton(name,()=>{
      if(cursor===3)return
      music.bell([261.63,293.66,329.63,392,440][note])
      if(goal[cursor]!==note){
        cursor=0
        answer.textContent='没关系，从第一声再试。可以看提示。'
      }else{
        cursor++
        answer.textContent=cursor===3?'合上了！这段旋律送给你。':'● '.repeat(cursor)+'○ '.repeat(3-cursor)
        if(cursor===3)music.motif(goal.join('')+'52310')
      }
    })
    button.style.animationDelay=(-note*.91)+'s'
    find('#stars-game').append(button)
  }
  list([['再听一遍',play],['看提示',()=>{shown=true;play()}],['换一题',()=>starsGame(music)],['继续游园',()=>panel.close()]])
  play()
}
let nextChat=0
export function characterStep(personality,player,time,moving,scene){
  if(personality===1){
    player.userData.expression('joy')
    if(moving)player.position.y+=.16*Math.abs(Math.sin(time*8.8))
  }
  if(personality===2){
    player.getObjectByName('waist').rotation.x+=.21
    player.getObjectByName('neck').rotation.x+=.13
  }
  if(personality!==3||time<nextChat||panel.open)return
  const guest=scene.children.find(node=>node!==player&&node.name.startsWith('山客·')&&node.position.distanceTo(player.position)<3.4)
  if(!guest)return
  nextChat=time+8
  player.userData.expression('joy')
  toast('你：山里好呀！　'+guest.name+'：'+['要去学堂听一章吗？','新蒸的桂花糕，可香了。','听，下一声是给你的。','来，和我踩两步鼓点！'][Math.floor(time)%4])
}
