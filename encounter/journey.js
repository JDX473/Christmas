import {V,PI,sin,cos,group,smooth,clamp,glow} from './art.js'
import {observatory} from './observatory.js'
import {sunset} from './sunset.js'
import {skyPoints} from './landscape.js'
import {corners,initialTurns,drive,turn,connected,validTurns,guideTurn,homeWalk,
 radius,initialSky,validSky,spin,illuminate,guideSky} from './puzzles.js'

export const actions={dial0:'左侧星盘',dial1:'中央星盘',dial2:'右侧星盘',
 cross:'轻触蝴蝶过桥',turn0:'靠近小狗的弯桥',turn1:'中间的弯桥',turn2:'靠近家的弯桥',cottage:'回家'}
const key='christmas.encounter.'
export function read(id){
 try{return JSON.parse(localStorage.getItem(key+id))}catch{return null}
}
export function save(id,value){
 try{localStorage.setItem(key+id,JSON.stringify(value))}catch{}
}
function makeStage(world,night){
 const root=group(world)
 const scene=night?observatory(root):sunset(root)
 const center=night?V(0,1.78,3):V(-.3,-.7,9.8)
 const sky=group(root,...center.toArray())
 sky.rotation.set(night?-.43:-.56,night?0:.27,0,'YXZ')
 skyPoints(sky,night)
 const marks=night?scene.handles.map((v,i)=>['dial'+i,v]):corners.map(([x,z],i)=>['turn'+i,V(x,.25,z)])
 const goal=night?'cross':'cottage'
 const light=glow(root,0,0,0,2.94,0xffdc76)
 marks.push([goal,night?V(7.21,1.54,3):V(4.32,1.7,3.2)])
 return {root,scene,center,marks,goal,light}
}

export function journey({world,cam,dog,fly,snow,el,buttons,caption,footer,reduce,unlock}){
 const stages={}
 let stage,chapter,night,state,task,idle,done,tip,flow,scrub
 const solved=()=>night?flow.complete:connected(state)
 function guide(){
  if(solved())return stage.goal
  return night?'dial'+guideSky(state):'turn'+guideTurn(state)
 }
 function start(id,resume){
  if(stage)stage.root.visible=false
  if(id===1)return
  chapter=id;night=id===2
  stage=stages[id]??=makeStage(world,night)
  stage.root.visible=true
  const data=resume?read(id):null
  state=night?(validSky(data?.dials)?data.dials:initialSky):(validTurns(data)?data:initialTurns)
  task=scrub=null;idle=0;done=false
  if(night)flow=illuminate(state)
  tip=guide()
  save(id,night?{dials:state}:state)
  if(night&&!reduce&&!solved())play('unfold',0,1.28)
 }
 function play(name,time,length,extra={}){
  task={name,at:time,length:reduce?Math.min(length,.35):length,...extra}
  el.dataset.task=name
 }
 // Keep dragging reversible until release. A cancellation never changes the save.
 function dialMove(id,offset,time,finish=false,cancel=false){
  if(!night||done||task||solved())return
  const index=Number(id.slice(4))
  if(!finish){
   // A small detent lets the player preview a connection before release.
   const tick=Math.round(offset)
   scrub={index,offset:Math.abs(tick-offset)<.18?tick:offset}
   return
  }
  const from=scrub?.offset??0
  scrub=null
  play('spin',time,from===0?.23:.14,{index,from,to:cancel?0:Math.round(offset)})
 }
 function act(id,time){
  if(!id||done)return
  // A moving bridge still accepts taps. Keeping the queue on the task
  // drops pending moves on reset, chapter change or the first solution.
  if(task?.name==='turn'&&/^turn[012]$/.test(id)){
   task.pending.push(Number(id.at(-1)))
   return
  }
  if(task)return
  if(id==='help')id=tip
  if(solved()){
   if(id===stage.goal)play('walk',time,night?6.8:9.6)
   return
  }
  if(night&&id.startsWith('dial')&&!scrub)dialMove(id,-1,time,true)
  if(!night&&/^turn[012]$/.test(id))play('turn',time,.45,{index:Number(id.at(-1)),pending:[]})
 }
 function view(zoom){
  const w=innerWidth,h=innerHeight
  const wide=Math.max(night?26.7:24.8,(night?20.8:22.9)*h/w)
  const close=Math.max(night?5.74:7.45,(night?5.95:7.5)*h/w)
  const span=wide+(close-wide)*zoom
  const pitch=(night?.43:.56)*(1-zoom*.61),angle=night?0:.27-zoom*.159
  cam.top=span/2;cam.bottom=-cam.top;cam.right=span*w/h/2;cam.left=-cam.right
  cam.updateProjectionMatrix()
  const center=stage.center.clone().lerp(night?V(7.03,.97,3):V(4.15,1.38,3.9),zoom)
  cam.position.set(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)).multiplyScalar(48).add(center)
  cam.lookAt(center);cam.updateMatrixWorld()
  return h/span
 }
 function actors(t,f,zoom){
  const a=smooth(f*1.23)*.42+clamp(f*1.23)*.58
  const settle=smooth((f-.813)/.187)
  const pos=dog.root.position,b=fly.root.position
  const walk=night?{x:-7.21+13.91*a,z:3,yaw:0}:homeWalk(a)
  pos.set(walk.x,0,walk.z)
  const steps=a>0&&a<1?a*(night?13.91:23.4):null
  const aim=walk.yaw*(1-settle)-.42*(1-smooth(f*8))-(night?.61:1.12)*settle
  dog.closeUp(zoom>.33,1)
  dog.animate(t,steps,(night?.54:-.28)*settle,0,aim,night?0:.64*settle)
  fly.root.scale.setScalar(1-.32*settle)
  fly.animate(t,false,0,0)
  if(night){
   b.set(7.21,1.54,3)
   b.x-=5.27*sin(PI*a)**2
   b.y+=5.54*sin(PI*a)**2
  }else{
   b.set(5.18,1.14,4.41)
   const follow=homeWalk(clamp(a+.139))
   b.lerp(V(follow.x+.41,1.84,follow.z),smooth(f*5)*(1-smooth((f-.67)*7)))
  }
  b.lerp(V(pos.x+(night?2.047:1.456),night?2.13:2.046,pos.z+.84),settle)
  b.y+=.136*sin(t*2.71)
  snow.update(t,b,zoom)
 }
 function layout(t,scale){
  const wait=t-idle,hint=wait>=(night?32:16)&&!task&&!done&&!scrub
  const lineUp=night?(flow.complete?3:Math.max(0,flow.path.length-1)):state.filter(q=>q===0).length
  const go=solved()
  for(const [id,point] of stage.marks){
   const btn=buttons[id]
   btn.hidden=(!!task&&task.name!=='spin'&&task.name!=='turn')||done||go!==(id===stage.goal)
   if(btn.hidden)continue
   const v=point.clone().project(cam)
   const size=Math.max(46,scale*(go?(night?2.64:5.32):night?radius*2.14:1.88))
   btn.style.cssText='left:'+((1+v.x)*innerWidth/2)+'px;top:'+((1-v.y)*innerHeight/2)+'px;width:'+size+'px;height:'+size+'px'
   btn.classList.toggle('suggest',hint&&tip===id)
  }
  const light=stage.light
  light.visible=!task&&!done&&!scrub&&(go||hint)
  const at=go?stage.marks.at(-1)[1]:stage.marks[Number(tip.at(-1))][1]
  light.position.copy(at);light.position.y+=.13
  light.material.opacity=(night||go?.66:.39)+.21*sin(t*3.35)
  let msg
  if(done)msg=night?'隔着再远的夜空，也能找到你。':'宝宝，我们到家了。'
  else if(task?.name==='walk')msg=''
  else if(task?.name==='starlight')msg='星光铺成了桥'
  else if(go)msg=night?'轻触蝴蝶，踏过这片星光':'3 / 3　红线接通了，轻触雪屋回家'
  else if(task?.name==='turn'&&task.pending.length)msg='弯桥转动中　·　还有 '+task.pending.length+' 步'
  else if(night){
   if(task?.name==='unfold')msg='三层星盘，一束星光'
   else if(hint&&lineUp===2&&tip!=='dial2')msg='这条路接不到出口，试试另一个交点'
   else if(hint)msg='点光圈里的星盘，沿金色星路找出口'
   else if(scrub)msg='松手让星星落在刻度上'
   else if(lineUp===2)msg='让金光从右侧的星环穿出去'
   else if(lineUp===1)msg='再拼出一颗完整的星，把光传到右盘'
   else msg=wait>8?'让交点的两半星芒拼成一颗星':'点按或拖动星盘，把左边的光送到右边'
  }else msg=hint?'试试光圈里的转盘，邻桥会反着转':'点转盘接红线，邻桥反转　·　'+lineUp+' / 3'
  if(caption.textContent!==msg)caption.textContent=msg
  const action=footer(done,hint&&wait>=(night?55:35)&&!go)
  el.classList.toggle('closeup',done||task?.name==='walk')
  el.dataset.step=lineUp;el.dataset.task=task?.name||'ready';el.dataset.next=done?action:tip
 }
 function render(t){
  let f=task?clamp((t-task.at)/task.length):0
  if(task&&f===1){
   let nextTurn
   if(task.name==='spin'){
    state=spin(state,task.index,task.to)
    flow=illuminate(state);tip=guide()
    save(chapter,{dials:state})
    if(flow.complete){
     snow.burst(t,stage.marks[1][1])
     play('starlight',t,2.48)
     return
    }
   }else if(task.name==='turn'){
    state=turn(state,task.index);save(chapter,state);tip=guide()
    if(solved())snow.burst(t,stage.marks.at(-1)[1])
    else if(task.pending.length)nextTurn=task.pending
   }else if(task.name==='walk'){
    done=true
    if(night)unlock(3)
    snow.burst(t,night?V(6.88,1.65,3):V(4,1.96,4.4))
   }
   task=null;idle=t
   if(nextTurn){
    play('turn',t,.24,{index:nextTurn.shift(),pending:nextTurn})
    f=0
   }
  }
  const walk=done?1:task?.name==='walk'?f:0
  const zoom=smooth((walk-.61)/.39)
  if(night){
   const selected=scrub?.index??(task?.name==='spin'?task.index:-1)
   const angles=[...state]
   let lights=flow
   if(selected>=0){
    const delta=scrub?scrub.offset:task.from+(task.to-task.from)*smooth(f)
    angles[selected]+=delta
    lights=illuminate(spin(state,selected,delta))
   }
   const bridge=task?.name==='starlight'?smooth((f-.31)/.69):Number(solved())
   stage.scene.update(t,angles,lights,bridge,selected,task?.name==='unfold'?1-smooth(f):0,walk)
  }else{
   const active=task?.name==='turn'
   const angles=active?state.map((n,i)=>n+drive(task.index,i)*smooth(f)):state
   stage.scene.update(t,angles,state,active,solved(),done)
  }
  actors(t,walk,zoom)
  layout(t,view(zoom))
 }
 return {start,render,act,dialMove}
}
