export const tilt=Math.atan(Math.SQRT1_2),slot=Math.PI/4
export const pairs={snow:[[-6,2,2],[-4,0,0]],wing:[[4,0,0],[6,2,2]]}
export const pads={start:[-7.72,2,2],plate:[-2.37,1,0],right:[3.68,0,0],home:[7.48,2,2]}
export function project([x,y,z],yaw){
 return [x*Math.cos(yaw)-z*Math.sin(yaw),
  y*Math.cos(tilt)-(x*Math.sin(yaw)+z*Math.cos(yaw))*Math.sin(tilt)]
}
export function joined(pair,yaw){
 const [a,b]=pair.map(v=>project(v,yaw))
 return Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6
}
// A switch between floors happens only on a seam, where both projections coincide.
export function walk(part,t){
 if(part==='bridge'){
  const x=-2.37+6.05*t
  return [x,height(x),0]
 }
 if(part==='snow'){
  const d=3.35*t
  if(d<1.72)return [-7.72+d,2,2]
  const x=-4+d-1.72
  return [x,height(x),0]
 }
 const d=1.8*t
 return d<.32?[3.68+d,0,0]:[6+d-.32,2,2]
}
function height(x){
 return Math.max(0,Math.min(1,(3.49-Math.abs(x))/.88))
}
export function nextAction(phase,yaw){
 if(phase===0)return joined(pairs.snow,yaw)?'plate':'left'
 if(phase===1)return 'handle'
 if(phase===2)return 'rightPad'
 if(phase===3)return joined(pairs.wing,yaw)?'home':'right'
 return 'door'
}
