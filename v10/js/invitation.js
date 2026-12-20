import {find,open,primary,select,content,panel,list} from './interface.js'
import {animals,yearSlot,relationship,nameCard,bellName,describe,signs,wishes,moods} from './destiny.js'
import {zodiac as stars} from './wander.js'
import {dressFor} from './characters.js'

export function invitation(state,profiles,seats,sessions,enter,tryOn) {
  open(tryOn?'试一袭山衣':'祈福人 · 请确认岁卡','岁次丁未　／　2027 · 预演',
    '<section id="year-card" aria-live="polite"></section><label>生肖<select id="animal"></select></label>')
  const zodiac=find('#animal')
  ;[...animals].forEach(animal=>zodiac.add(new Option(animal+'　·　属'+animal,animal)))
  zodiac.value=state.identity.animal
  const day=select('日柱','day',profiles.map(profile=>profile.name+' · '+profile.nayin+' · '+bellName(profile)+'音'),state.day.number-1)
  const appearance=select('山衣','attire',['女式 · 右搭左','男式 · 左搭右'],Number(state.gender==='男'))
  const pet=select('随行','companion',['母 · 灵兽','公 · 灵兽'],Number(state.pet==='公'))
  const star=select('星冠','star',stars,state.star||0)
  const controls=document.createElement('details')
  controls.innerHTML='<summary>不知道日柱？按生日查，或只填出生年</summary><label>出生年<input type="number" id="year" placeholder="估算生肖" min="1900" max="'+new Date().getFullYear()+'"></label><label>公历生日<input type="date" id="birth" min="1900-01-01"></label><p>只填年份按公历粗估。生日按当地历日换日、立春分年，年初可自行核对生肖。仅在本页计算，不上传。未填写则为自选试装。</p>'
  content.append(controls)
  const year=find('#year'),birth=find('#birth')
  const today=new Date()
  birth.max=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
  let natal=state.natal
  function update(){
    const attuned=relationship(zodiac.value)
    const chosen=profiles[day.selectedIndex]
    find('#year-card').innerHTML='<b style="color:'+attuned.color+'">'+describe(attuned)+'</b><span class="brocade" style="background:'+dressFor(chosen).color+'"></span>'+
      nameCard(attuned)+'<small>'+dressFor(chosen).colorName+'　·　'+attuned.words+'</small>'
  }
  zodiac.onchange=()=>{natal=null;birth.value=year.value='';update()}
  day.onchange=update
  year.oninput=()=>{
    birth.value=''
    natal=year.value&&year.validity.valid?profiles[yearSlot(year.valueAsNumber)]:null
    if(natal)zodiac.value=natal.animal
    update()
  }
  birth.oninput=()=>{
    year.value=''
    natal=null
    if(birth.value&&birth.validity.valid){
      const parts=birth.value.split('-').map(Number)
      const chart=window.Solar.fromYmdHms(...parts,12,0,0).getLunar().getEightChar()
      natal=profiles.find(item=>item.name===chart.getYear())
      zodiac.value=natal.animal
      day.selectedIndex=profiles.findIndex(item=>item.name===chart.getDay())
    }
    update()
  }
  update()
  function accept(){
    if(!year.validity.valid||!birth.validity.valid){
      controls.open=true
      return (year.validity.valid?birth:year).reportValidity()
    }
    state.natal=natal
    state.day=profiles[day.selectedIndex]
    state.star=star.selectedIndex
    state.pet=pet.selectedIndex?'公':'母'
    state.gender=appearance.selectedIndex?'男':'女'
    const chosen=natal||profiles.find(item=>item.animal===zodiac.value)
    state.attuned={...relationship(chosen.animal),number:natal?.number||0,day:state.day.name,tone:bellName(state.day)}
    year.value=birth.value=''
    panel.close()
    return chosen
  }
  if(tryOn){
    primary('换衣 · 试一声本命铃',()=>{const chosen=accept();if(chosen)enter(chosen)})
    return
  }
  const request=select('所求','first-wish',wishes,state.wish||0)
  const settings=document.createElement('details')
  settings.innerHTML='<summary>选席、场次与镜头　·　'+state.seat.label+'</summary>'
  content.append(settings)
  function option(...args){
    const menu=select(...args)
    settings.append(menu.parentElement)
    return menu
  }
  const slot=option('场次','slot',sessions,state.session)
  const seat=option('座位','seat',seats.map(item=>item.label+'　'+(Math.floor((item.number-1)%30/5)+1)+' 排'),state.seat.number-1)
  const version=option('迎岁','version',['提灯迎客','古画正位'],Number(state.classic))
  const camera=option('上香','orbit',['环绕一周','静镜'],Number(state.still))
  const voice=option('太岁寄语','narration',['只看题字','本机中文朗读（若支持）'],Number(state.narrate))
  const take=option('演绎','take',['万里如约 · A','万里如约 · B'],Number(state.version==='B'))
  seat.onchange=()=>settings.querySelector('summary').textContent='选席、场次与镜头　·　'+seats[seat.selectedIndex].label
  primary('确认所愿 · 随祈福人入殿',()=>{
    const chosen=accept()
    if(!chosen)return
    state.session=slot.selectedIndex
    state.classic=!!version.selectedIndex
    state.wish=request.selectedIndex
    state.still=!!camera.selectedIndex
    state.narrate=!!voice.selectedIndex
    state.version=take.selectedIndex?'B':'A'
    state.seat=seats[seat.selectedIndex]
    enter(chosen)
  })
  content.insertAdjacentHTML('beforeend','<p class="fine">本场免费。亮灯为本年关系，可并见；无五类关系时亮平灯。采用两支论刑，非吉凶判断。三幕礼乐约 5 分钟，另有三拜、七声和领福礼。可逐幕跳过。</p>')
}
export function intention(accept,preferred=0){
  open('一念入灯','静坐　／　听见自己','<p>此刻，心在何处？</p>')
  const mood=select('心境','mood',moods,0)
  const wish=select('此愿','prayer',wishes,preferred)
  primary('合掌 · 送愿入灯',()=>{
    panel.close()
    accept(mood.selectedIndex,wish.selectedIndex)
  })
}
export function viewCard(guest){
  open(guest.label,'丁未岁灯　／　'+(guest.number?'年柱第 '+guest.number+' 位':'自选生肖')+' · 属'+guest.animal,
    '<p>日柱 '+guest.day+'　／　'+guest.tone+'音铃</p>'+nameCard(guest)+'<p>'+guest.poem+'</p><p id="meaning">选一盏灯，听它的叮嘱。</p>')
  list(Object.entries(signs).map(([key,[color,word,line]])=>[key+' · '+word,()=>{
    find('#meaning').textContent=line
    find('#meaning').style.color=color
  }]))
  content.insertAdjacentHTML('beforeend','<p class="fine">丁未演绎：羊值，牛冲兼刑，狗刑兼破，鼠害，其余平。刑取两支相见，不以此断人祸福。五行衣冠与礼乐为游戏创作。</p>')
}
