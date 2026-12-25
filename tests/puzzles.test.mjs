import test from 'node:test'
import assert from 'node:assert/strict'
import { centers,divisions,gates,projected,spin,initialSky,illuminate,guideSky,validSky,
 validTurns,connected,turn,guideTurn,homeWalk,waypoints,initialTurns } from '../encounter/puzzles.js'

test('投影重合的星星来自不同深度，每对星盘只有两个交点',()=>{
 assert.equal(new Set(centers.map(c=>c[2])).size,3)
 assert.deepEqual(gates.map(g=>[...g]),[[[0,8],[2,6]],[[0,4],[10,6]]])
 gates.forEach((gate,i)=>gate.forEach((b,a)=>{
  const [x,y]=projected(i,a),[u,v]=projected(i+1,b)
  assert.ok(Math.hypot(x-u,y-v)<1e-6)
 }))
})

test('错误入口也能亮起两段或三段，必须将光送到右侧出口',()=>{
 assert.deepEqual(illuminate([1,10,4]).path.map(p=>p.outlet),[2,10])
 const blocked=illuminate([0,0,4])
 assert.deepEqual(blocked.path.map(p=>p.outlet),[0,0,8])
 assert.equal(blocked.complete,false)
 assert.equal(illuminate(initialSky).complete,false)
 assert.deepEqual(spin([11,1,2],0,1),[0,1,2])
 assert.deepEqual(spin([0,1,2],0,-1),[11,1,2])
 for(const data of [null,{},[],[0,1,2,0],[12,0,0],[-1,1,2],[1.5,1,2],[0,'1',2]])
  assert.equal(validSky(data),false)
})

test('所有 1728 种角度组合都可以按提示通关，且通关路径确实连续',()=>{
 const winners=[]
 for(let a=0;a<divisions;a++)for(let b=0;b<divisions;b++)for(let c=0;c<divisions;c++){
  let q=[a,b,c]
  if(illuminate(q).complete)winners.push(q)
  for(let n=0;n<3*divisions&&!illuminate(q).complete;n++){
   const i=guideSky(q)
   assert.ok([0,1,2].includes(i))
   q=spin(q,i,-1)
  }
  const {path,complete}=illuminate(q)
  assert.ok(complete)
  assert.equal(path[0].inlet,6)
  assert.equal(gates[0].get(path[0].outlet),path[1].inlet)
  assert.equal(gates[1].get(path[1].outlet),path[2].inlet)
  assert.equal(path[2].outlet,0)
 }
 assert.deepEqual(winners,[[0,0,0],[6,0,0]])
})

test('第三关重置后按左一、中二、右三旋转，前两步仍为零，最后一步接通',()=>{
 let q=initialTurns
 const counts=[0,1,1,2,2,2].map(index=>{
  q=turn(q,index)
  return q.filter(angle=>angle===0).length
 })
 assert.deepEqual(counts,[0,0,1,1,1,3])
 assert.ok(connected(q))
})

test('三座弯桥联动，64 种组合都能在九步以内接通',()=>{
 assert.deepEqual(turn(initialTurns,1),[0,3,2])
 assert.deepEqual(turn(initialTurns,0),[2,1,3])
 assert.equal(connected([0,0,0]),true)
 for(const invalid of [null,[],[0,0,4],[0,1,1.5],[0,-1,1],'123'])assert.equal(validTurns(invalid),false)
 for(let i=0;i<64;i++){
  let q=[i%4,(i>>2)%4,i>>4]
  for(let j=0;j<9&&!connected(q);j++){
   q=turn(q,guideTurn(q))
   assert.ok(validTurns(q))
  }
  assert.deepEqual(q,[0,0,0])
 }
 let p=initialTurns,n=0
 while(!connected(p)&&n<10){p=turn(p,guideTurn(p));n++}
 assert.equal(n,6)
})

test('行走路径经过三处转角，始终在桥面宽度内，方向连续',()=>{
 let prev=homeWalk(0)
 for(let i=0;i<=4000;i++){
  const pos=homeWalk(i/4000)
  const k=Math.min(3,Math.floor(i/1000)),a=waypoints[k],b=waypoints[k+1]
  assert.ok(Math.hypot(prev.x-pos.x,prev.z-pos.z)<.007)
  assert.ok(Math.abs(prev.yaw-pos.yaw)<.008)
  assert.ok(Math.abs(k%2?pos.x-a[0]:pos.z-b[1])<.2)
  prev=pos
 }
 assert.deepEqual([prev.x,prev.z].map(x=>+x.toFixed(3)),waypoints.at(-1))
})
