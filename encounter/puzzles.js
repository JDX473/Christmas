// Twelve positions measured counterclockwise from three o'clock. Each
// constellation is a separate wire joining two stars on the rim.
export const divisions=12,step=Math.PI*2/divisions,radius=2.18
export const centers=[[-1.5*radius,-.69,1.31],[0,Math.sqrt(3)*radius/2-.69,2.58],[1.5*radius,-.69,3.85]]
export const patterns=[[[6,0],[1,5]],[[8,0],[3,5]],[[0,4],[7,10]]]
export const initialSky=[5,10,4]
export const wrap=n=>(n%divisions+divisions)%divisions
export const validSky=q=>Array.isArray(q)&&q.length===3&&q.every(n=>Number.isInteger(n)&&n>=0&&n<divisions)
export const spin=(q,index,delta)=>q.map((n,i)=>i===index?wrap(n+delta):n)
export function projected(i,slot){
 const [x,y]=centers[i]
 return [x+radius*Math.cos(slot*step),y+radius*Math.sin(slot*step)]
}
// The rings are on different depth planes. Only projected intersections
// carry light between them, never two lines crossing inside a ring.
export const gates=centers.slice(1).map((_,i)=>{
 const targets=new Map()
 for(let a=0;a<divisions;a++)for(let b=0;b<divisions;b++){
  const [x,y]=projected(i,a),[u,v]=projected(i+1,b)
  if(Math.hypot(x-u,y-v)<1e-6)targets.set(a,b)
 }
 return targets
})
export function illuminate(q){
 let inlet=6
 const path=[]
 for(let i=0;i<3;i++){
  const local=wrap(inlet-q[i])
  const wire=patterns[i].findIndex(pair=>pair.includes(local))
  if(wire<0)break
  const [a,b]=patterns[i][wire]
  const outlet=wrap((a===local?b:a)+q[i])
  path.push({wire,inlet,outlet,reverse:b===local})
  if(i===2)return {path,complete:outlet===0}
  inlet=gates[i].get(outlet)
  if(inlet===undefined)break
 }
 return {path,complete:false}
}

// Work backwards from the butterfly, keeping every viable orientation.
// Hints only consider a whole route, including the exit of the last dial.
function routes(i,outlet){
 const all=[]
 for(const pair of patterns[i])for(const port of pair){
  const orientation=wrap(outlet-port)
  const inlet=wrap(pair[0]+pair[1]-port+orientation)
  if(i===0){
   if(inlet===6)all.push([orientation])
   continue
  }
  for(const [left,right] of gates[i-1])if(right===inlet){
   for(const prefix of routes(i-1,left))all.push([...prefix,orientation])
  }
 }
 return all
}
const solutions=routes(2,0)
export function guideSky(q){
 // Tap rotates clockwise. Dragging also allows the shorter reverse move.
 let best=Infinity,index
 for(const solution of solutions){
  const moves=q.map((n,i)=>wrap(n-solution[i]))
  const cost=moves.reduce((a,b)=>a+b,0)
  if(cost<best){best=cost;index=moves.findIndex(n=>n!==0)}
 }
 return index
}

// Quarter turns relative to the connected orientation. Meshed gears drive
// adjacent elbows in reverse. All 64 configurations are reachable.
export const initialTurns=[1,2,3]
export const validTurns=q=>Array.isArray(q)&&q.length===3&&q.every(n=>Number.isInteger(n)&&n>=0&&n<4)
export const connected=q=>q.every(n=>n===0)
export const drive=(source,index)=>source===index?1:Math.abs(source-index)===1?-1:0
export const turn=(q,id)=>q.map((n,i)=>(n+drive(id,i)+4)%4)
export function guideTurn(q){
 const queue=[{q}],seen=new Set([q.join()])
 for(const item of queue){
  if(connected(item.q))return item.first
  for(let i=0;i<3;i++){
   const next=turn(item.q,i),key=next.join()
   if(seen.has(key))continue
   seen.add(key);queue.push({q:next,first:item.first??i})
  }
 }
}
export const corners=[[-2,16],[-2,10],[4,10]]
export const waypoints=[[-7.7,16],...corners,[4,4.3]]
export function homeWalk(f){
 // Smooth the turns within the width of the stone landing.
 const t=f*4,i=Math.min(3,Math.floor(t)),a=waypoints[i],b=waypoints[i+1]
 let x=a[0]+(b[0]-a[0])*(t-i),z=a[1]+(b[1]-a[1])*(t-i)
 let yaw=(i%2)*Math.PI/2
 const k=Math.round(t),r=.118
 if(k>0&&k<4&&Math.abs(t-k)<r){
  const u=(t-k+r)/(2*r),p=waypoints[k],before=waypoints[k-1],after=waypoints[k+1]
  const coord=j=>p[j]+r*((1-u)**2*(before[j]-p[j])+u*u*(after[j]-p[j]))
  x=coord(0);z=coord(1)
  yaw=Math.PI/2*(k%2?u:1-u)
 }
 return {x,z,yaw}
}
