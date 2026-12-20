import * as T from './three.module.js'
import {grounds} from './layout.js'
import { find,makeButton,dissolve } from './interface.js'

export function makeAtlas(renderer,canvas,main,visit,home,profiles){
  const layer=find('#atlas'), mini=find('#mini'), stamp=mini.querySelector('canvas')
  const camera=new T.OrthographicCamera(-30,30,30,-30,.1,168)
  const point=new T.Vector3()
  let area,preview,origin,miniScale,redraw
  const active=()=>!layer.hidden
  function setup(place,small=false) {
    const ratio=small?1:innerWidth/innerHeight
    const street=place.fair!=null
    const depth=street?1.1:place===main?(grounds.south+grounds.north)/2:0
    const slope=small?.036:.35
    camera.position.set(0,62,depth+62*slope)
    camera.lookAt(0,0,depth)
    const reach=street?21.5:place===main?54:27
    const width=street?13.5:place===main?48:28
    const span=small?(street?23:place===main?63:29):Math.max(reach/Math.max(.52,1-151/innerHeight),width/ratio)
    camera.top=span
    camera.bottom=-span
    camera.left=-span*ratio
    camera.right=span*ratio
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return span
  }
  function render(place,small=false){
    place.director.clearCutaway(origin||point)
    const fog=place.scene.fog
    const haze=fog.density
    const hills=place===main && !small && place.scene.getObjectByName('层峦')
    const sky=place.scene.background
    try{
      if(hills){
        hills.visible=false
        place.horizon.visible=false
        place.scene.background=new T.Color(0x24423e)
      }
      if(small)fog.density=0
      else place.scene.fog=null
      renderer.render(place.scene,camera)
    }finally{
      if(hills){
        hills.visible=true
        place.horizon.visible=true
        place.scene.background=sky
      }
      place.scene.fog=fog
      fog.density=haze
    }
  }
  function drawMini(place,player) {
    if(preview!==place) {
      preview=place
      miniScale=setup(place,true)
      const size=Math.min(canvas.width,canvas.height,480)
      const density=renderer.getPixelRatio()
      renderer.setViewport(0,0,size/density,size/density)
      try {
        render(place,true)
        stamp.getContext('2d').drawImage(canvas,0,canvas.height-size,size,size,0,0,300,300)
      }finally{
        renderer.setViewport(0,0,canvas.width/density,canvas.height/density)
      }
    }
    const dot=mini.querySelector('i')
    const vector=point.copy(player)
    if(place.fair!=null)vector.z-=1.1
    else if(place===main)vector.z-=(grounds.south+grounds.north)/2
    vector.y=0
    vector.clampScalar(-miniScale*.92,miniScale*.92)
    dot.style.left=(50+vector.x*50/miniScale)+'%'
    dot.style.top=(50+vector.z*50/miniScale)+'%'
  }
  function layout(){
    if(!active())return
    redraw=true
    const unit=innerHeight/(2*setup(area))
    layer.style.setProperty('--edge-x',(area.fair!=null?26:area===main?73:35)*unit+'px')
    layer.style.setProperty('--edge-z',(area.fair!=null?34:area===main?77:31)*unit+'px')
    const pins=find('#pins')
    pins.replaceChildren()
    const marker=document.createElement('i')
    const projected=point.copy(origin).project(camera)
    marker.style.left=((1+projected.x)*50)+'%'
    marker.style.top=((1-projected.y)*50)+'%'
    pins.append(marker)
    const positions=[]
    for(const spot of area.spots) {
      const place=point.set(spot.x,0,spot.z).project(camera)
      const label=spot.profile?spot.id:spot.name+({stage:' · 可入座',gallery:' · 观展',main:' · 免费',reading:' · 翻书',care:' · 歇息'}[spot.id]||'')
      const node=makeButton(label,()=>{close();visit(area,spot)})
      node.className='pin '+spot.id
      pins.append(node)
      const width=node.offsetWidth,height=node.offsetHeight
      const left=(1+place.x)*innerWidth/2, top=(1-place.y)*innerHeight/2
      const center=left+Math.sign(spot.x)*(spot.shop?width*.61:0)
      const target={left,top,width,height}
      const clamp=T.MathUtils.clamp
      const X=clamp(center,width/2+4,innerWidth-width/2-4)
      const Y=clamp(top-height*.8,60+height/2,innerHeight-72-height/2)
      let best=Infinity
      for(const dx of [0,-.6,.6,-1,1]){
        for(const dy of [0,-1,1,-2,2,-3,3,-4,4]){
          const across=clamp(X+dx*width,width/2+4,innerWidth-width/2-4)
          const along=clamp(Y+dy*(height+4),60+height/2,innerHeight-72-height/2)
          const cover=positions.some(other=>Math.abs(other.across-across)<(other.width+width)/2+3 && Math.abs(other.along-along)<(other.height+height)/2+3)
          const dist=Math.hypot(across-center,along-Y)+(cover?2000:0)
          if(dist<best){
            best=dist
            Object.assign(target,{across,along})
          }
        }
      }
      positions.push(target)
      node.style.left=(target.across-width/2)+'px'
      node.style.top=(target.along-height/2)+'px'
      const path=document.createElement('em')
      path.style.left=left+'px'
      path.style.top=top+'px'
      path.style.width=Math.hypot(target.across-left,target.along-top)+'px'
      path.style.transform='rotate('+Math.atan2(target.along-top,target.across-left)+'rad)'
      pins.prepend(path)
    }
  }
  function close(){
    layer.hidden=true
    delete document.body.dataset.atlas
    dissolve()
  }
  function show(place,player,gardenPosition){
    layer.hidden=false
    document.body.dataset.atlas=''
    area=place
    layer.classList.toggle('street',place.fair!=null)
    origin=player.clone()
    find('#atlas h1').textContent=place===main?'听雨山居 · 全境':place.fair!=null?'烟火市集 · 八铺一台':place.residents[0].element+'音谷 · 本命帐'
    const routes=find('#routes')
    routes.replaceChildren(makeButton('收起',close))
    if(place!==main)routes.append(makeButton('全境图',()=>show(main,gardenPosition,gardenPosition)))
    routes.append(makeButton(place===main?'回山门':'回主园',()=>{close();home(place===main)}))
    if(!document.body.dataset.gate && (place.residents || place===main))routes.append(makeButton('寻本命帐',()=>{close();profiles()}))
    layout()
    dissolve()
  }
  addEventListener('resize',layout)
  addEventListener('keydown',event=>{if(active()&&event.key==='Escape')close()})
  function draw(){
    if(!redraw)return
    render(area)
    redraw=false
  }
  return {show,active,drawMini,draw,invalidate(){preview=null;redraw=true}}
}
