import {T,createWorld,avatar,animateAvatar,label,mesh} from './world.js';
import {Soundscape,MUSIC} from './audio.js';
import {findRoute} from './navigation.js';
import {expandRetreat} from './retreat-world.js';
import {installRetreat} from './retreat-ui.js';
import {installImmersiveWorld} from './immersive-world.js';
import {buildRitualGrounds} from './ritual-grounds.js';
import {ZONES} from './zones.js';
import {installMobileControls} from './mobile-controls.js';
import {seatForBirthYear} from './seat-plan.js';
import {calculatePersonalSound} from './personal-sound.js';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const canvas=$('#world');let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})}catch(e){$('#load-status').textContent='当前浏览器无法启动 3D。请在 Chrome 或 Safari 打开本页，并启用图形加速。';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const scene=new T.Scene();scene.background=new T.Color('#a5beb0');scene.fog=new T.FogExp2('#a5beb0',.0045);const camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.1,500);
const hemi=new T.HemisphereLight('#dce9d0','#385743',2.2);scene.add(hemi);const sun=new T.DirectionalLight('#ffe3b4',3.2);sun.position.set(-22,37,14);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:120});sun.shadow.bias=-.0007;sun.shadow.normalBias=.04;scene.add(sun);
const world=createWorld(scene);expandRetreat(world);const visuals=installImmersiveWorld(world);buildRitualGrounds(world);const player=avatar('#d6d7bb');scene.add(player);player.position.set(0,0,35);player.rotation.y=Math.PI;const nameLabel=label('你 · 山客',1.5);nameLabel.position.set(0,2.15,0);player.add(nameLabel);
const sound=new Soundscape();const clock=new T.Clock();let elapsed=0,mode='outdoor',target=null,nearest=null,resting=false,bowEnd=0,dialogueTimer,toastTimer,guideActive=false,guideWaypoint=0,insideSmall=null;
let navRoute=[],cameraView='follow',templeCamera=false,retreat;
let yaw=0,pitch=.28,distance=10.5,drag=false,pointer=null,walkCycle=0,moving=false,keys=new Set(),stick={x:0,y:0},lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={ticket:false,registered:false,finished:false,gift:false,wish:'愿心有所安，愿行有所向',name:'山客',birthYear:'',seatPlan:null,speed:1,favorites:new Set()};
let personalChart=null;
const chapters=[{name:'开场 · 磬声引路',len:120,line:'礼毕落座，听磬声把心带入山间。',type:'bell'},{name:'识岁 · 与这一年相遇',len:180,line:'2027 丁未预演 · 缪丙大将军 · 纳音天河水 · 其音为羽',type:'stars'},{name:'听音 · 太岁本命音',len:120,line:'面向太岁光相，聆听这一年的主题音。',type:'statue'},{name:'放下 · 让心事远去',len:180,line:'想一件愿意暂时放下的事，然后让它随水而去。',type:'release'},{name:'祈福 · 为新岁点灯',len:120,line:'留一句祝愿，让星灯替你记得。',type:'wish'},{name:'岁音 · 春夏秋冬',len:720,line:'春生、夏长、秋收、冬藏。让一首岁音，陪你走过一年。',type:'seasons'},{name:'归山 · 岁岁安和',len:120,line:'磬声渐远，山门的暖光重新亮起。',type:'end'}];
let ritual={active:false,paused:false,time:0,index:-1,season:-1,released:false,phase:'bows',bowCount:0,settleTime:0,bowStarted:0,bowInProgress:false,walkTime:0};
const panel=$('#panel');
function esc(x){return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,4200)}
function say(s,timeout=6500){$('#speech').textContent=s;$('#dialogue').hidden=false;$('#interact').hidden=true;clearTimeout(dialogueTimer);dialogueTimer=setTimeout(()=>$('#dialogue').hidden=true,timeout)}
$('#dialogue-close').onclick=()=>$('#dialogue').hidden=true;
function modal(title,eyebrow,html){target=null;moving=false;keys.clear();stick={x:0,y:0};$('#stick').style.transform='';panel.dataset.wishDialog=title==='给新年一句祝愿'?'1':'0';$('#panel-title').textContent=title;$('#panel-eyebrow').textContent=eyebrow;$('#panel-body').innerHTML=html;if(!panel.open)panel.showModal();$('#interact').hidden=true;}
function closeModal(){panel.close();canvas.focus()}
$('#close-panel').onclick=closeModal;panel.addEventListener('close',()=>{if(panel.dataset.wishDialog==='1'){ritual.paused=false;panel.dataset.wishDialog='0'}keys.clear();canvas.focus()});
function quest(){const i=!state.registered?0:!state.finished?1:!state.gift?2:3;$('#quest-title').textContent=['赴一场山间岁音','随灯入帐，安坐听音','到窗前，领一枚祝愿','山间还有许多好时光'][i];$('#quest-text').textContent=['沿灯径走到山门票亭，领取体验票。','沿着灯火向主帐前行。你的座位已经亮起。','演出已结束，领符小筑在主帐右侧。','到市集看看，或选一顶小帐，静坐片刻。'][i];$$('.quest-progress i').forEach((x,j)=>x.classList.toggle('done',j<=i));$('#quest-go').textContent=i===3?'看看山间地图 ↗':'带我过去 ↗';}
$('#quest-go').onclick=()=>{if(state.gift)showMap();else goTo(!state.registered?'gate':!state.finished?'main':'gift')};
function setTarget(x,z){templeCamera=false;navRoute=findRoute(player.position,{x,z},canMove);if(!navRoute.length){toast('这里无法直接到达，请选择帐门前的空地。');return}const next=navRoute.shift();target=new T.Vector3(next.x,0,next.z);world.marker.position.set(x,.05,z);world.marker.visible=true;resting=false;$('#rest-btn').classList.remove('active');}
function goTo(id){retreat?.stopFestival();const p=world.locations.find(p=>p.id===id);if(mode!=='outdoor')leaveInterior(false);if(panel.open)closeModal();setTarget(p.x,p.z);toast(`正前往${p.name} · 也可用方向键自由行走`)}
function showMap(){if(retreat){retreat.showAtlas();return}modal('山间地图','EXPLORE THE VALLEY',`<p class="panel-note">选择一处目的地，沿山径前往。所有地点都可以进入或互动。</p><div class="map-list">${world.locations.map((p,i)=>`<button data-go="${p.id}"><b>${p.name}</b><span>0${i+1} · ${p.action}</span></button>`).join('')}</div><p class="panel-note">单人原型 · 场景中的其他人物为营地角色，并非在线玩家。</p>`);$$('[data-go]').forEach(b=>b.onclick=()=>goTo(b.dataset.go))}
$('#map-btn').onclick=showMap;
function updateSoundUI(){
 $('#sound-btn').setAttribute('aria-pressed',sound.enabled);$('#sound-btn').setAttribute('aria-label',sound.enabled?'关闭音乐与自然声':'开启音乐与自然声');$('#sound-btn span').textContent=sound.enabled?'声音开':'开启声音';
 $('#music-status span').textContent=sound.enabled?`${sound.title} · ${sound.status}`:'♫ 点击开启音乐与自然声';$('#music-status').classList.toggle('is-playing',sound.enabled&&sound.ctx?.state==='running');
 $('#music-status').dataset.scene=sound.scene;$('#music-status').dataset.state=sound.status;$('#music-status').dataset.nature=String(sound.enabled&&sound.natureVolume>0&&sound.ctx?.state==='running');
}
sound.onchange=updateSoundUI;updateSoundUI();setInterval(()=>{$('#sound-meter').value=sound.level},250);
async function startAudio(){try{const ok=await sound.enable();updateSoundUI();if(!ok)toast('自然声已开启；配乐载入失败，可点右上方声音按钮重试。');return ok}catch(e){toast('请再点一次开启声音，允许浏览器播放音频。');return false}}
$('#sound-btn').onclick=async()=>{try{await sound.toggle();updateSoundUI()}catch(e){toast('请再点击开启声音。')}};
$('#sound-start').onclick=()=>{const pending=startAudio();$('#sound-welcome').hidden=true;canvas.focus();pending.then(()=>{if(sound.enabled)toast('音乐与自然声已开启 · 右上方可调整音量')})};
$('#sound-later').onclick=()=>{$('#sound-welcome').hidden=true;canvas.focus()};
$('#music-status').onclick=()=>sound.enabled?(sound.scene==='camp'&&sound.outdoorMusicDone?sound.replayOutdoorMusic():settings()):startAudio();
document.addEventListener('visibilitychange',()=>{keys.clear();ritual.lastTick=performance.now();if(ritual.active&&document.hidden&&ritual.phase==='program')ritual.paused=true;sound.setPaused(ritual.active&&ritual.paused,document.hidden)});
function settings(){modal('让自己舒服一些','SETTINGS',`<div class="setting-row"><label>演出节奏<small>正式流程 26 分钟；快速预演约 2 分 36 秒</small></label><select id="speed"><option value="10">快速预演 · 10 倍速</option><option value="1">完整节奏 · 26 分钟</option></select></div><div class="setting-row"><label>画面质量<small>较低画质可减少设备负担</small></label><select id="quality"><option value="high">标准 · 柔和阴影</option><option value="low">轻量 · 减少阴影</option></select></div><div class="setting-row"><label>镜头与动态<small>轻动效关闭粒子飘动与光呼吸</small></label><select id="motion"><option value="full">柔和动态</option><option value="low">轻动效</option></select></div><div class="setting-row"><label>音乐音量<small>独立器乐配乐，场景间柔和切换</small></label><input id="volume" aria-label="音乐音量" type="range" min="0" max="1" step="0.05" value="${sound.volume}"></div><div class="setting-row"><label>自然声大小<small>持续风声、溪流与轻鸟鸣</small></label><input id="nature-volume" aria-label="自然声大小" type="range" min="0" max="0.3" step="0.01" value="${sound.natureVolume}"></div><div class="setting-row"><label>试听场景配乐<small>切换游戏场景后自动跟随</small></label><select id="music-scene" aria-label="试听场景配乐">${Object.entries(MUSIC).map(([key,m])=>`<option value="${key}">${m.title}</option>`).join('')}</select></div><p class="panel-note">主帐与小帐已接入古音律 Suno 曲库，山门保留本次生成的器乐配乐。小帐按主题选曲，本命曲当前为试听。自然声默认 3%，可单独调节。演出暂停或切到后台时声音也暂停。</p><p class="panel-note">WASD / 方向键移动，拖动镜头，滚轮缩放，E 互动，M 地图。手机使用左侧摇杆，拖动画面转向。出生资料只在页面内存中使用，刷新清除。</p><div class="actions"><button class="primary" id="settings-done">回到山间</button><button class="secondary" id="capture">保存此刻画面</button></div>`);$('#speed').value=String(state.speed);$('#quality').value=renderer.shadowMap.enabled?'high':'low';$('#motion').value=lowMotion?'low':'full';$('#speed').onchange=e=>{state.speed=Number(e.target.value)};$('#quality').onchange=e=>{renderer.shadowMap.enabled=e.target.value==='high';renderer.setPixelRatio(e.target.value==='high'?Math.min(devicePixelRatio,1.7):1);scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})};$('#motion').onchange=e=>lowMotion=e.target.value==='low';$('#volume').oninput=e=>sound.setVolume(Number(e.target.value));$('#nature-volume').oninput=e=>sound.setNatureVolume(Number(e.target.value));$('#music-scene').value=sound.scene;$('#music-scene').onchange=e=>{sound.setScene(e.target.value);if(!sound.enabled)startAudio()};$('#settings-done').onclick=closeModal;$('#capture').onclick=()=>{const a=document.createElement('a');a.href=renderer.domElement.toDataURL('image/png');a.download='古音律-山间一刻.png';a.click();toast('已发起画面下载')}}
$('#settings-btn').onclick=settings;
function showTicket(){modal('山门已开，欢迎入山','A TICKET TO THE MOUNTAINS',`<p style="font:22px/1.9 var(--serif)">「山路不急。<br>这里有一场岁音，等你来听。」</p><div class="ticket-band"><div><b>太岁驾到</b><br><small>2027 丁未预演 · 天河水 · 羽音</small></div><div><b>体验票</b><br><small>原型免费 · 无需支付</small></div></div><p class="panel-note">填写出生年 → 提灯引座 → 向太岁行三拜 → 坐垫静心 30 秒 → 识岁与四季音乐 → 出帐领符。</p><div class="actions"><button class="primary" id="get-ticket">领取体验票</button><button class="secondary" id="just-walk">先逛逛山间</button></div>`);$('#get-ticket').onclick=()=>{state.ticket=true;showBirth()};$('#just-walk').onclick=closeModal}
function showBirth(){
 modal('登记一份入山笺','YOUR PRIVATE INVITATION',`<form id="birth"><div class="form-grid"><label>称呼（可选）<input name="nickname" value="${esc(state.name)}" maxlength="16"></label><label>出生年<input name="year" type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear()}" step="1" required value="${esc(state.birthYear)}" placeholder="例如 1990"></label></div><p class="panel-note">只填写出生年。系统按公历年份估算生肖，并为 2027 丁未主题体验安排礼岁座区；年初出生可能跨农历或节气边界，现场应另行核对。</p><p class="error" id="birth-error" role="alert"></p><div class="actions"><button type="button" class="secondary" id="example">填入示例年份</button><button class="primary" type="submit">查看引座安排 →</button></div></form>`);
 const form=$('#birth');
 $('#example').onclick=()=>{form.elements.year.value='1991';form.elements.nickname.value='山客'};
 form.onsubmit=e=>{e.preventDefault();const plan=seatForBirthYear(form.elements.year.value);if(!plan){$('#birth-error').textContent=`请输入 1900 至 ${new Date().getFullYear()} 之间的出生年。`;return}state.name=form.elements.nickname.value.trim()||'山客';state.birthYear=String(plan.birthYear);state.seatPlan=plan;showConfirm()};
}
function showConfirm(){
 const seat=state.seatPlan;
 modal('你的入山笺与礼岁席','CHECK YOUR INVITATION',`<div class="journal-row"><span>称呼</span><b>${esc(state.name)}</b></div><div class="journal-row"><span>出生年</span><b>${seat.birthYear} · ${seat.animal}</b></div><div class="journal-row"><span>2027 丁未关系</span><b>${seat.relation}</b></div><div class="journal-row"><span>礼法体验</span><b>${seat.practice}</b></div><div class="journal-row"><span>主帐坐垫</span><b>${seat.zone}</b></div><p class="panel-note">${seat.boundaryNote}座区方位用于本次道场导览，不代表命理吉凶或个人化解结论。</p><div class="actions"><button class="primary" id="confirm-seat">确认，跟随提灯人</button><button class="secondary" id="edit-birth">返回修改</button><button class="secondary" id="direct-seat">直接入帐</button></div>`);
 $('#edit-birth').onclick=showBirth;
 const confirm=()=>{state.registered=true;nameLabel.visible=false;quest();closeModal()};
 $('#confirm-seat').onclick=()=>{confirm();startGuide()};$('#direct-seat').onclick=()=>{confirm();enterMain()};
}
function startGuide(){guideActive=true;guideWaypoint=0;world.guide.position.set(-.7,0,22);target=null;say(`请随我来。你的坐垫在${state.seatPlan.zone}，先向太岁行礼，再落座听音。`);toast('提灯人正在引路 · 你会自动跟随，按方向键可自由行动')}
const guidePath=[new T.Vector3(0,0,20),new T.Vector3(1,0,12),new T.Vector3(1,0,5),new T.Vector3(0,0,-4.8)];
function showJournal(){modal('我的入山笺','MY JOURNEY',`<div class="journal-row"><span>体验票</span><b>${state.ticket?'已领取':'尚未领取'}</b></div><div class="journal-row"><span>入山登记</span><b>${state.registered?esc(state.name):'尚未登记'}</b></div><div class="journal-row"><span>出生年</span><b>${state.registered?state.birthYear:'待填写'}</b></div><div class="journal-row"><span>坐垫</span><b>${state.registered?state.seatPlan.zone:'待引座'}</b></div><div class="journal-row"><span>岁音仪式</span><b>${state.finished?'已完成':ritual.active?'进行中':'尚未开始'}</b></div><div class="journal-row"><span>四柱听音</span><b>${personalChart?'已开启':state.finished?'待填写出生资料':'主帐后开启'}</b></div><div class="journal-row"><span>年度符贴</span><b>${state.gift?'已领取':'尚未领取'}</b></div><p class="panel-note">祝愿：${esc(state.wish)}</p><p class="panel-note">出生资料仅在当前页面用于体验，刷新后清除。主题配乐是现有作品试听。</p><div class="actions"><button class="primary" id="journal-next">${!state.registered?'去山门登记':!state.finished?'前往主帐':!state.gift?'前往领符':'再逛逛山间'}</button><button class="secondary" id="journal-personal">四柱纳音听音</button></div>`);$('#journal-next').onclick=()=>goTo(!state.registered?'gate':!state.finished?'main':!state.gift?'gift':'market');$('#journal-personal').onclick=showPersonalSound}
$('#journal-btn').onclick=showJournal;
$('#personal-btn').onclick=showPersonalSound;
const cushionBase=world.cushions[0].material;
const selectedCushionMaterial=cushionBase.clone();
selectedCushionMaterial.color.set('#ceb47c');
selectedCushionMaterial.emissive=new T.Color('#8d703f');
selectedCushionMaterial.emissiveIntensity=.45;
function enterMain(){
 if(!state.registered){toast('请先到山门领取体验票，填写出生年。');goTo('gate');return}
 guideActive=false;target=null;world.marker.visible=false;sound.setEnvironment('indoor');world.outdoor.visible=false;world.indoor.visible=true;
 if(!sound.enabled)startAudio();
 scene.background.set('#10232f');scene.fog=new T.FogExp2('#10232f',.024);hemi.intensity=.65;sun.intensity=.25;mode='ritual';
 $('#small-ritual').hidden=true;world.cushions.forEach(c=>{c.visible=true;c.material=cushionBase});
 const seat=state.seatPlan;
 visuals.enterMain();visuals.selectSeat(seat);
 world.seatHalo.visible=false;
 insideSmall=null;player.visible=true;player.position.set(0,0,3.8);player.rotation.set(0,Math.PI,0);
 nameLabel.visible=false;$('#quest-go').disabled=true;$('.quest').hidden=true;
 $('#interact').hidden=true;$('#dialogue').hidden=true;$('#walk-hint').hidden=true;$('#bottom-tools').hidden=true;
 $('#ritual-hud').hidden=false;document.body.classList.add('playing');$('#location-name').textContent=`太岁主帐 · ${seat.zone}`;
 ritual.active=true;ritual.paused=false;ritual.phase='bows';ritual.bowCount=0;ritual.bowInProgress=false;ritual.settleTime=0;ritual.lastTick=performance.now();
 if(state.finished||ritual.time>=1560){ritual.time=0;ritual.index=-1;ritual.season=-1}
 showPrelude();camera.position.set(3.5,3.1,8.3);camera.lookAt(0,2,-3.7);
 $('#toast').hidden=true;
}
function showPrelude(){
 world.bell.visible=false;world.statue.visible=true;world.seasonWorld.visible=false;world.halo.visible=true;
 world.spirit.color.set('#d6b77f');world.spirit.intensity=25;
 $('#ritual-next').hidden=true;$('#ritual-pause').hidden=true;$('#ritual-bar').style.width='0%';
 $('#ritual-year').textContent=`2027 丁未 · ${state.seatPlan.relation} · ${state.seatPlan.zone}`;
 $('#ritual-title').textContent='礼岁 · 向太岁行三拜';
 $('#ritual-line').textContent=`面向丁未值年太岁，完成三次礼敬。随后到${state.seatPlan.zone}静心。`;
 $('#ritual-clock').textContent=`行礼 ${ritual.bowCount} / 3`;
 $('#ritual-mode').textContent='道场入场礼 · 三拜后落座 · 音量可在右上角调整';
 $('#ritual-special').innerHTML=`<div class="ceremony-progress" aria-label="三拜进度">${[0,1,2].map(i=>`<span class="${i<ritual.bowCount?'done':''}">第${['一','二','三'][i]}拜</span>`).join('')}</div><button id="ritual-bow" type="button">${ritual.bowCount===0?'向太岁行第一拜':`继续第${['','二','三'][ritual.bowCount]}拜`}</button>`;
 $('#ritual-bow').onclick=()=>{
   if(ritual.phase!=='bows'||ritual.bowInProgress)return;
   ritual.bowInProgress=true;ritual.bowStarted=performance.now();
   $('#ritual-bow').disabled=true;$('#ritual-bow').textContent='行礼中…';
   sound.chime(392+(ritual.bowCount+1)*44);
 };
 sound.setScene('meditation');
}
function startSettling(){
 if(ritual.phase!=='seat')return;
 ritual.phase='walk-seat';ritual.walkTime=0;ritual.settleTime=0;ritual.lastTick=performance.now();
 $('#ritual-title').textContent='沿礼道 · 前往你的坐垫';
 $('#ritual-line').textContent='你的坐垫已经亮起，走到席位后静心三十秒。';
 $('#ritual-special').innerHTML='<p>让肩膀慢慢放松，听见帐中的风与音。</p>';
 $('#ritual-mode').textContent='沿礼道落座 · 随后真实计时 30 秒';
 sound.setScene('meditation');sound.chime(220);
}
function beginProgram(){
 ritual.phase='program';ritual.lastAudioTime=sound.ctx?.currentTime;
 $('#ritual-next').hidden=state.speed!==10;$('#ritual-pause').hidden=false;
 player.visible=false;
 $('#ritual-year').textContent='2027 丁未 · 天河水 · 羽音';
 setChapter(Math.max(0,ritual.index));
 toast(state.speed===10?'入静完成 · 进入约 2 分 36 秒音乐预演':'入静完成 · 进入 26 分钟完整音乐流程');
}
function leaveInterior(finish=false){mode='outdoor';$('#small-ritual').hidden=true;sound.setPaused(false,document.hidden);sound.setEnvironment('outdoor');sound.setScene('camp');ritual.active=false;ritual.paused=false;world.outdoor.visible=true;world.indoor.visible=false;scene.background.set('#a5beb0');scene.fog=new T.FogExp2('#a5beb0',.0045);hemi.intensity=2.2;sun.intensity=3.2;player.visible=true;player.rotation.x=0;player.position.set(insideSmall?.x||0,0,insideSmall?.z||-4);player.rotation.y=0;resting=false;$('#rest-btn').classList.remove('active');$('#bottom-tools').hidden=false;$('#walk-hint').hidden=false;$('.quest').hidden=false;$('#quest-go').disabled=false;$('#ritual-hud').hidden=true;document.body.classList.remove('playing');$('#location-name').textContent='山间碎音';insideSmall=null;yaw=0;pitch=.28;distance=10.5;if(finish){state.finished=true;quest();say('岁音已圆满。你可以领取岁音笺；想听个人主题时，再打开右上角本命音。',8000);setTarget(10,-3.8)}else toast('已经回到山间 · 可再次入帐继续')}
function showPersonalSound(){
 if(!state.finished){modal('本命声音 · 主帐后开启','AFTER THE YEAR RITUAL',`<p class="panel-note">请先完成主帐的年度听音流程，再填写完整出生资料，开启四柱纳音主题。</p><div class="actions"><button class="primary" id="personal-main">前往主帐</button></div>`);$('#personal-main').onclick=()=>{closeModal();goTo('main')};return}
 if(personalChart){showPersonalChart();return}
 modal('开启你的本命声音','FOUR PILLARS · FOUR LISTENING THEMES',`<p class="panel-note">年度主帐已完成。现在可填写公历出生日期和出生地当地时间，查看四柱、纳音与对应听音主题。</p><form id="personal-form"><div class="form-grid"><label>公历出生日期<input name="date" type="date" min="1900-01-01" max="${new Date().toISOString().slice(0,10)}" required></label><label>当地出生时间<input name="time" type="time" required></label></div><p class="panel-note">日期与时间只在本页内存中计算，刷新即清除；未按出生地真太阳时校正。节气交界、子时及时间不明时，应由专业人员复核。</p><p id="personal-error" class="error" role="alert"></p><div class="actions"><button class="primary" type="submit">展开纳音命盘</button><button class="secondary" type="button" id="personal-later">稍后再看</button></div></form>`);
 $('#personal-later').onclick=closeModal;
 $('#personal-form').onsubmit=e=>{e.preventDefault();try{personalChart=calculatePersonalSound(window.Solar,e.target.elements.date.value,e.target.elements.time.value);showPersonalChart()}catch(error){$('#personal-error').textContent=error.message}};
}
function showPersonalChart(){
 modal('四柱纳音 · 你的听音地图','THE SOUND OF FOUR PILLARS',`<div class="personal-intro">四柱各有一段声音方向。<small>取音不取命 · 此处是传统纳音的文化听音解读，不是旺衰、喜忌或吉凶诊断。</small></div><div class="personal-grid">${personalChart.map((p,i)=>`<article><span>0${i+1} / ${p.pillar} · ${p.theme}</span><b>${p.ganzhi}</b><strong>${p.nayin}</strong><p>纳音属${p.element} · ${p.tone}音<br>${p.reading}</p><button data-personal="${i}">进入听音帐 · ${p.theme}</button></article>`).join('')}</div><p class="panel-note">目前播放的是古音律现有曲库的主题试听。日柱对应“本命”主题入口，个人专属录音尚未制作。</p><div class="actions"><button class="secondary" id="personal-clear">清除出生资料</button><button class="secondary" id="personal-close">回到山间</button></div>`);
 $$('[data-personal]').forEach(button=>button.onclick=()=>enterPersonalListening(personalChart[Number(button.dataset.personal)]));
 $('#personal-clear').onclick=()=>{personalChart=null;showPersonalSound()};$('#personal-close').onclick=closeModal;
}
function enterPersonalListening(p){
 if(mode!=='outdoor')leaveInterior(false);
 const self=world.locations.find(l=>l.id==='self');
 player.position.set(self.x,0,self.z);
 smallTent('self');$('#small-enter').click();
 sound.setScene(p.scene);if(!sound.enabled)startAudio();
 $('#small-title').textContent=`${p.pillar} · ${p.theme}`;
 $('#small-note').textContent=`${p.ganzhi} · ${p.nayin} · ${p.tone}音。${p.meaning}。当前为主题试听。`;
 $('#small-action').textContent='切换四柱听音主题';$('#small-action').onclick=showPersonalChart;
}
function startTime(i){return chapters.slice(0,i).reduce((s,c)=>s+c.len,0)}
function setChapter(i){ritual.index=i;ritual.season=-1;const c=chapters[i];sound.setScene(['meditation','ritual','ritual','meditation','wish','spring','camp'][i]);$('#ritual-title').textContent=c.name;$('#ritual-line').textContent=c.line;$('#ritual-special').innerHTML='';world.bell.visible=i===0;world.statue.visible=i===2||i===4||i===6;world.statue.scale.setScalar(i===6?.7:1);world.seasonWorld.visible=i===5;world.halo.visible=true;world.spirit.color.set(i===3?'#a3d1c7':'#a6e0ef');world.spirit.intensity=i===3?15:40;world.particles.material.color.set(i===4?'#e7d29a':'#cddfda');if(i===2){$('#ritual-special').innerHTML=`<p>${state.seatPlan.relation} · ${state.seatPlan.practice}体验席。三拜已在入帐时完成，此刻聆听年度本命音。</p>`}if(i===3){$('#ritual-special').innerHTML='<button id="release-worry">把一件心事，暂时放下</button>';$('#release-worry').onclick=()=>{ritual.released=true;$('#ritual-special').innerHTML='<p>让它随水远去。接下来，不必做什么。</p>';sound.chime(220)}}if(i===4){$('#ritual-special').innerHTML='<button id="make-wish">留下一句新年祝愿</button>';$('#make-wish').onclick=()=>{ritual.paused=true;modal('给新年一句祝愿','A WISH FOR THE COMING YEAR',`<label style="font-size:12px">你的祝愿<input id="wish-text" maxlength="28" value="${esc(state.wish)}"></label><p class="panel-note">只写你愿意留下的文字。它将出现在电子符贴上，不包含出生资料。</p><div class="actions"><button class="primary" id="save-wish">点亮星灯</button></div>`);$('#save-wish').onclick=()=>{state.wish=$('#wish-text').value.trim()||'愿心有所安，愿行有所向';closeModal();ritual.paused=false;$('#ritual-special').innerHTML='<p>星灯已亮，祝愿会在符贴上等你。</p>';sound.chime(392)}}}if(i===6){$('#ritual-special').innerHTML='<button id="finish-early">走出帐篷，领取电子符贴</button>';$('#finish-early').onclick=()=>{ritual.time=1560;leaveInterior(true)}}sound.chime(i===5?293.66:220)}
function setSeason(s){ritual.season=s;const titles=['春生 · 冰解，万物向光','夏长 · 草木深，心意渐丰','秋收 · 收下这一年的耕耘','冬藏 · 雪落无声，静候新岁'];const lines=['山泉初醒，主题慢慢出现。','流水穿过林荫，声音向远处舒展。','山河染金。谢谢这一年的自己。','山川留白，灯火仍暖。'];$('#ritual-title').textContent=titles[s];$('#ritual-line').textContent=lines[s];const colors=['#789d77','#447b65','#bc9057','#b9cbd0'];world.seasonMaterials.forEach((m,i)=>m.color.set(colors[s]).multiplyScalar(.75+i*.045));world.particles.material.color.set(['#dfcaaf','#e1dfaf','#e8b86a','#e5f4f3'][s]);world.particles.material.size=s===3?.085:.065;world.spirit.color.set(['#b9e4c3','#89d5c6','#edcc87','#abcde7'][s]);world.spirit.intensity=55;world.seasonWorld.visible=true;sound.setSeason(s)}
$('#ritual-pause').onclick=()=>{if(ritual.phase!=='program')return;ritual.paused=!ritual.paused;$('#ritual-pause').textContent=ritual.paused?'继续':'暂停'};$('#ritual-next').onclick=()=>{if(ritual.phase!=='program')return;if(ritual.index===6){ritual.time=1560;leaveInterior(true)}else{ritual.time=startTime(ritual.index+1);setChapter(ritual.index+1)}};$('#ritual-exit').onclick=()=>leaveInterior(false);
function showGift(){if(!state.finished){modal('领符小筑','AFTER THE MUSIC',`<p style="font:22px var(--serif)">先听完岁音，祝愿会在这里等你。</p><p class="panel-note">年度电子符贴包含在体验票内。主帐的最后一章完成后，即可领取。</p><div class="actions"><button class="primary" id="gift-main">前往主帐</button></div>`);$('#gift-main').onclick=()=>goTo('main');return}state.gift=true;quest();modal('岁岁安和 · 你的年度符贴','A KEEPSAKE FROM THE MOUNTAINS',`<div class="talisman-layout"><img class="talisman-preview" id="card" alt="年度电子符贴：丁未天河水与私人祝愿"><div><h3>把祝愿带回日常。</h3><p class="panel-note">${esc(state.wish)}</p><p class="panel-note">民俗祝愿纪念图，不包含出生资料。</p><div class="actions"><a class="primary" id="card-download" download="古音律-岁岁安和.png">保存符贴 PNG ↓</a><button class="secondary" id="gift-return">回山间逛逛</button></div><p class="saved-status">也可以右键或长按符贴图片保存。</p></div></div>`);const card=drawCard();$('#card').src=card;$('#card-download').href=card;$('#gift-return').onclick=closeModal}
function drawCard(){const c=document.createElement('canvas');c.width=720;c.height=1080;const g=c.getContext('2d');g.fillStyle='#142d38';g.fillRect(0,0,720,1080);g.strokeStyle='#c0ad7f';g.strokeRect(28,28,664,1024);g.strokeStyle='#718882';g.strokeRect(40,40,640,1000);g.textAlign='center';g.fillStyle='#d5c294';g.font='20px "Songti SC",serif';g.fillText('古 音 律 · 山 间 岁 境',360,105);for(let i=0;i<38;i++){g.fillStyle='#a1bcb055';g.beginPath();g.arc(70+(i*127)%580,150+(i*71)%580,i%2+1,0,7);g.fill()}g.strokeStyle='#a8a379';for(let r of [0,.7,-.7]){g.beginPath();g.ellipse(360,300,130,r===0?130:50,r,0,7);g.stroke()}g.fillStyle='#e3d5b0';g.font='90px "Songti SC",serif';g.fillText('羽',360,335);g.font='60px "Songti SC",serif';g.fillText('岁岁安和',360,550);g.font='23px "Songti SC",serif';g.fillText('丁未 · 天河水',360,610);g.font='27px "Songti SC",serif';const chars=Array.from(state.wish);for(let i=0;i<Math.ceil(chars.length/14);i++)g.fillText(chars.slice(i*14,i*14+14).join(''),360,740+i*45);g.fillStyle='#9ab2b0';g.font='16px sans-serif';g.fillText('太岁驾到 · 年度电子符贴',360,940);g.font='13px sans-serif';g.fillText('2027 丁未预演 · 民俗祝愿纪念',360,978);return c.toDataURL('image/png')}
function showMarket(){if(retreat){retreat.showMarket();return}modal('山间市集','LITTLE THINGS TO TAKE HOME',`<p class="panel-note">先逛逛，喜欢的物件可以收藏。当前为商品概念展示，没有付款或订单。</p><div class="product-list">${[['card','音','甲子音卡','原创音乐的实体入口'],['book','岁','岁时手账','记下一年的心意'],['tea','茶','山间茶礼','把山间的余韵带回家']].map(([id,icon,title,sub])=>`<article class="product"><div class="product-icon">${icon}</div><h3>${title}</h3><p>${sub}</p><button data-fav="${id}">${state.favorites.has(id)?'已收藏':'收藏'}</button></article>`).join('')}</div><div class="actions"><button class="secondary" id="market-leave">继续散步</button></div>`);$$('[data-fav]').forEach(b=>b.onclick=()=>{const id=b.dataset.fav;if(state.favorites.has(id)){state.favorites.delete(id);b.textContent='收藏'}else{state.favorites.add(id);b.textContent='已收藏'}});$('#market-leave').onclick=closeModal}
const SMALL_TENTS={
 wealth:{title:'丰愿 · 求财小帐',line:'愿耕耘有所获，愿日子有余裕。',note:'为事业、收入与踏实的生活，留下一份心愿。',action:'写下求财心愿',prompt:'你希望努力带来什么？',hint:'例如：愿用心经营有所回报',color:'#c9ae72',result:'愿脚下有路，耕耘有收。'},
 blessing:{title:'明愿 · 祈福帐',line:'为自己，也为牵挂的人，点一盏灯。',note:'写下一句祝愿，让灯火陪你静坐。',action:'点亮祈福灯',prompt:'你想把祝愿送给谁？',hint:'例如：愿家人平安，日子从容',color:'#c0abd8',result:'愿此灯长明，照见心中所愿。'},
 release:{title:'静水 · 解忧帐',line:'这一刻，不必把所有事都解决。',note:'写下一件困扰，把它交给水声，给自己片刻喘息。',action:'放下一件烦恼',prompt:'此刻想暂时放下的是什么？',hint:'只写你愿意写下的内容，也可以留空',color:'#91c7bf',result:'心事已随水远去。慢慢呼吸，先照顾好此刻的自己。'},
 love:{title:'同心 · 姻缘小帐',line:'愿所遇皆温柔，愿彼此被看见。',note:'可供一至两人安坐的主题空间；当前为单人体验。',action:'留一句相遇的祝愿',prompt:'关于相遇，你有什么心愿？',hint:'例如：愿彼此真诚，温柔相待',color:'#d9baa0',result:'愿相遇有光，同行有温度。'},
 self:{title:'归音 · 本命小帐',line:'愿心有所归，愿岁岁常安。',note:'试听《六十星图》，静听一段自己的时光。当前不根据八字自动匹配。',action:'给自己一句鼓励',prompt:'此刻想对自己说什么？',hint:'例如：慢一点也没关系',color:'#9cbfdb',result:'愿你听见自己，也好好爱护自己。'}
};
const smallMemories={};
function smallPractice(id){
 const t=SMALL_TENTS[id],isRelease=id==='release';
 modal(t.title,isRelease?'LET IT FLOW':'LIGHT A WISH',`<p class="panel-note">${t.note}</p><label for="small-intention">${t.prompt}</label><textarea class="intention-input" id="small-intention" maxlength="80" placeholder="${t.hint}">${esc(isRelease?'':smallMemories[id]||'')}</textarea><p class="panel-note">${isRelease?'文字不上传、不留存，仪式后清空。':'文字只在当前页面保留，刷新后清除。'}</p><div class="actions"><button class="primary" id="small-submit">${isRelease?'让它随水远去':'点亮这份心愿'}</button><button class="secondary" id="small-back">继续静坐</button></div>`);
 $('#small-back').onclick=closeModal;
 $('#small-submit').onclick=()=>{
  const message=$('#small-intention').value.trim();if(!isRelease)smallMemories[id]=message||t.line;
  $('#small-intention').value='';sound.chime(isRelease?220:392);world.spirit.intensity=isRelease?20:55;world.particles.material.color.set(t.color);
  modal(isRelease?'水声在这里，慢慢来':'一盏心灯，已经亮起',isRelease?'BREATHE, AND LET GO':'YOUR WISH IS LIT',`<div class="wish-orbit">${isRelease?'水':'愿'}</div><p class="wish-result">${isRelease?t.result:esc(smallMemories[id])}</p><p class="panel-note">${isRelease?'把注意力放回呼吸和水声。准备好了，再去做一件力所能及的小事。':t.result}</p><div class="actions"><button class="primary" id="small-done">留在帐里，听一会儿</button><button class="secondary" id="small-leave">回到山间</button></div>`);
  $('#small-note').textContent=isRelease?'这一刻，先让自己轻一点。':t.result;
  $('#small-done').onclick=closeModal;$('#small-leave').onclick=()=>{closeModal();leaveInterior()};
 };
}
function smallTent(id){
 const t=SMALL_TENTS[id];
 modal(t.title,'A SMALL TENT FOR YOURSELF',`<p style="font:22px/1.9 var(--serif)">${t.line}</p><p class="panel-note">${t.note} 入帐后山外自然声会停止，只听这顶帐的主题音乐。</p><div class="actions"><button class="primary" id="small-enter">入帐静坐</button><button class="secondary" id="small-cancel">继续散步</button></div>`);
 $('#small-enter').onclick=()=>{
  closeModal();insideSmall=world.locations.find(l=>l.id===id);mode='small';sound.setEnvironment('indoor');sound.setScene(id);
  world.cushions.forEach((c,i)=>c.visible=i===8||(id==='love'&&i===9));world.seatHalo.visible=false;world.outdoor.visible=false;world.indoor.visible=true;
  scene.background.set('#16343b');scene.fog=new T.FogExp2('#16343b',.03);hemi.intensity=.7;sun.intensity=.3;
  world.statue.visible=false;world.bell.visible=false;world.seasonWorld.visible=true;world.spirit.intensity=35;world.spirit.color.set(t.color);
  world.particles.material.color.set(t.color);world.seasonMaterials.forEach(m=>m.color.set(t.color).multiplyScalar(.65));
  player.position.set(-.85,0,3.8);player.rotation.y=Math.PI;resting=true;$('#rest-btn').classList.add('active');$('.quest').hidden=true;$('#walk-hint').hidden=true;$('#location-name').textContent=t.title;
  $('#small-ritual').hidden=false;$('#small-title').textContent=t.title;$('#small-note').textContent=t.note;$('#small-action').textContent=t.action;$('#small-action').onclick=()=>smallPractice(id);
  target=null;world.marker.visible=false;say(t.line,5000);toast('已入帐 · 可进行小仪式，也可静坐听音');
 };
 $('#small-cancel').onclick=closeModal;
}
function interact(){if(panel.open)return;if(mode==='small'){leaveInterior();return}if(mode==='ritual')return;if(!nearest){toast('再靠近一点，或用地图选择目的地。');return}const id=nearest.id;if(nearest.jiazi||['festival','wardrobe','services','tea','rest','temple','market'].includes(id)){retreat.openLocation(id);return}if(id==='gate'){if(state.registered)showJournal();else showTicket()}if(id==='main')enterMain();if(id==='gift')showGift();if(SMALL_TENTS[id])smallTent(id)}
$('#interact-btn').onclick=interact;
$('#bow-btn').onclick=()=>{if(mode==='ritual')return;bowEnd=elapsed+2;toast('礼敬 · 愿心有所安');sound.chime(440)};
$('#rest-btn').onclick=()=>{resting=!resting;target=null;world.marker.visible=false;$('#rest-btn').classList.toggle('active',resting);toast(resting?'在这里坐一会儿。再次点击静坐或移动即可起身。':'慢慢起身，继续散步。')};$('#camera-btn').onclick=()=>{cameraView=cameraView==='follow'?'overview':'follow';yaw=0;pitch=.28;distance=10.5;toast(cameraView==='overview'?'营地俯瞰 · 再点一次回到角色视角':'回到角色视角')};
window.addEventListener('keydown',e=>{if(!$('#sound-welcome').hidden||panel.open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='e')interact();if(k==='m')showMap();if(k===' '&&mode==='outdoor')$('#rest-btn').click()});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();stick={x:0,y:0}});
const ray=new T.Raycaster();canvas.addEventListener('pointerdown',e=>{if(panel.open||mode==='ritual')return;canvas.focus();pointer={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,id:e.pointerId};drag=false;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5)drag=true;if(drag){templeCamera=false;yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch+dy*.004,.15,1.05)}pointer.lastX=e.clientX;pointer.lastY=e.clientY});canvas.addEventListener('pointerup',e=>{if(!pointer)return;if(!drag&&mode==='outdoor'){const r=canvas.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v,camera);const hits=ray.intersectObject(world.ground);if(hits.length){const p=hits[0].point;if(p.x> -93&&p.x<86&&p.z> -91&&p.z<65)setTarget(p.x,p.z);else toast('那边是山林边界，沿灯径慢慢探索吧。')}}pointer=null;drag=false});canvas.addEventListener('pointercancel',()=>{pointer=null;drag=false});canvas.addEventListener('wheel',e=>{e.preventDefault();templeCamera=false;distance=T.MathUtils.clamp(distance+e.deltaY*.009,4.5,16)},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
const joy=$('#joystick');
const mobileControls=installMobileControls({
 onMove(x,y){stick={x,y};if(x||y){templeCamera=false;target=null;guideActive=false;world.marker.visible=false}},
 onAction:interact
});
function canMove(x,z){if(x< -93||x>86||z< -91||z>65)return false;return !world.collisions.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.25)}
function movePlayer(dir,dt,speed=3){if(dir.lengthSq()<.001)return false;dir.normalize();const nx=player.position.x+dir.x*dt*speed,nz=player.position.z+dir.z*dt*speed;let moved=false;if(canMove(nx,player.position.z)){player.position.x=nx;moved=true}if(canMove(player.position.x,nz)){player.position.z=nz;moved=true}if(moved){const angle=Math.atan2(dir.x,dir.z);player.rotation.y+=Math.atan2(Math.sin(angle-player.rotation.y),Math.cos(angle-player.rotation.y))*Math.min(1,dt*10)}return moved}
function updatePlayer(dt){moving=false;if(mode!=='outdoor'||panel.open||!$('#sound-welcome').hidden||retreat?.festival)return;let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x,z=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+stick.y;
 if(Math.abs(x)+Math.abs(z)>.1){templeCamera=false;target=null;world.marker.visible=false;guideActive=false;resting=false;$('#rest-btn').classList.remove('active');const dir=new T.Vector3(x*Math.cos(yaw)+z*Math.sin(yaw),0,-x*Math.sin(yaw)+z*Math.cos(yaw));moving=movePlayer(dir,dt)}else if(guideActive){const gap=world.guide.position.distanceTo(player.position);const wp=guidePath[guideWaypoint],v=wp.clone().sub(world.guide.position);if(v.length()<.3){guideWaypoint++;if(guideWaypoint>=guidePath.length){guideActive=false;world.guide.position.set(-1.8,0,-5);setTarget(0,-5.5);say('你的席位已亮起。走近帐门，便可入座。',7000);return}}else{v.normalize();world.guide.position.addScaledVector(v,gap>4?0:dt*2.3);world.guide.rotation.y=Math.atan2(v.x,v.z)}const follow=world.guide.position.clone().sub(player.position);if(follow.length()>1.7)moving=movePlayer(follow,dt,2.8);}
 else if(target){const v=target.clone().sub(player.position);v.y=0;if(v.length()<.25){if(navRoute.length){const next=navRoute.shift();target.set(next.x,0,next.z)}else{target=null;world.marker.visible=false}}else{const before=player.position.clone();moving=movePlayer(v,dt);if(before.distanceTo(player.position)<.001){target=null;world.marker.visible=false;toast('前方是帐篷或摊位，请绕行到入口。')}}}
 if(moving)walkCycle+=dt;animateAvatar(player,elapsed,moving,Math.max(0,Math.sin((2-(bowEnd-elapsed))/2*Math.PI))*(elapsed<bowEnd?1:0),resting);}
function updateNearby(){joy.hidden=mode!=='outdoor'||panel.open||retreat?.festival;if(panel.open||mode==='ritual'||retreat?.festival){$('#interact').hidden=true;mobileControls.hideAction();return}if(mode==='small'){$('#interact-label').textContent='静坐片刻，或继续山间漫游';$('#interact-action').textContent='走出小帐';$('#interact').hidden=!$('#dialogue').hidden;mobileControls.showAction('走出小帐');return}nearest=null;let best=100;for(const l of world.locations){const d=Math.hypot(player.position.x-l.x,player.position.z-l.z);if(d<l.radius&&d<best){nearest=l;best=d}}if(nearest){$('#interact-label').textContent=nearest.name;$('#interact-action').textContent=nearest.id==='gate'&&state.registered?'查看入山笺':nearest.action;$('#interact').hidden=!$('#dialogue').hidden;mobileControls.showAction($('#interact-action').textContent);$('#location-name').textContent=nearest.name}else{$('#interact').hidden=true;mobileControls.hideAction();$('#location-name').textContent=player.position.z>27?'山门 · 初入山境':'山间 · 沿灯径慢行'}}
function updateRitual(dt){
 if(!ritual.active)return;
 const now=performance.now(),realDelta=Math.max(0,(now-(ritual.lastTick??now))/1000);ritual.lastTick=now;
 if(ritual.phase==='bows'){
  if(!ritual.bowInProgress)return;
  if(!panel.open&&!document.hidden)ritual.bowElapsed=(ritual.bowElapsed||0)+realDelta;
  const progress=Math.min(1,ritual.bowElapsed/1.8);
  const lean=Math.sin(progress*Math.PI);
  animateAvatar(player,elapsed,false,lean*1.9,false);
  player.rotation.x=-lean*.18;
  if(progress>=1){
   player.rotation.x=0;ritual.bowElapsed=0;ritual.bowInProgress=false;ritual.bowCount++;
   if(ritual.bowCount===3){
    ritual.phase='seat';$('#ritual-title').textContent='礼毕 · 请到坐垫落座';
    $('#ritual-line').textContent=`已为你点亮${state.seatPlan.zone}的坐垫。`;
    $('#ritual-clock').textContent='三拜已完成';
    $('#ritual-special').innerHTML='<button id="ritual-sit" type="button">走到坐垫，静心 30 秒</button>';
    $('#ritual-sit').onclick=startSettling;
   }else showPrelude();
  }
  return;
 }
 if(ritual.phase==='seat')return;
 if(ritual.phase==='walk-seat'){
  if(panel.open||document.hidden)return;
  ritual.walkTime=Math.min(1,ritual.walkTime+realDelta/2.4);
  const t=ritual.walkTime;
  player.position.z=3.8+(state.seatPlan.z-3.8)*Math.min(1,t*2);
  player.position.x=state.seatPlan.x*Math.max(0,t*2-1);
  player.rotation.y=t<.5?0:Math.PI;
  animateAvatar(player,elapsed,true,0,false);
  if(t>=1){
   ritual.phase='settle';ritual.settleTime=0;player.position.set(state.seatPlan.x,0,state.seatPlan.z);
   player.rotation.y=Math.PI;animateAvatar(player,elapsed,false,0,true);
   $('#ritual-title').textContent='落座 · 静心三十秒';
   $('#ritual-line').textContent='听一段安静的声音，呼吸不必刻意。';
   $('#ritual-mode').textContent='真实计时 30 秒 · 切到后台会暂停';
  }
  return;
 }
 if(ritual.phase==='settle'){
  if(!panel.open&&!document.hidden)ritual.settleTime=Math.min(30,ritual.settleTime+realDelta);
  const remaining=Math.max(0,Math.ceil(30-ritual.settleTime));
  $('#ritual-clock').textContent=`静心 ${String(remaining).padStart(2,'0')} 秒`;
  $('#ritual-bar').style.width=`${ritual.settleTime/30*100}%`;
  if(ritual.settleTime>=30)beginProgram();
  return;
 }
 const audioTime=sound.ctx?.currentTime;
 const ready=sound.enabled&&sound.current?.file===MUSIC[sound.scene]?.file&&!sound.loading&&sound.ctx?.state==='running';
 if(state.speed===10){if(!ritual.paused&&!panel.open&&!document.hidden)ritual.time+=realDelta*10}
 else if(ready&&!ritual.paused&&!panel.open&&!document.hidden&&Number.isFinite(ritual.lastAudioTime))ritual.time+=Math.max(0,audioTime-ritual.lastAudioTime);
 ritual.lastAudioTime=audioTime;
 if(ritual.time>=1560){leaveInterior(true);return}
 let total=0,i=0;for(;i<chapters.length;i++){total+=chapters[i].len;if(ritual.time<total)break}
 if(i!==ritual.index)setChapter(i);
 if(i===6&&sound.scene==='camp')sound.setScene('meditation');
 if(i===5){const s=Math.min(3,Math.floor((ritual.time-startTime(5))/180));if(s!==ritual.season)setSeason(s)}
 const m=Math.floor(ritual.time/60),s=Math.floor(ritual.time%60);
 $('#ritual-clock').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} / 26:00`;
 $('#ritual-bar').style.width=`${ritual.time/1560*100}%`;
 $('#ritual-mode').textContent=state.speed===10?'快速预演 · 10 倍速':ready?'完整节奏 · 以实际播放时间为准':'等待帐内音乐 · 请在右上角开启声音';
 $('#ritual-next').hidden=state.speed!==10;
 $('#ritual-pause').textContent=ritual.paused?'继续':'暂停';
}
let overviewScale=1;
const camTarget=new T.Vector3(),camPos=new T.Vector3();
function updateCamera(dt){
 if(mode!=='outdoor'&&cameraView==='overview')resetOverview();
 const mobile=camera.aspect<.8;
 const mobileMap=mode==='outdoor'&&cameraView==='overview'&&mobile;
 const mobileFestival=!!retreat?.festival&&mobile;
 const templeView=mode==='outdoor'&&cameraView==='follow'&&Math.hypot(player.position.x,player.position.z+28.7)<4.5;
 const fov=mobileMap||templeView&&mobile?78:mobileFestival?70:mode==='ritual'&&mobile?67:49;
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 if(templeCamera&&mode==='outdoor'&&cameraView==='follow'){
  camPos.set(mobile?17:15, mobile?10:8, mobile?-13:-16);
  camTarget.set(0,2.6,-37);
 }else if(retreat?.festival){
  if(mobileFestival)camPos.set(-66,37,134);else camPos.set(-66,17,84);
  camTarget.set(-66,3,43);
 }else if(mode==='outdoor'&&cameraView==='overview'){
  if(mobileMap)camPos.set(-4,240*overviewScale,15*overviewScale);
  else{const fit=overviewScale;camPos.set(15*fit,164*fit,119*fit)}
  camTarget.set(-4,0,-15);
 }else if(mode==='ritual'){
  const seated=ritual.phase==='settle'||ritual.phase==='program';
  if(seated){
   camPos.set(state.seatPlan.x,1.32,state.seatPlan.z+1.4);
   camTarget.set(0,3.2,-3.7);
  }else{
   camPos.set(mobile?2.1:3.5,mobile?3.5:3.1,mobile?13.2:8.3);
   camTarget.set(0,mobile?2.1:2.8,mobile?-2.3:-3.7);
  }
 }else if(mode==='small'){
  camPos.set(3,2.8,9);camTarget.set(0,2,-6);
 }else{
  camTarget.copy(player.position).add(new T.Vector3(0,1.15,0));
  if(templeView)camTarget.z-=1.5;
  camPos.set(camTarget.x+Math.sin(yaw)*distance*Math.cos(pitch),
   camTarget.y+Math.sin(pitch)*distance,
   camTarget.z+Math.cos(yaw)*distance*Math.cos(pitch));
 }
 if(mode==='outdoor'&&scene.fog)scene.fog.density=cameraView==='overview'?(mobileMap?.00015:.0008):.0045;
 camera.position.lerp(camPos,lowMotion?1:1-Math.exp(-dt*7));
 camera.lookAt(camTarget);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
let frame=0;function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;updatePlayer(dt);if(frame++%8===0)updateNearby();updateRitual(dt);retreat?.tick(dt);sound.setPaused(ritual.active&&(ritual.paused||panel.open),document.hidden);updateCamera(dt);world.zoneMarkers.visible=mode==='outdoor'&&cameraView==='overview';if(!lowMotion){world.stars.rotation.y=elapsed*.003;world.halo.rotation.z=elapsed*.035;world.halo2.rotation.z=-elapsed*.02;world.particles.rotation.y=elapsed*.02;world.waterlines.children.forEach((w,i)=>{w.position.x+=Math.sin(elapsed*.5+i)*dt*.04});world.marker.scale.setScalar(1+Math.sin(elapsed*3)*.1);if(mode!=='outdoor'){const a=world.particles.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*(ritual.season===3?.3:.12);a.setY(i,y<.1?8:y)}a.needsUpdate=true;if(ritual.index===3)world.spirit.intensity=13+Math.sin(elapsed*.62)*3}}animateAvatar(world.guide,elapsed,guideActive,0,false);world.npcs.forEach((n,i)=>{n.rotation.y+=Math.sin(elapsed*.3+i)*dt*.03});if(mode==='small')animateAvatar(player,elapsed,false,elapsed<bowEnd?.5:0,resting);visuals.sync(mode,ritual.phase==='program'?ritual.index:-2,ritual.season,insideSmall);visuals.tick(elapsed,sound.level,lowMotion);renderer.render(scene,camera)}
retreat=installRetreat({world,player,sound,modal,closeModal,toast,esc,startAudio,
 originalJournal:showJournal,
 originalInteract(id){if(id==='gate')state.registered?showJournal():showTicket();else if(id==='main')enterMain();else if(id==='gift')showGift();else if(SMALL_TENTS[id])smallTent(id)},
 walk:goTo,
 teleport(id){if(mode!=='outdoor')leaveInterior();if(panel.open)closeModal();const p=world.locations.find(l=>l.id===id);if(!p)return;target=null;navRoute=[];guideActive=false;world.marker.visible=false;player.position.set(p.x,0,p.z);player.rotation.y=Math.PI;resting=false;cameraView='follow';templeCamera=id==='temple';yaw=0;pitch=.32;distance=12;$('#dialogue').hidden=true;$('#location-name').textContent=p.name;},
 enterJiazi(t,c){const id='jiazi-'+t.number;SMALL_TENTS[id]={title:t.name+' · '+t.nayin+'听音帐',line:c.word,note:c.practice+' 本帐播放《六十星图》主题试听。',action:'收下这枚听音印记',prompt:'把此刻留给自己',hint:'',color:c.color,result:'带着这一刻的安定，继续山行。'};MUSIC[id]={...MUSIC.self,title:'六十星图 · '+t.name+'帐主题试听'};smallTent(id);$('#small-enter').click();$('#small-action').onclick=()=>retreat.stamp(t);},
 portrait(){yaw=Math.PI;pitch=.2;distance=4.5;},
 rest(){resting=true;$('#rest-btn').classList.add('active');},
 beginFestival(){target=null;guideActive=false;player.visible=false;$('.quest').hidden=true;$('#bottom-tools').hidden=true;$('#walk-hint').hidden=true;$('#dialogue').hidden=true;$('#interact').hidden=true;document.body.classList.add('festival-mode');},
 endFestival(){player.visible=true;$('.quest').hidden=false;$('#bottom-tools').hidden=false;$('#walk-hint').hidden=false;document.body.classList.remove('festival-mode');}
});
$('#zone-shortcuts').innerHTML=ZONES.map(z=>`<button style="--zone-color:${z.color}" data-zone-arrive="${z.anchor}" title="直接抵达${z.name}"><b><i></i>${z.number} ${z.name}</b><small>${z.subtitle}</small></button>`).join('');
$$('[data-zone-arrive]').forEach(b=>b.onclick=()=>{retreat.arrive(b.dataset.zoneArrive);setOverview(false);toast('已抵达'+world.locations.find(l=>l.id===b.dataset.zoneArrive)?.name)});
quest();camera.position.set(0,6,44);document.body.classList.add('walking');tick();setTimeout(()=>{$('#loading').hidden=true;$('#sound-welcome').hidden=false;say('欢迎来到山间碎音。沿着灯径，先到山门票亭领一张体验票。',6000)},250);
function setOverview(next) {
 if(mode!=='outdoor'||retreat?.festival){toast('请先走出帐篷，再看山谷全景。');return}
 cameraView=next?'overview':'follow';
 $('#overlook-btn').setAttribute('aria-pressed',String(next));
 $('#overlook-btn span').textContent=next?'返回跟随':'俯视山境';
 $('#camera-btn').classList.toggle('active',next);
 $('#overlook-hud').hidden=!next;
 document.body.classList.toggle('overview-mode',next);
 if(next){overviewScale=1;toast('山谷全景 · 点击地面可设定行走目标，滚轮可缩放')}else toast('已回到角色视角');
}
function resetOverview(){
 if(cameraView!=='overview'&&!document.body.classList.contains('overview-mode'))return;
 cameraView='follow';
 $('#overlook-btn').setAttribute('aria-pressed','false');
 $('#overlook-btn span').textContent='俯视山境';
 $('#camera-btn').classList.remove('active');
 $('#overlook-hud').hidden=true;
 document.body.classList.remove('overview-mode');
}
$('#overlook-btn').onclick=()=>setOverview(cameraView!=='overview');
$('#camera-btn').onclick=()=>setOverview(cameraView!=='overview');
$('#overview-follow').onclick=()=>setOverview(false);
$('#overview-places').onclick=showMap;
window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='v'&&!panel.open&&$('#sound-welcome').hidden)setOverview(cameraView!=='overview')});
canvas.addEventListener('wheel',e=>{if(mode==='outdoor'&&cameraView==='overview')overviewScale=T.MathUtils.clamp(overviewScale+e.deltaY*.001, .72,1.7)},{passive:true});
const overviewObserver=new MutationObserver(()=>{if(document.body.classList.contains('playing')||document.body.classList.contains('festival-mode'))resetOverview()});
overviewObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
