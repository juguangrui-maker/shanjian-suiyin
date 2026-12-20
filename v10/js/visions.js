const tales=[
  ['小时的院子','有人把晚饭温在灯下。','home'],
  ['长路有灯','你走过的每一步，都在铺路。','work'],
  ['庭前常青','歇一歇，也是一种照顾。','leaf'],
  ['同舟看月','愿你们愿意听完彼此的话。','love'],
  ['岁有丰时','让踏实的耕耘，等到丰收。','harvest'],
  ['纸鸢归来','小时候的风，也会吹到今天。','kite'],
  ['一页一山','新学的一字，明日会开花。','study']
]
export function memory(canvas,shot,signals){
  const {act,windowProgress:progress,choice=0}=signals
  if(act===2||signals.interlude)return
  const segment=act===0?(progress-.09)/.78:(progress-.555)/.145
  if(segment<0||segment>1)return
  const [caption,words,kind]=tales[choice]
  const brush=canvas.getContext('2d')
  const time=shot.time
  const fade=Math.min(1,segment*9,(1-segment)*9)
  const festive=kind==='harvest'
  const ink='#194e52',red='#ad3423',gold='#e3a345',light='#ffedbf'
  brush.save()
  brush.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
  brush.globalAlpha=fade
  brush.lineCap=brush.lineJoin='round'
  function shape(points,tint,width=5,fill=false){
    brush.beginPath()
    points.forEach(([left,top],index)=>index?brush.lineTo(left,top):brush.moveTo(left,top))
    brush.lineWidth=width
    if(fill){brush.fillStyle=tint;brush.fill()}
    else{brush.strokeStyle=tint;brush.stroke()}
  }
  function dot(left,up,radius,color,stretch=1){
    brush.fillStyle=color
    brush.beginPath()
    brush.ellipse(left,up,radius,radius*stretch,0,0,Math.PI*2)
    brush.fill()
  }
  function figure(left,base,scale,tint,walk=false){
    brush.save()
    brush.translate(left,base)
    brush.scale(scale,scale)
    const step=walk?Math.sin(time*5)*17:0
    shape([[-10,0],[-13+step,40]],ink,10)
    shape([[10,0],[13-step,40]],ink,10)
    shape([[-16,-58],[-37,0],[36,0],[15,-58]],tint,1,true)
    shape([[-13,-47],[3,-21],[22,-55]],light,4)
    shape([[-25,-13],[27,-13]],gold,5)
    dot(0,-78,26,ink)
    dot(-7,-105,10,ink)
    dot(5,-73,20,'#ffdeaf')
    dot(14,-75,2.5,ink)
    dot(-1,-68,4,'#ef9c72')
    brush.restore()
  }
  const wash=brush.createLinearGradient(0,90,0,690)
  wash.addColorStop(0,festive?'#ee9657':'#86bbb4')
  wash.addColorStop(.42,festive?'#ffd282':'#ffe8b5')
  wash.addColorStop(1,'#193943')
  brush.fillStyle=wash
  brush.fillRect(0,0,1280,720)
  dot(907,262,98,light)
  for(let layer=0;layer<4;layer++){
    const ridge=[[0,720]]
    for(let left=0;left<=1290;left+=5){
      const along=left+segment*36*layer
      ridge.push([left,306+layer*79+80*Math.cos(along*.006+layer)*Math.sin(along*.011)+8*Math.sin(along*.061+layer)])
    }
    shape([...ridge,[1290,720]],['#749b91','#477775','#246064','#153c49'][layer],1,true)
  }
  brush.save()
  brush.translate(640,411)
  brush.scale(1.06+.08*segment,1.06+.08*segment)
  if(kind==='work'){
    for(let stair=0;stair<10;stair++){
      const left=stair*69-338
      shape([[left,110-stair*23],[left,-stair*23+89],[left+69,-stair*23+89]],light,6)
    }
    const steps=1+segment*7
    figure(steps*69-308,52-steps*23,1.12,red,true)
    shape([[258,-124],[258,-204],[341,-186],[258,-166]],gold,4,true)
  }else if(kind==='love'){
    brush.translate(120*segment-70,Math.sin(time*2)*4)
    figure(-48,-22,.94,red)
    figure(46,-22,1,ink)
    shape([[-185,-4],[171,-4],[96,39],[-123,39]],'#622b20',1,true)
    shape([[-205,-22],[-134,4],[136,4],[205,-22]],gold,6)
    for(let wave=0;wave<3;wave++)shape([[-234+wave*29,53+wave*15],[200-wave*44,53+wave*15]],'#8dcbc3',3)
  }else if(kind==='home'||kind==='kite'){
    if(kind==='home'){
      brush.fillStyle='#b44427'
      brush.fillRect(-276,-89,218,141)
      shape([[-335,-85],[-171,-182],[1,-85]],ink,1,true)
      brush.fillStyle=light
      brush.fillRect(-197,-60,57,112)
      figure(-124,26,.87,ink)
    }
    const left=kind==='home'?94:-100
    figure(left,28,.75,red)
    const across=left+194+43*Math.sin(time),up=-165+Math.cos(time*1.55)*24
    shape([[left+17,-6],[across-52,up+106],[across,up]],light,2)
    shape([[across,up-42],[across+41,up],[across,up+55],[across-41,up]],red,1,true)
    shape([[across-41,up],[across+41,up]],gold,4)
  }else if(kind==='study'){
    for(const side of [-1,1]){
      shape([[0,-39],[139*side,-83],[190*side,-59],[180*side,42],[0,69]],light,1,true)
      for(let row=0;row<6;row++){
        shape([[side*(39+20*row),-29-row*4],[side*(39+20*row),33-row*3]],ink,4)
      }
    }
    figure(-227,29,.8,red)
  }else if(kind==='leaf'){
    figure(-100,20,1.12,red)
    const length=113+segment*110
    shape([[41,69],[62,-length]],ink,7)
    for(let level=0;level<6;level++){
      const height=27-level*length/6
      const side=level%2?-1:1
      shape([[54,height],[54+side*74,height-44],[54+side*90,height-87],[54+side*28,height-60]],level%2?'#51b193':light,1,true)
    }
  }else{
    for(const left of [-244,-124,0,124,244]){
      const height=-76+Math.sin(time+left)*13
      shape([[left,-256],[left,height+99]],gold,6)
      dot(left,height,52,red,1.19)
      dot(left,height,36,'#e9532a',1.16)
      brush.fillStyle=light
      brush.font='46px serif'
      brush.textAlign='center'
      brush.fillText('福',left,height+16)
    }
  }
  brush.restore()
  for(let mote=0;mote<38;mote++){
    dot((mote*307+time*11)%1280,603-(mote*107+time*17)%453,1.6+mote%3,light)
  }
  brush.textAlign='center'
  brush.font='bold 40px "Kaiti SC",serif'
  brush.fillStyle=light
  brush.fillText(caption,640,566)
  brush.font='25px "Songti SC",serif'
  brush.fillText(words,640,608)
  brush.restore()
}
export function skyStairs(){
  const veil=document.createElement('canvas')
  veil.id='stairs'
  veil.width=1060
  veil.height=660
  veil.hidden=true
  document.body.insertBefore(veil,document.querySelector('#shade'))
  const brush=veil.getContext('2d')
  return progress=>{
    veil.hidden=progress==null
    if(veil.hidden)return
    veil.style.opacity=Math.min(1,progress*6,(1-progress)*6)
    const halo=brush.createRadialGradient(530,202,1,530,203,555)
    halo.addColorStop(0,'#fff5b4')
    halo.addColorStop(.25,'#447e80')
    halo.addColorStop(1,'#06182d')
    brush.fillStyle=halo
    brush.fillRect(0,0,1060,660)
    brush.lineWidth=4
    brush.strokeStyle='#ffe19c'
    brush.beginPath()
    brush.arc(530,185,102+progress*63,0,2*Math.PI)
    brush.stroke()
    for(let step=0;step<18;step++){
      const ratio=((step+progress*6)%18)/18
      const depth=ratio**2
      const across=68+436*depth
      const base=229+457*depth
      brush.fillStyle='#a3c9be'
      brush.fillRect(530-across,base,across*2,5+24*depth)
      brush.fillStyle='#ffdd97'
      brush.fillRect(530-across,base,2*across,2+5*depth)
      for(const side of [-1,1]){
        brush.beginPath()
        brush.arc(530+side*(across+13),base-19,4+depth*11,0,2*Math.PI)
        brush.fill()
      }
    }
  }
}
