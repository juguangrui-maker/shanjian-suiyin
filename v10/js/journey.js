import * as T from './three.module.js'
import { find,panel,content,open,primary,list,action,cue,dissolve,toast } from './interface.js'
import { thresholdCast } from './threshold.js'
import { portrait } from './paintings.js'
import { relationship,describe } from './destiny.js'
import { arrival } from './layout.js'

const paths={
  queue:[6,[[0,arrival],[0,39]]],
  gallery:[6,[[0,39],[0,25]]],
  escort:[10,[[0,25],[3.55,24],[3.55,20],[0,16],[0,-7]]]
}
const routes=Object.fromEntries(Object.entries(paths).map(([key,[seconds,points]])=>
  [key,{seconds,curve:new T.CatmullRomCurve3(points.map(([left,depth])=>new T.Vector3(left,.045,depth)),false,'catmullrom',.14)}]))
export function procession(area,people,music,camera,callbacks){
  const cast=thresholdCast(area.scene)
  const scroll=find('#prologue')
  let phase='free',age=0,runAfter=null,desired=null
  function step(next){
    const prior=phase
    phase=next
    age=0
    panel.close()
    scroll.hidden=phase!=='intro'
    action()
    cue()
    if(phase==='free')delete document.body.dataset.gate
    else document.body.dataset.gate=phase
    callbacks.controls()
    if(phase==='intro'){
      action('点击进入太岁驾到 · 随众候灯',()=>{music.start();music.chime();step('queue')})
    }else if(phase==='queue')cue('山门 · 候灯','随前一位山客向前，提灯人会为你验灯。')
    else if(phase==='check'){
      cue('提灯人 · 验灯','岁君守望来人。灯亮时，请持灯过门。')
      action('呈灯 · 验过山门',()=>{music.chime();step('gallery')})
    }else if(phase==='gallery')cue('过门 · 见岁','东西两廊，六十位岁君。')
    else if(phase==='exhibit'){
      cue('甲子陈列馆','绕过影壁，才是主殿。')
      action('观展 · 与祈福人交谈',exhibition)
    }else if(phase==='escort')cue('随祈福人 · 绕影壁','过桥时，听听水声。')
    else if(prior==='exhibit'){
      callbacks.free(desired)
      desired=null
    }
  }
  function exhibition(){
    const browse=offset=>{
      open('甲子陈列馆','十二生肖 · 六十甲子　／　'+(offset/12+1)+' 卷',
        '<p>十天干与十二地支顺次相配，六十组为一轮。丁未年，未羊值年。选一幅像，看看这一年的叮嘱。</p><div class="portraits"></div>')
      const wall=find('.portraits')
      for(const profile of people.slice(offset,offset+12)){
        const button=document.createElement('button')
        const image=new Image()
        image.src=portrait(profile)
        image.alt=profile.name+'太岁'
        button.append(image,profile.name+'·'+profile.animal)
        button.onclick=()=>{
          const card=relationship(profile.animal)
          open(profile.name+' · '+profile.nayin,describe(card),'<p>'+card.words+'</p><p>值、冲、刑、破、害是游戏采用的关系，可能并见；其余为平。不是祸福预言。</p>')
          image.className='portrait-sheet'
          content.prepend(image)
          primary('回到陈列',()=>browse(offset))
        }
        wall.append(button)
      }
      list([['上一卷',()=>browse((offset+48)%60)],['下一卷',()=>browse((offset+12)%60)]])
      primary('问祈福人 · 领免费岁卡',callbacks.ticket)
      primary(phase==='free'?'回到园中':desired?'先去'+desired.name:'先游园 · 稍后来领卡',()=>step('free'))
    }
    browse(0)
  }
  function update(delta,time,player,pet){
    const segment=routes[phase]
    age+=delta
    const ratio=segment?Math.min(1,age/segment.seconds):0
    const point=player.position
    if(segment){
      segment.curve.getPointAt(ratio,point)
      const direction=segment.curve.getTangentAt(ratio)
      player.rotation.y=Math.atan2(direction.x,direction.z)
      if(phase==='escort')point.y+=.066*Math.sin(Math.PI*T.MathUtils.clamp((point.z-9.5)/10.15,0,1))
    }
    cast(time,phase,ratio,point)
    if(phase==='free')return
    player.userData.pose(time,segment?'walk':'idle')
    player.userData.expression(phase==='check'?'joy':'idle')
    pet.position.copy(point)
    pet.position.x-=phase==='escort'?.73:1.04
    pet.position.z+=.54
    pet.rotation.y=player.rotation.y
    pet.userData.pose(time,segment?'walk':'idle')
    area.animate(time,point)
    const mobile=camera.aspect<.84
    const intro=phase==='intro'||phase==='queue'
    const checking=phase==='check'
    const east=phase==='escort'?point.x*.72:0
    const height=intro?2.68:checking?1.59:2.14
    const depth=intro?6.4:checking?3.38:4.71
    camera.position.set(point.x+(checking?1.15:-.22),height,point.z+depth)
    camera.lookAt(checking?-.93:east,checking?1.04:intro?2.63:1.59,point.z-(checking?.19:5.1))
    camera.fov=mobile?(checking?66:81):intro?52:54
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    area.director.clearCutaway(point)
    if(segment&&ratio>=1){
      if(phase==='escort'){
        const enter=runAfter
        runAfter=null
        desired=null
        step('free')
        enter()
      }else step(phase==='queue'?'check':'exhibit')
    }
  }
  return {update,exhibition,get phase(){return phase},get active(){return phase!=='free'},
    begin(){desired=runAfter=null;dissolve();step('intro')},
    select(spot){
      desired=spot
      if(phase==='exhibit')exhibition()
      else toast('已记下「'+spot.name+'」，过山门、观展后即可前往。')
    },
    escort(enter){runAfter=enter;desired=null;step('escort')},
    clear(){desired=null;runAfter=null;step('free')}}
}
