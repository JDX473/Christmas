const memories=(()=>{
 const book=window.giftBook
 const stars=$('#stars'),album=$('#album'),frame=$('#frame'),photo=$('#picture')
 const finale=$('#finale'),dust=$('#dust'),ctx=dust.getContext('2d')
 const planets=solar.bodies.slice(0,7)
 const viewed=planets.map(()=>new Set())
 const visited=new Set(),nodes=planets.map(({name},i)=>{
  const button=document.createElement('button')
  button.className='memory'
  const title=book?.groups[i]?.[0]
  button.textContent=name
  button.setAttribute('aria-label',title?name+' · '+title:name)
  button.onfocus=()=>focus(i)
  button.onblur=()=>focus(-1)
  button.onclick=()=>open(i)
  stars.append(button)
  return button
 })
 const points=[]
 let mode='',group=0,page=0,flyStart=0,focused=-1,firstHint=false,completed=false
 let startX=null,epoch=0,focusTime=0,keyboardEntry=false
 // Only completed orbit indices stay on this device. Private browsing may disable storage.
 const progressKey='christmas.orbits.v1'
 if(book){
  try{
   const saved=JSON.parse(localStorage.getItem(progressKey)||'[]')
   nodes.forEach((node,i)=>{
    if(Array.isArray(saved)&&saved.includes(i)){
     visited.add(i)
     node.classList.add('seen')
    }
   })
   completed=visited.size===nodes.length
  }catch{}
 }
 function reset(){
  firstHint=false
  solar.reset()
  for(const i of visited)solar.mark(i)
  stars.hidden=true
  focus(-1)
 }
 function visible(){
  return stage==='explore'&&!openingLetter&&target&&uniforms.spread.value===1&&!menu.open&&!mode
 }
 function position(){
  planets.forEach(({center,u},i)=>{
   const {x,y}=center,r=u.radius.value
   points[i]=[x,y,r]
   const n=nodes[i]
   n.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
   n.style.setProperty('--label',(y+r>innerHeight-84?-1:1)*(r+20)+'px')
  })
 }
 function tick(){
  if(mode){
   if(mode==='album')drawDust()
   if(mode==='flight'||mode==='return'){
    const f=(performance.now()-flyStart)/(mode==='flight'?1090:650)
    const eased=THREE.MathUtils.smoothstep(f,0,1)
    solar.fly(group,mode==='flight'?eased:1-eased)
   }
   return
  }
  stars.hidden=!visible()
  if(stars.hidden){
   if(focused>=0)focus(-1)
   if(!target)firstHint=false
   return
  }
  position()
  if(!firstHint){
   firstHint=true
   tell(active?planetHelp:completed?'轻触太阳，重温我们的星光':
    book?'轻触行星，翻开回忆 · 轻触星空返回':'拖动旋转行星 · 轻触星空返回',5900)
  }
  if(focused>=0&&performance.now()-focusTime>1800&&!nodes[focused].matches(':focus-visible'))focus(-1)
 }
 function hit(x,y,pad=8){
  if(!visible()||stars.hidden)return -1
  let best=-1,min=Infinity
  planets.forEach(({center,u},i)=>{
   const r=u.radius.value,d=Math.hypot(center.x-x,center.y-y)
   if(d<Math.max(26,r+pad)&&d<min){best=i;min=d}
  })
  return best
 }
 function sun(x,y){
  const b=solar.bodies[7]
  if(!visible()||Math.hypot(b.center.x-x,b.center.y-y)>b.u.radius.value)return false
  if(completed){
   keyboardEntry=false
   tell();menu.hidden=true;stars.inert=true;celebrate()
  }else if(book){
   tell('还有 '+(nodes.length-visited.size)+' 颗行星，藏着我们的回忆')
  }else tell('轻触星空，回到圣诞树')
  return true
 }
 function focus(n){
  focusTime=performance.now()
  if(n===focused)return
  nodes[focused]?.classList.remove('focus')
  nodes[n]?.classList.add('focus')
  solar.focus(n)
  canvas.style.cursor=n<0?'':'pointer'
  focused=n
 }
 function open(i){
  if(!visible()||!points[i])return
  if(!book?.groups[i]){focus(i);tell(planets[i].name);return}
  keyboardEntry=nodes[i].matches(':focus-visible')
  stars.inert=true
  flyStart=performance.now()
  solar.fly(i,0)
  mode='flight';group=i;drag=null;tell();focus(i)
  hidePaw();menu.hidden=true
  document.body.dataset.memory='flight'

  setTimeout(()=>{
   solar.fly(i,1)
   mode='album';stars.hidden=true;focus(-1)
   document.body.dataset.memory='album'
   album.hidden=false
   $('#chapter').textContent=book.groups[i][0]
   const unread=book.groups[i][1].findIndex(id=>!viewed[i].has(id))
   show(Math.max(0,unread));$('#back').focus({preventScroll:true})
   if(active)tell(book.groups[i][1].length>1?'张掌左挥下一张，右挥上一张 · 握拳返回':'这组只有一张 · 握拳返回',5500)
  },1120)
 }
 function show(index){
  const [title,ids,caption]=book.groups[group]
  if(index<0||index>=ids.length)return
  page=index
  const id=ids[index],token=++epoch
  photo.classList.toggle('sideways',id===1)
  photo.style.opacity=0
  photo.alt=title+' · '+(page+1)
  $('#words').textContent=page===ids.length-1?caption:''
  $('#prev').disabled=page===0
  $('#next').disabled=page===ids.length-1
  const dots=$('#dots')
  dots.replaceChildren()
  ids.forEach((_,i)=>{
   const dot=document.createElement('button')
   dot.textContent='✦';dot.setAttribute('aria-label','第 '+(i+1)+' 张')
   dot.setAttribute('aria-current',String(i===page))
   dot.onclick=()=>show(i)
   dots.append(dot)
  })
  $('#pages').hidden=ids.length===1
  photo.onload=()=>{
   if(token!==epoch)return
   fit()
   photo.style.opacity=1
   viewed[group].add(id)
   photo.animate([{opacity:0,filter:'blur(9px) brightness(1.7)'},{opacity:1,filter:'none'}],{duration:850})
   $('#words').animate([{opacity:0,offset:0},{opacity:0,offset:.5},{opacity:1}],{duration:1350})
  }
  photo.onerror=()=>{$('#words').textContent='这张照片暂时无法显示。'}
  photo.src=book.images?.[id]||'private/'+id+'.webp'
 }
 function turn(step){
  if(mode!=='album')return
  const size=book.groups[group][1].length
  if(size===1){tell('这组只有一张 · 握拳返回',2200);return}
  const next=page+step
  if(next<0||next>=size){
   tell(step>0?'已经是最后一张了 · 握拳返回':'已经是第一张了',1900)
   return
  }
  show(next)
  tell((next+1)+' / '+size,1250)
  const arrow=$(step>0?'#next':'#prev')
  arrow.classList.add('flipped')
  setTimeout(()=>arrow.classList.remove('flipped'),500)
 }
 function fit(){
  if(mode!=='album'||!photo.naturalWidth)return
  const sideways=photo.classList.contains('sideways')
  const ratio=sideways?photo.naturalHeight/photo.naturalWidth:photo.naturalWidth/photo.naturalHeight
  const w=Math.min(innerWidth*.81,625,innerHeight*.54*ratio),h=w/ratio
  frame.style.width=w+'px';frame.style.height=h+'px'
  photo.style.width=(sideways?h:w)+'px';photo.style.height=(sideways?w:h)+'px'
  const dpr=Math.min(devicePixelRatio,2)
  dust.width=(w+144)*dpr;dust.height=(h+144)*dpr
  ctx.setTransform(dpr,0,0,dpr,72+w/2,72+h/2)
  makeEdge(w,h,sideways)
 }
 addEventListener('resize',fit)
 // A stable alpha mask and particles share the same ragged contour.
 // Only generate the mask when a photograph loads or changes size.
 let motes=[]
 function makeEdge(w,h,sideways){
  const band=Math.min(33,Math.min(w,h)*.077)
  const mask=document.createElement('canvas')
  const W=Math.round(w*2),H=Math.round(h*2)
  mask.width=sideways?H:W;mask.height=sideways?W:H
  const brush=mask.getContext('2d'),pixels=brush.createImageData(mask.width,mask.height)
  const clamp=v=>Math.max(0,Math.min(1,v))
  const hash=(x,y)=>{
   let seed=Math.imul(x,1597334677)^Math.imul(y,3812015801)
   seed=Math.imul(seed^(seed>>>16),2246822519)
   return ((seed^(seed>>>13))>>>0)/4294967296
  }
  function cloud(x,y,size){
   x/=size;y/=size
   const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
   return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v
  }
  function contour(x,y){
   const dx=w/2-Math.abs(x),dy=h/2-Math.abs(y)
   const corner=clamp(1-Math.max(dx,dy)/(band*2.7))
   const grain=cloud(x,y,band)*.54+cloud(x,y,5)*.37+cloud(x,y,1.7)*.29
   // Keep the inset caller and faces in tall video captures clear.
   const inset=h>2*w?clamp(-y/(h*.1))*clamp((x-w*.12)/(w*.18)):0
   return Math.min(dx,dy)-band*(grain-.32+corner*.84-inset*.47)
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const x=i/2-w/2,y=j/2-h/2
   const d=Math.min(w/2-Math.abs(x),h/2-Math.abs(y))
   const index=sideways?i*H+H-1-j:j*W+i
   let a=1
   if(d<band*2.2){
    const edge=contour(x,y)/band
    a=clamp(d/4)*clamp(.5+1.1*edge+(hash(i,j)-.5)*.72)
   }
   pixels.data[4*index+3]=255*a
  }
  brush.putImageData(pixels,0,0)
  photo.style.webkitMaskImage=photo.style.maskImage='url('+mask.toDataURL()+')'
  motes=[]
  for(let i=0;i<6700;i++){
   const x=(hash(i,1)-.5)*(w+band*2.6),y=(hash(i,2)-.5)*(h+band*2.6)
   const edge=Math.abs(contour(x,y))/band
   if(edge>1.85)continue
   const l=hash(i,3)
   const corner=clamp((Math.abs(x)/w+Math.abs(y)/h-.67)*3)
   motes.push([x,y,Math.exp(-edge*1.8)*(.65+corner*1.35),l,hash(i,4)*6.28])
  }
 }
 function drawDust(){
  const t=uniforms.time.value
  ctx.clearRect(-dust.width/2,-dust.height/2,dust.width,dust.height)
  for(const [x,y,glow,l,phase] of motes){
   const px=x+Math.cos(phase+t*.64)*(4-3*glow),py=y+Math.sin(phase+t*.72)*(5-4*glow)
   ctx.fillStyle=phase<.55?'#cbddff':l>.88?'#fff6d4':'#ffbb62'
   ctx.globalAlpha=Math.min(1,glow*(.85+.52*Math.sin(t*1.65+phase))+.033)
   const r=.67+1.52*l**7
   ctx.fillRect(px,py,r,r)
   if(l>.975){
    ctx.shadowColor='#ffb249';ctx.shadowBlur=6
    ctx.fillRect(px-2,py+.5,6,.7);ctx.fillRect(px+.5,py-2,.7,6)
    ctx.shadowBlur=0
   }
  }
 }
 function close(){
  if(mode!=='album')return
  hidePaw();tell()
  if(viewed[group].size===book.groups[group][1].length){
   visited.add(group)
   nodes[group].classList.add('seen')
   solar.mark(group)
   try{localStorage.setItem(progressKey,JSON.stringify([...visited]))}catch{}
  }
  flyStart=performance.now()
  mode='return';epoch++;startX=null
  document.body.dataset.memory='return'
  stars.hidden=false
  const [x,y]=points[group]
  album.animate([{opacity:1},{opacity:0,transform:'translate('+(x-innerWidth/2)+'px,'+(y-innerHeight/2)+'px) scale(.06)',filter:'blur(6px)'}],{duration:650,fill:'forwards'}).onfinish=e=>{
   album.hidden=true;e.target.cancel()
   solar.fly(-1,0)
   if(visited.size===nodes.length&&!completed)celebrate()
   else finish()
  }
 }
 function finish(){
  solar.finale(false)
  stars.inert=false
  mode='';delete document.body.dataset.memory
  menu.hidden=false;focus(-1)
  if(keyboardEntry&&!stars.hidden)nodes[group].focus({preventScroll:true})
 }
 function celebrate(){
  solar.finale(true)
  mode='finale';completed=true;finale.hidden=false
  document.body.dataset.memory='finale'
  const path=finale.querySelector('path'),length=path.getTotalLength()
  if(!finale.querySelector('g')){
   const dustGroup=document.createElementNS('http://www.w3.org/2000/svg','g')
   for(let i=0;i<820;i++){
    const point=path.getPointAtLength(length*i/820)
    const speck=document.createElementNS(dustGroup.namespaceURI,'circle')
    const offset=()=>7*(Math.random()-.5)*Math.random()**2
    speck.setAttribute('cx',point.x+offset())
    speck.setAttribute('cy',point.y+offset())
    speck.setAttribute('r',.06+.24*Math.random()**4)
    dustGroup.append(speck)
   }
   path.after(dustGroup)
  }
  nodes.forEach((n,i)=>{
   const p=path.getPointAtLength(length*i/nodes.length)
   const side='min(88vw,55vh)'
   n.style.transform='translate(calc(50vw + '+(p.x/100-.5)+' * '+side+'),calc(50vh + '+(p.y/100-.5)+' * '+side+')) translate(-50%,-50%)'
  })
  const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
  const days=Math.round((Date.parse(parts)-Date.parse(book.since))/86400000)+1
  $('#days').textContent=book.since.replaceAll('-','.')+'  —  '+parts.replaceAll('-','.')+'\n我们在一起的第 '+days+' 天'
  $('#read').focus({preventScroll:true})
 }
 function read(){
  finale.hidden=true;stars.hidden=true;finish();reveal()
 }
 $('#read').onclick=read
 $('#back').onclick=close
 $('#prev').onclick=()=>show(page-1)
 $('#next').onclick=()=>show(page+1)
 frame.onpointerdown=e=>{startX=e.clientX;frame.setPointerCapture(e.pointerId)}
 frame.onpointerup=e=>{
  if(startX!=null&&Math.abs(e.clientX-startX)>35)show(page+(e.clientX<startX?1:-1))
  startX=null
 }
 frame.onpointercancel=()=>startX=null
 document.addEventListener('keydown',e=>{
  if(mode==='album'){
   if(e.key==='Escape')close()
   if(e.key==='ArrowLeft')show(page-1)
   if(e.key==='ArrowRight')show(page+1)
  }else if(mode==='finale'&&e.key==='Escape'){finale.hidden=true;finish()}
 })
 return {tick,hit,open,focus,reset,sun,close,turn,
  hover:(x,y)=>focus(hit(x,y,9)),busy:()=>!!mode}
})()
