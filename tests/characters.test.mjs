import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function inspect(level){
 const bytes=readFileSync(new URL('../encounter/models/'+level+'.glb',import.meta.url))
 assert.equal(bytes.toString('ascii',0,4),'glTF')
 assert.equal(bytes.readUInt32LE(4),2)
 assert.equal(bytes.readUInt32LE(8),bytes.length)
 assert.equal(bytes.toString('ascii',16,20),'JSON')
 const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 const names=gltf.nodes.map(node=>node.name)
 const joints=new Set(gltf.skins.flatMap(s=>s.joints.map(i=>names[i])))
 const triangles=gltf.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+gltf.accessors[p.indices].count/3,0)
 return {bytes:bytes.length,gltf,joints,names,triangles}
}

const stage=inspect('stage'),portrait=inspect('portrait')

test('两档模型的骨骼和围巾、鼻尖定位点使用同一套静止姿势',()=>{
 assert.deepEqual(stage.joints,portrait.joints)
 const required=['Skull','Spine','Thorax','Knot','Plume','Petal']
 for(const side of ['L','R']){
  for(const name of ['Front','Rear','PawFront','PawRear','Ear','Eye','Upper','UpperTip','Lower','LowerTip','Feeler','Dew','Tarsus'])
   required.push(name+side)
  for(let i=0;i<4;i++)required.push('Weave'+side+i)
 }
 for(const name of required){
  assert.ok(stage.joints.has(name),name)
  const rest=[stage,portrait].map(({gltf,names})=>gltf.nodes[names.indexOf(name)])
  for(const key of ['translation','rotation','scale'])assert.deepEqual(rest[0][key],rest[1][key])
 }
})
test('雪蝶的星光触角跟随头部，水滴跟随后翅，水晶翼有独立的纹理坐标',()=>{
 for(const {gltf,names} of [stage,portrait]){
  const parent=(a,b)=>assert.ok(gltf.nodes[names.indexOf(a)].children.includes(names.indexOf(b)),a+' → '+b)
  for(const side of ['L','R']){
   parent('Petal','Feeler'+side)
   parent('LowerTip'+side,'Dew'+side)
   parent('Thorax','Tarsus'+side)
  }
  for(const part of ['Apricot','Toffee','Silk','Frost','Spark','Crystal','Filigree'])
   assert.ok(names.includes('Butterfly_'+part),part)
  const silk=gltf.nodes[names.indexOf('Butterfly_Silk')]
  assert.ok('TEXCOORD_0' in gltf.meshes[silk.mesh].primitives[0].attributes)
 }
 assert.ok(!stage.names.includes('Butterfly_PeachFuzz'))
 assert.ok(portrait.names.includes('Butterfly_PeachFuzz'))
})
test('GLB 自包含，所有蒙皮使用场景根坐标',()=>{
 for(const {gltf,names} of [stage,portrait]){
  for(const name of ['Husky','Butterfly','Husky_Nordic','Butterfly_Silk'])assert.ok(names.includes(name))
  assert.ok(gltf.extensionsRequired.includes('EXT_meshopt_compression'))
  for(const item of [...gltf.buffers,...gltf.images])assert.equal(item.uri,undefined)
  for(const [id,node] of gltf.nodes.entries()){
   if(node.mesh==null)continue
   assert.ok(gltf.scenes[gltf.scene].nodes.includes(id))
   assert.ok(gltf.skins[node.skin])
   for(const part of gltf.meshes[node.mesh].primitives){
    for(const key of ['POSITION','NORMAL','JOINTS_0','WEIGHTS_0'])assert.ok(key in part.attributes)
   }
  }
 }
})
test('精细毛发仅在特写版加载，远景版更轻',()=>{
 assert.ok(!stage.names.includes('Husky_Fluff'))
 assert.ok(portrait.names.includes('Husky_Fluff'))
 assert.ok(stage.bytes<portrait.bytes)
 assert.ok(stage.triangles<portrait.triangles)
})
