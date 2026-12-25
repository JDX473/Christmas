// Run after build.py, with the path to the offline node_modules directory.
import {createRequire} from 'node:module'
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const modules=resolve(process.argv[2])
const require=createRequire(join(modules,'../package.json'))
const {build}=require('esbuild')
const {NodeIO}=require('@gltf-transform/core')
const {ALL_EXTENSIONS}=require('@gltf-transform/extensions')
const {dedup,meshopt,weld}=require('@gltf-transform/functions')
const {MeshoptEncoder,MeshoptDecoder}=require('meshoptimizer')
const validator=require('gltf-validator')
const dir=fileURLToPath(new URL('../../encounter/models/',import.meta.url))
await mkdir(dir,{recursive:true})
const loader=join(modules,'three/examples/jsm/loaders/GLTFLoader.js')
await build({
 stdin:{contents:`import {GLTFLoader} from './three/examples/jsm/loaders/GLTFLoader.js'
 import {MeshoptDecoder} from './meshoptimizer/meshopt_decoder.module.js'
 export const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)`,resolveDir:modules},
 plugins:[{name:'use-existing-three',setup(build){
  build.onResolve({filter:/^three$/},()=>({namespace:'three',path:'global'}))
  build.onLoad({filter:/.*/,namespace:'three'},async()=>{
   const names=new Set()
   for(const file of [loader,join(modules,'three/examples/jsm/utils/BufferGeometryUtils.js')]){
    const imports=(await readFile(file,'utf8')).match(/import\s*\{([^}]+)\}\s*from 'three'/)[1]
    for(const n of imports.split(',').map(s=>s.trim()).filter(Boolean))names.add(n)
   }
   return {contents:'export const {'+[...names].join(',')+'}=globalThis.THREE'}
  })
 }}],
 bundle:true,format:'esm',minify:true,outfile:join(dir,'loader.js')
})
await copyFile(join(modules,'meshoptimizer/LICENSE.md'),join(dir,'meshoptimizer-LICENSE.md'))
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for(const key of ['stage','portrait']){
 const doc=await io.read(resolve(process.argv[3],key+'.glb'))
 // Skin matrices are in scene space. Keep meshes at the scene root in glTF.
 const scene=doc.getRoot().getDefaultScene()
 for(const group of scene.listChildren())for(const child of group.listChildren()){
  if(child.getSkin()){
   group.removeChild(child)
   scene.addChild(child)
  }
 }
 await doc.transform(dedup(),weld(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeTexcoord:12}))
 const buf=await io.writeBinary(doc)
 const unpacked=await io.readBinary(buf)
 for(const ext of unpacked.getRoot().listExtensionsUsed())if(ext.extensionName==='EXT_meshopt_compression')ext.dispose()
 const stats=await validator.validateBytes(await io.writeBinary(unpacked))
 const info=stats.info
 console.log(key,buf.length,'bytes',info.totalTriangleCount,'triangles',info.drawCallCount,'draw calls',stats.issues.numErrors,'errors',stats.issues.numWarnings,'warnings')
 if(stats.issues.numErrors||stats.issues.numWarnings)console.log(stats.issues.messages.filter(m=>m.severity<2).slice(0,3))
 if(stats.issues.numErrors)throw Error('Invalid model')
 await writeFile(join(dir,key+'.glb'),buf)
}
