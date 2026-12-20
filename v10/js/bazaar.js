import * as T from './three.module.js'
import { displayCase,compose,shopCall,salesLine } from './wares.js'
import { find,makeButton } from './interface.js'

export function bazaar(music,archive,collected,collect,dismiss){
  const layer=document.createElement('section')
  layer.id='bazaar'
  layer.hidden=true
  layer.innerHTML='<aside role="status"></aside><div class="wares"></div><div class="turn" hidden></div><section class="manual" hidden></section>'
  document.body.append(layer)
  const bubble=layer.querySelector('aside'),tags=layer.querySelector('.wares')
  const turn=layer.querySelector('.turn'),manual=layer.querySelector('.manual')
  const studio=new T.Scene(),lens=new T.PerspectiveCamera(36,1,.05,50)
  const sun=new T.DirectionalLight(0xffe4bf,2.25)
  sun.position.set(3,5,4)
  const edge=new T.DirectionalLight(0x83d6ff,2.42)
  edge.position.set(-3,2,-2)
  studio.add(sun,edge,new T.HemisphereLight(0xfff7e3,0xbd8979,1.98))
  let casework
  const pivot=new T.Group()
  studio.add(pivot)
  function disc(radius,up,color){
    const base=new T.Mesh(new T.CylinderGeometry(radius,radius+.022,.064,64),new T.MeshStandardMaterial({color,roughness:.34}))
    base.position.y=up
    studio.add(base)
  }
  disc(.84,-.856,0xb17932)
  disc(.79,-.79,0x733c2c)
  disc(.68,-.747,0x2b8278)
  const point=new T.Vector3()
  let products=[],selected=null,drag=null,opened,keeper,held=false
  const say=text=>{bubble.textContent=keeper+'：'+text}
  const back=()=>{
    if(!selected)return
    selected=null
    pivot.clear()
    turn.hidden=manual.hidden=true
    casework.visible=true
    tags.hidden=find('#counter').hidden=false
    delete document.body.dataset.inspect
    say('慢慢挑，点案上哪一件，我就捧给您看。')
    music.resumeScene()
  }
  const reset=()=>{
    back()
    casework=null
    products=[]
    manual.replaceChildren()
    tags.replaceChildren()
    layer.hidden=true
  }
  function pick(index){
    const product=products[index]
    music.stop()
    selected=product
    opened=performance.now()
    drag=null
    held=false
    const model=casework.children[index].clone()
    model.position.set(0,0,0)
    model.scale.setScalar(1)
    pivot.clear()
    pivot.rotation.set(0,-.23,0)
    pivot.add(model)
    casework.visible=false
    tags.hidden=find('#counter').hidden=true
    manual.hidden=turn.hidden=false
    document.body.dataset.inspect=product.form
    say(collected.has(product.item)?'又见面了！这件「'+product.item+'」已在您的档案里，听听旧曲？':salesLine(product))
    manual.innerHTML='<small>太小岁　／　'+product.name+'　'+(index+1)+' · 3</small><strong>'+product.item+'</strong><p>'+product.meaning+'</p><p>左右转动，上下翻看。带走时，按器物音型和你的本命音生成《'+product.tune+'》，可在档案回听。</p><div></div>'
    const actions=manual.querySelector('div')
    const tune=()=>archive.data.items.find(entry=>entry.name===product.item)
    const listen=()=>{
      const entry=tune()
      const score=entry?.melody||compose(product,0)
      if(!music.enabled)music.toggle()
      music.motif(score,entry?.pitch||1)
      say((entry?'这就是您的':'试奏一曲')+'《'+product.tune+'》，您听，尾音还在呢。')
    }
    const take=makeButton(collected.has(product.item)?'已入档 · 重听':'模拟带走 · 免费',()=>{
      if(collected.has(product.item))return listen()
      collect(product)
      take.textContent='已入档 · 重听'
      say('收好啦！您的《'+product.tune+'》已经谱好，往后在档案里一点就能听。')
    })
    take.className='action'
    actions.append(makeButton('试听',listen),makeButton('转半圈',()=>{held=true;pivot.rotation.y+=Math.PI}),
      makeButton('换一件',()=>pick((index+1)%products.length)),take,makeButton('放回柜台',back))
    manual.scrollTop=0
  }
  turn.onpointerdown=event=>{
    turn.setPointerCapture(event.pointerId)
    held=true
    drag={left:event.clientX,top:event.clientY,tilt:pivot.rotation.x,yaw:pivot.rotation.y}
  }
  turn.onpointermove=event=>{
    if(!drag)return
    pivot.rotation.y=drag.yaw+(event.clientX-drag.left)*.014
    pivot.rotation.x=T.MathUtils.clamp(drag.tilt+(event.clientY-drag.top)*.012,-1.28,1.28)
  }
  turn.onlostpointercapture=turn.onpointercancel=turn.onpointerup=()=>drag=null
  addEventListener('keydown',event=>{
    if(layer.hidden||event.key!=='Escape'||find('dialog[open]'))return
    selected?back():dismiss()
  })
  function enter(scene,spot){
    const shop=spot.shop
    products=spot.products
    keeper=shop.keeper
    layer.hidden=false
    say(shopCall(shop))
    casework=displayCase(scene,spot,products)
    casework.visible=true
    products.forEach((entry,index)=>{
      const button=makeButton(entry.item,()=>pick(index))
      button.setAttribute('aria-label','把玩'+entry.item)
      tags.append(button)
    })
  }
  function frame(camera,renderer){
    if(!selected){
      for(const [index,model] of casework.children.entries()){
        model.getWorldPosition(point)
        point.y+=.57
        point.project(camera)
        const button=tags.children[index]
        button.style.left=(1+point.x)*50+'%'
        button.style.top=(1-point.y)*50+'%'
        const top=point.y
        model.getWorldPosition(point)
        point.y-=.49
        point.project(camera)
        button.style.height=Math.round((top-point.y)*innerHeight*.5+26)+'px'
      }
      return false
    }
    const age=(performance.now()-opened)/1000
    const narrow=innerWidth<760&&innerHeight>innerWidth
    if(!held)pivot.rotation.y=-.23+Math.sin(age*.79)*.64
    pivot.position.y=.013*Math.sin(age*2.1)
    pivot.scale.setScalar(.78+.22*T.MathUtils.smoothstep(age,0,.46))
    lens.aspect=camera.aspect
    const short=narrow&&innerHeight<670
    const distance=narrow?Math.max(short?8.5:7.1,3/lens.aspect):Math.max(3.65,4.6/lens.aspect)
    lens.position.set(0,.61,distance)
    lens.lookAt(0,0,0)
    lens.setViewOffset(innerWidth,innerHeight,narrow?0:innerWidth*.15,narrow?innerHeight*(short?.108:.135):0,innerWidth,innerHeight)
    studio.background=new T.Color(0x123740)
    renderer.render(studio,lens)
    return true
  }
  return {enter,reset,frame}
}
