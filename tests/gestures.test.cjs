const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {runInNewContext}=require('node:vm')
const HandControls=runInNewContext(readFileSync(join(__dirname,'../gestures.js'),'utf8')+'\nHandControls')

// Synthetic 21-point landmarks. Only the local tests create these frames.
function hand(pose,x=.5,y=.5,aspect=4/3){
 const p=Array.from({length:21},()=>({x:1-x,y}))
 const size=.18
 p[0].y+=size*aspect
 p[4].x+=size*.85
 const fingers={point:1,rotate:2,open:4,closed:0,pinch:0}[pose]
 for(let i=0;i<4;i++){
  const tip=8+i*4
  for(const k of [tip-3,tip-2,tip])p[k].x+=(1.5-i)*size*.22
  p[tip-2].y-=size*.28*aspect
  p[tip].y+=(i<fingers?-.77:.34)*size*aspect
 }
 if(pose==='pinch'){
  p[8].y=y-.22*size*aspect
  p[4]={x:p[8].x+.01,y:p[8].y}
 }
 return p
}

function stream(aspect=4/3,interval=50){
 const controls=new HandControls()
 let t=0
 return (pose,x,y)=>controls.sample(pose&&hand(pose,x,y,aspect),t+=interval,aspect,true)
}

test('Point, pinch and release without losing aim or generating a second click',()=>{
 const read=stream()
 const point=read('point')
 assert.equal(point.pose,'point')
 const hold=Array.from({length:20},()=>read('pinch'))
 assert.equal(hold.filter(s=>s.fire).length,1)
 assert.equal(hold[0].y,point.y)
 assert.equal(hold[0].x,point.x)
 assert.equal(hold.at(-1).progress,1)
 read('point')
 assert.equal(read('pinch').fire,false)
 for(let n=0;n<6;n++)read('point')
 assert.ok(Array.from({length:9},()=>read('pinch')).some(s=>s.fire))
})

test('Only two fingers rotate, a fist and an open hand need a stable hold',()=>{
 const read=stream()
 for(const pose of ['point','rotate','closed','open']){
  const frames=Array.from({length:12},(_,i)=>read(pose,.3+i*.01))
  assert.equal(frames[1].pose,pose,'confirm the new pose after 50ms')
  assert.equal(frames.some(f=>!!f.rotation),pose==='rotate')
  assert.equal(frames.filter(f=>f.fire).length,['open','closed'].includes(pose)?1:0)
  assert.ok(!frames.slice(0,6).some(f=>f.fire))
 }
})

test('One mirrored swipe per page, even with immediate return and different frame rates',()=>{
 for(const aspect of [4/3,16/9,9/16]){
  for(const interval of [33,65,105]){
   const read=stream(aspect,interval)
   const xs=[.68,.6,.52,.44,.36,.44,.52,.6,.68]
   const turns=xs.map(x=>read('open',x).turn).filter(Boolean)
   assert.deepEqual(turns,[1])
   for(let i=0;i<20;i++)assert.equal(read('open',.68).turn,0)
   assert.deepEqual([.7,.78,.86,.93].map(x=>read('open',x).turn).filter(Boolean),[-1])
  }
 }
})

test('Diagonal, slow motion, pointing, shaking and tracking gaps cannot flip pages',()=>{
 for(const motion of ['diagonal','slow','point','jitter']){
  const read=stream()
  for(let i=0;i<30;i++){
   const dx=motion==='slow'?i*.008:motion==='jitter'?Math.sin(i)*.04:i*.019
   const s=read(motion==='point'?'point':'open',.2+dx,motion==='diagonal'?.2+dx:.4)
   assert.equal(s.turn,0)
  }
 }
 const read=stream()
 read('open',.2)
 read('open',.23)
 read(null)
 assert.equal(read('open',.7).turn,0)
 for(let i=0;i<7;i++)read(null)
 assert.equal(read('closed').fire,false)
})

test('Curving the index finger on the way to a pinch keeps the original aim',()=>{
 const controls=new HandControls()
 const point=controls.sample(hand('point'),0,4/3,false)
 const moving=hand('point')
 moving[8].y+=.05
 moving[4]={x:moving[8].x+.081,y:moving[8].y}
 controls.sample(moving,50,4/3,false)
 const pinch=controls.sample(hand('pinch'),120,4/3,false)
 assert.equal(pinch.y,point.y)
 assert.equal(pinch.x,point.x)
})

test('Holding a fist through album exit fires only once',()=>{
 const controls=new HandControls()
 const frames=Array.from({length:35},(_,i)=>controls.sample(hand('closed'),i*55,4/3,i<7))
 assert.equal(frames.filter(state=>state.fire).length,1)
})

test('One stray frame does not move the pointer to the palm or cancel a pinch',()=>{
 const read=stream()
 const point=read('point')
 const stray=read('open')
 assert.equal(stray.pose,'point')
 assert.equal(stray.y,point.y)
 read('point')
 const frames=['pinch','pinch','closed','pinch','pinch','pinch'].map(p=>read(p))
 assert.ok(frames.every(f=>f.y===point.y))
 assert.equal(frames.filter(f=>f.fire).length,1)
})

test('Low frame rates still allow all actions, without repeat clicks',()=>{
 for(const name of ['open','closed','pinch']){
  const read=stream(4/3,355)
  assert.equal(Array.from({length:8},()=>read(name)).filter(s=>s.fire).length,1)
 }
 const read=stream(4/3,320)
 read('open',.7)
 assert.equal(read('open',.45).turn,1)
 const stalled=stream(4/3,970)
 assert.deepEqual([0,1,2].map(()=>stalled('pinch').fire),[false,true,false])
})

test('Travel tolerates one misclassified frame, recoil and minor hand tremor',()=>{
 const read=stream()
 const turns=[.62,.59,.56,.53,.48,.45,.5,.56,.61].map((x,i)=>read(i===2?'rotate':'open',x).turn)
 assert.deepEqual(turns.filter(Boolean),[1])
})

test('A raised thumb alone should not exit the album',()=>{
 const c=new HandControls(),p=hand('closed')
 p[4].y-=.25
 for(let i=0;i<15;i++)assert.equal(c.sample(p,i*50,4/3,true).fire,false)
})
