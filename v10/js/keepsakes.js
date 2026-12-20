import * as T from './three.module.js'
import { find,open,content,primary,panel,list,makeButton,toast } from './interface.js'
import { storyPanel } from './light-script.js'
import { interludes,gardenTrack,seasonalProgram } from './interludes.js'
import { tracks } from './water.js'
import { fairFor,fairs,catalogue } from './fair.js'

const storageKey='sui:academy:archive:1'
const levels=[0,3,10,24]
const titles=['相遇','缀珠','流金','星冠']
const costs={private:6,care:6,sticker:3}
const offers={private:'本命音 · 全曲',care:'栖心曲 · 全曲',sticker:'太小岁 · 祈福符贴'}
const practice=[
  ['宜留白','今天先安排一段不被打扰的时间，别把空隙全填满。'],
  ['宜相问','把猜测换成一句问候，给对方留下回答的时间。'],
  ['宜收束','收尾一件小事，别急着同时答应三件事。'],
  ['宜慢行','把最着急的决定留到散步之后。'],
  ['宜动笔','先写三行，再决定这件事值不值得继续。']
]
export function calendar(now=Date.now()){
  const date=new Date(now+28800000)
  const day=date.toISOString().slice(0,10)
  const lunar=window.Solar.fromYmdHms(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate(),12,0,0).getLunar()
  const next=lunar.getNextJieQi(true)
  const fair=fairFor(new Date(now))
  const term=lunar.getJieQi()||lunar.getPrevJieQi(true).getName()
  return {day,stem:lunar.getDayInGanZhi(),term,program:seasonalProgram(term,fair),festival:[lunar.getJieQi(),fair?fairs[fair][0]:''].filter(Boolean).join(' · '),
    next:next.getName()+' · '+next.getSolar().toYmd()}
}

export function adornments(player,pet){
  const face=player.getObjectByName('face')
  const crown=new T.Group()
  const gilt=new T.MeshStandardMaterial({color:0xffcc6e,roughness:.35,metalness:.24,emissive:0x70451c})
  const jade=new T.MeshStandardMaterial({color:0x107b73})
  const mesh=(parent,shape,material,left,top,depth)=>{
    const part=new T.Mesh(shape,material)
    part.position.set(left,top,depth)
    parent.add(part)
    return part
  }
  face.add(crown)
  mesh(crown,new T.CylinderGeometry(.27,.407,.17,24),jade,0,.305,-.033)
  mesh(crown,new T.TorusGeometry(.38,.024,6,32),gilt,0,.252,-.033).rotation.x=Math.PI/2
  for(const side of [-1,1]){
    const knots=Array.from({length:18},(_,index)=>{
      const angle=index*.34,radius=.197-index*.0074
      return new T.Vector3(side*(.375+radius*Math.sin(angle)),.31+radius*Math.cos(angle),.03+index*.008)
    })
    mesh(crown,new T.TubeGeometry(new T.CatmullRomCurve3(knots),24,.042,8),gilt,0,0,0)
  }
  const halo=mesh(pet,new T.TorusGeometry(.461,.015,6,48),new T.MeshBasicMaterial({color:0xffda68}),0,.51,-.23)
  const jewels=Array.from({length:7},(_,index)=>{
    const angle=index*.5-1.5
    return mesh(pet,new T.OctahedronGeometry(.047),gilt,Math.sin(angle)*.283,.72+Math.cos(angle)*.234,.328)
  })
  return (awards,rank)=>{
    crown.visible=awards.crown
    for(const side of [-1,1])face.getObjectByName('crest'+side).scale.setScalar(crown.visible?0:1)
    halo.visible=awards.halo
    player.userData.hasBell=awards.bell
    jewels.forEach((item,index)=>item.visible=Math.abs(index-3)<rank+.01&&rank>0)
    pet.scale.setScalar(1+.036*rank)
    player.userData.seal(awards.crown)
    pet.userData.seal(awards.halo)
  }
}

export function createArchive(music,state,callbacks){
  const data={items:[],plays:0,points:0,notice:'',subscribed:false,rights:[],stats:{},stories:[],tags:0}
  try{Object.assign(data,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{}
  let cleared=false
  const save=()=>{
    if(cleared)return
    try{localStorage.setItem(storageKey,JSON.stringify(data))}
    catch{toast('浏览器未能保存，仅本场有效')}
  }
  const rank=()=>levels.filter(points=>points<=data.points).length-1
  const craft=name=>catalogue.find(product=>product.item===name)
  function record(name,key,detail='',story=null,score={}){
    if(!tracks[key]&&!interludes[key]&&!craft(name))throw Error('未登记的乐曲：'+key)
    data.items.unshift({name,key,detail,story,when:Date.now(),...score})
    save()
  }
  function finish({wish,tag,acts}){
    data.tags++
    const context='丁未太岁 · 属'+state.attuned.animal+' · '+state.attuned.label+' · '+wish+' · 已化太岁（游戏礼成）'
    record('岁灯福袋',acts[0].key,context)
    record('丁未羊角冠',acts[1].key,context)
    record('灵伴金晕',acts[2].key,context)
    record('本命铃 · '+state.attuned.tone+'音',acts[1].key,context)
    record('赐福卡 · '+tag,acts[0].key,context+'。'+state.attuned.words+' 岁末重听一曲，记下一件心愿的回音。')
  }
  function unlock(kind,variant,done){
    const key=kind+':'+variant
    if(data.rights.includes(key))return done()
    open(offers[kind],'太小岁　／　模拟解锁','<p>本机演示价 ¥'+costs[kind]+'，仅对应本件。不会扣款，不会建立订单。三幕主礼始终免费。</p>')
    primary('本机模拟解锁 · 不扣款',()=>{
      if(!data.rights.includes(key))data.rights.push(key)
      save()
      panel.close()
      done()
    })
    primary('暂不解锁',()=>panel.close())
  }
  function support(){
    open('添一盏灯','自愿打赏　／　未接入收款','<p>三幕礼乐免费。你的陪伴已经很好。也可试选 ¥9.9 的单次支持设想。下面只演示心意，不收钱，也不影响任何祝福。</p>')
    list([3,6,9.9,12].map(value=>['¥'+value+' · 试选',()=>{
      panel.close()
      toast('心意已收到 · 仅演示，未扣款')
    }]))
  }
  let voice=false,bookOpen=false
  function stopVoice(){
    voice=false
    if(bookOpen)window.speechSynthesis?.cancel()
  }
  panel.addEventListener('close',()=>{
    if(!bookOpen||panel.open)return
    stopVoice()
    bookOpen=false
    if(music.current==='ink')music.resumeScene()
  })
  function comic(story,index=0){
    if(!bookOpen){
      bookOpen=true
      music.play('ink',true,2)
    }
    const text=story[index]
    open(index<2?'四柱入画':'近岁寄语','太小岁 · 岁君小传　'+(index+1)+' / '+story.length,
      '<canvas class="comic" width="800" height="450" role="img" aria-label="岁君与瑞羊 · '+['踏春','赏荷','望秋','冬藏'][index]+'"></canvas><p></p>')
    storyPanel(content.querySelector('canvas'),index)
    content.querySelector('p').textContent=text
    const speak=()=>{
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return toast('此设备不支持朗读，可安静翻阅。')
      window.speechSynthesis.cancel()
      const phrase=new SpeechSynthesisUtterance(text)
      phrase.pitch=.92
      const voices=window.speechSynthesis.getVoices().filter(item=>item.lang.startsWith('zh')&&item.localService)
      const local=voices.find(item=>item.lang==='zh-CN'&&item.name.includes('Grandpa'))||voices[0]
      if(!local)return toast('未找到本机中文语音，可先自行阅读。')
      phrase.lang=local.lang
      phrase.voice=local
      phrase.rate=.88
      phrase.volume=.92
      voice=true
      phrase.onerror=event=>{if(!['interrupted','canceled'].includes(event.error))toast('朗读不可用，请先自行阅读。')}
      window.speechSynthesis.speak(phrase)
    }
    if(voice)speak()
    const control=makeButton(voice?'关朗读 · 自读':'本机中文朗读',()=>{
      if(voice)stopVoice()
      else speak()
      control.textContent=voice?'关朗读 · 自读':'本机中文朗读'
    })
    content.append(control)
    list([['上一页',()=>comic(story,Math.max(0,index-1))],[index<story.length-1?'下一页':'合上画册',()=>index<story.length-1?comic(story,index+1):panel.close()]])
    const preserve=makeButton('保存这份解读到本机档案',()=>{
      if(!data.stories.some(entry=>entry.join('')===story.join('')))data.stories.unshift(story)
      save()
      toast('已存入档案')
      preserve.textContent='已保存 · 可在档案重读'
      preserve.disabled=true
    })
    preserve.className='action'
    content.append(preserve)
    content.insertAdjacentHTML('beforeend','<p class="fine">游戏意象，不作现实预测。保存后四柱文字仅留此浏览器。</p>')
  }
  function interpretation(profile,chart){
    const pictures={金:'窗前一线金光。把纷乱的事分开，只拾起最要紧的那一件',木:'雨后新长的一片叶。给正在学的事留一点长大的时间',水:'拐过青石的一弯溪。遇见难走的路，慢一点也能向前',火:'风里有人替你护着灯。把这份暖意也留一点给自己',土:'山脚下的一方石阶。停稳了，再抬脚去够下一步'}
    const story=[
      chart?chart.map(column=>column.pillar+'为'+column.ganzhi+'，'+column.nayin).join('。')+'。':'你带来的这一音是'+profile.name+'，纳音为'+profile.nayin+'。未填四柱，就从这一幅山水读起。',
      chart?chart[2].reading+' '+chart[3].reading:'我听见的，是'+pictures[profile.element]+'。',
      '丁未岁，'+state.attuned.practice+'。'+state.attuned.poem+' 接下来几天，'+practice[profile.number%5][1],
      '别急着给这一年下结论。下一次翻开这页，带一件小小的好事来，讲给我听。'
    ]
    return story
  }
  function schedule(){
    const info=calendar()
    open('四时演出历','山水入弦 · 节气场','<p>二十四节气、迎春、端午和中秋集，园里开放应季场。'+(info.festival?'今日 · '+info.festival:'下一场 · '+info.next)+'。订阅后在当日打开游戏时提醒，无后台推送。</p>')
    const current=document.createElement('p')
    current.id='today'
    current.textContent=(info.festival||info.term)+' · 本期《'+info.program.name+'》　／　可随到随听'
    content.append(current)
    primary(data.subscribed?'取消园内提醒':'订阅演出 · 仅园内',()=>{
      data.subscribed=!data.subscribed
      save()
      schedule()
    })
    primary('去四时乐台',()=>callbacks.go('stage'))
  }
  function show(){
    const level=rank()
    open('我的有声档案','太小岁　／　仅存于本机','<p>听音 '+data.points+' 分 · 灵伴「'+titles[level]+'」'+(level<3?' · 再听 '+(levels[level+1]-data.points)+' 分钟添新饰':'')+'。每分钟一分，不评判音乐品味。</p>')
    list([['今日开运音',()=>daily()],['节气演出历',schedule],['四柱听音',callbacks.chart],['游园记录',stats]])
    primary('听主题曲《太小岁 · 灯归山》',()=>callbacks.listen('lanterns','太小岁 · 灯归山'))
    for(const story of data.stories)content.append(makeButton('重读 · '+story[0].slice(0,12)+'…',()=>comic(story)))
    if(!data.items.length)content.insertAdjacentHTML('beforeend','<p>收好一张愿签后，就能从这里重听它的声音。</p>')
    for(const item of data.items){
      const product=craft(item.name)
      const title=product?.tune||(tracks[item.key]||interludes[item.key]).title
      const entry=makeButton(item.name,()=>product?callbacks.playItem(product,item):callbacks.listen(item.key,item.name),
        new Date(item.when).toLocaleString('zh-CN')+'　'+item.detail+'　／　回听《'+title+'》')
      entry.className='album-entry'
      entry.setAttribute('aria-label','太小岁 · '+item.name+' · 回听《'+title+'》')
      content.append(entry)
      if(item.story)content.append(makeButton('翻开解读漫画',()=>comic(item.story)))
    }
    primary('管理本机记录',()=>{
      open('清除太小岁档案？','仅此浏览器','<p>这会清除本版本的档案、积分、模拟解锁、礼成标记与停留记录。不可撤销。</p>')
      primary('确认清除并重新入山',()=>{
        try{
          for(const key of [storageKey,'tingyu:v10:dingwei','tingyu:v10:goods'])localStorage.removeItem(key)
        }catch{return toast('未能清除，请检查浏览器的本地存储设置。')}
        cleared=true
        location.reload()
      })
    })
  }
  function reminder(){
    const info=calendar()
    if(data.notice===info.day)return ''
    data.notice=info.day
    save()
    const announcement=data.subscribed&&info.festival?' · 今日有'+info.festival+'场':''
    return '今日开运音《'+interludes[gardenTrack()].title+'》'+announcement
  }
  function daily(automatic=false){
    const info=calendar()
    if(automatic&&data.notice===info.day)return
    data.notice=info.day
    save()
    const hint=practice[(info.stem.charCodeAt(0)+info.stem.charCodeAt(1)+state.day.number)%practice.length]
    const play=gardenTrack()
    open('今日开运音 · '+interludes[play].title,info.day+'　／　'+info.stem+'日',
      '<p>'+state.day.name+' · '+state.day.nayin+'　／　'+hint[0]+'<br>'+hint[1]+'</p><p class="fine">依所选日柱与今日干支配对的游戏寄语，不作吉凶预测。</p>')
    primary('听一段 · 今日山音',()=>callbacks.listen(play,'今日山音'))
    primary('换我的日柱',callbacks.chooseDay)
    primary('继续游园',()=>panel.close())
    if(data.subscribed&&info.festival)primary('今日 · '+info.festival+'演出',()=>callbacks.go('stage'))
  }
  let previousTrack='',previous=0
  function count(){
    const song=music.song
    const diff=song.currentTime-previous
    previous=song.currentTime
    if(previousTrack===music.current&&music.enabled&&!song.paused&&!song.seeking&&diff>0&&diff<1.6&&music.volumes.music>0&&!document.hidden){
      data.plays+=diff
      if(data.plays>=60){
        data.plays-=60
        data.points++
        save()
        callbacks.grow(rank())
      }
    }
    previousTrack=music.current
  }
  setInterval(count,800)
  const phases={entry:'迎岁',bell:'本命铃',salute:'问安',incense:'取香',offering:'奉香',respect:'候拜',bow:'行拜',guide:'入席',settle:'安坐',intention:'心愿',answer:'送愿',quiet:'七声',change:'启幕',transition:'换幕',performance:'礼乐',finish:'礼成',gong:'本命钟',echo:'应铃',bag:'福袋',crown:'羊角冠',halo:'灵伴',tag:'挂签',takeBell:'领铃',three:'三响',farewell:'离殿'}
  const gates={intro:'入山笺',queue:'排队',check:'验灯',gallery:'过山门',exhibit:'陈列馆',escort:'绕影壁'}
  let current='',began=performance.now(),activeSeconds=0
  function timing(label,quit=false){
    const now=performance.now()
    if(current&&current!==label){
      const stat=data.stats[current]??={visits:0,time:0,exits:0}
      stat.visits++
      stat.time+=activeSeconds
      stat.exits+=Number(quit)
      activeSeconds=0
      save()
    }
    current=label
    began=now
  }
  function sample(label,paused){
    const now=performance.now()
    if(current&&!paused&&!document.hidden)activeSeconds+=Math.min(.4,(now-began)/1000)
    if(current!==label)timing(label)
    began=now
  }
  function stats(){
    open('游园记录','仅本机 · 无网络上报','<p>节点 / 次数 / 平均前台秒数 / 主动退出率。停留久也可能是困惑，不直接当作喜欢。</p>')
    const rows=Object.entries(data.stats).sort(([,first],[,second])=>second.exits/second.visits-first.exits/first.visits)
    for(const [key,stat] of rows){
      const line=document.createElement('p')
      line.textContent=key+'　'+stat.visits+' 次　'+Math.round(stat.time/stat.visits)+' 秒　'+Math.round(100*stat.exits/stat.visits)+'%'
      content.append(line)
    }
  }
  addEventListener('pagehide',()=>{
    if(cleared)return
    timing('',true)
    save()
    stopVoice()
  })
  return {data,record,finish,unlock,show,support,schedule,rank,comic,interpretation,daily,reminder,
    exit:()=>timing('',true),sample:(zone,paused)=>{
      const {phase,act}=document.body.dataset
      sample(phase?(phases[phase]||phase)+(phase==='performance'?act:''):(gates[zone]||zone),paused)
    }}
}
