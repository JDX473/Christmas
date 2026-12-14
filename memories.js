const memories=(()=>{
 const book=window.giftBook
 if(!book)return {tick(){},reset(){},busy:()=>false,hit:()=>-1,hover(){},aim:()=>-1}
 const stars=$('#stars'),album=$('#album'),frame=$('#frame'),photo=$('#picture')
 const finale=$('#finale'),dust=$('#dust'),ctx=dust.getContext('2d'),finger=$('#fingertip')
 const locations=[[-.12,.73],[.16,.63],[-.22,.51],[.205,.41],[-.30,.29],[.31,.19],[-.1,.11]]
 const visited=new Set(),nodes=book.groups.map(([title],i)=>{
  const button=document.createElement('button')
  button.className='memory'
  button.style.setProperty('--delay',(-.64*i)+'s')
  button.setAttribute('aria-label','记忆星辰 '+(i+1))
  button.onclick=()=>open(i)
  stars.append(button)
  return button
 })
 const points=[]
 let mode='',group=0,page=0,readyAt=0,focused=-1,locked=-1,firstHint=false,completed=false
 let startX=null,epoch=0,focusTime=0
 function reset(){
  readyAt=0;firstHint=false;completed=false;visited.clear()
  for(const n of nodes)n.classList.remove('seen','suggest')
  focus(-1)
 }
 function visible(){
  return stage==='explore'&&!openingLetter&&!target&&uniforms.spread.value<.12&&!menu.open&&!mode
 }
 function position(){
  const h=innerHeight,scale=uniforms.scale.value*h
  locations.forEach(([x,y],i)=>{
   const sway=Math.sin(uniforms.turn.value*1.7+i*2.6)
   const px=innerWidth/2+(x+.038*sway)*scale,py=h*(1-uniforms.base.value)-scale*(y+.018*sway)
   points[i]=[px,py]
   nodes[i].style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%)'
  })
 }
 function tick(age){
  if(mode){
   if(mode==='album')drawDust()
   return
  }
  stars.hidden=!visible()
  if(stars.hidden){finger.hidden=true;return}
  position()
  if(!readyAt)readyAt=age
  if(!visited.size&&age-readyAt>8){
   nodes[0].classList.add('suggest')
   if(age-readyAt>15&&!firstHint&&!hint.classList.contains('show')){
    firstHint=true
    tell('有些星星，藏着只有我们知道的秘密。',5500)
   }
  }
  if(focused>=0&&performance.now()-focusTime>1200)focus(-1)
 }
 function hit(x,y,radius=26){
  if(!visible()||stars.hidden)return -1
  let best=-1
  points.forEach(([a,b],i)=>{
   const d=Math.hypot(a-x,b-y)
   if(d<radius){best=i;radius=d}
  })
  return best
 }
 function focus(n){
  focusTime=performance.now()
  if(n===focused)return
  nodes[focused]?.classList.remove('focus')
  nodes[n]?.classList.add('focus')
  focused=n
 }
 function aim(hand,pose){
  if(!hand||!visible()){
   finger.hidden=true;locked=-1;focus(-1);return -1
  }
  const x=(1-hand[8].x)*innerWidth,y=hand[8].y*innerHeight
  finger.hidden=pose!=='rotate'&&pose!=='pinch'
  finger.style.transform='translate('+x+'px,'+y+'px)'
  if(pose!=='pinch'||locked<0)locked=finger.hidden?-1:hit(x,y,45)
  focus(locked)
  return locked
 }
 function open(i){
  if(!visible()||!points[i])return
  stars.inert=true
  mode='flight';group=i;drag=null;tell();focus(i)
  finger.hidden=true;menu.hidden=true;locked=-1
  nodes[0].classList.remove('suggest')
  document.body.dataset.memory='flight'
  nodes[i].classList.add('chosen')
  setTimeout(()=>{
   nodes[i].style.transform='translate3d(50vw,47vh,0) translate(-50%,-50%) scale(2)'
  },280)
  setTimeout(()=>{
   mode='album';stars.hidden=true;nodes[i].classList.remove('chosen');focus(-1)
   document.body.dataset.memory='album'
   album.hidden=false
   $('#chapter').textContent=book.groups[i][0]
   show(0);$('#back').focus({preventScroll:true})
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
   photo.animate([{opacity:0,filter:'blur(9px) brightness(1.7)'},{opacity:1,filter:'none'}],{duration:850})
   $('#words').animate([{opacity:0,offset:0},{opacity:0,offset:.5},{opacity:1}],{duration:1350})
  }
  photo.onerror=()=>{$('#words').textContent='这张照片暂时无法显示。'}
  photo.src='private/'+id+'.webp'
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
  visited.add(group);nodes[group].classList.add('seen')
  mode='return';epoch++;startX=null
  document.body.dataset.memory='return'
  position();stars.hidden=false
  const [x,y]=points[group]
  album.animate([{opacity:1},{opacity:0,transform:'translate('+(x-innerWidth/2)+'px,'+(y-innerHeight/2)+'px) scale(.06)',filter:'blur(6px)'}],{duration:650,fill:'forwards'}).onfinish=e=>{
   album.hidden=true;e.target.cancel()
   if(visited.size===nodes.length&&!completed)celebrate()
   else finish()
  }
 }
 function finish(){
  stars.inert=false
  mode='';delete document.body.dataset.memory
  menu.hidden=false;latched=true;priorX=null;focus(-1)
  nodes[group].focus({preventScroll:true})
 }
 function celebrate(){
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
 return {tick,hit,open,aim,reset,hover:(x,y)=>focus(hit(x,y,36)),busy:()=>!!mode}
})()
