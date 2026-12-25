import test from 'node:test'
import assert from 'node:assert/strict'
import { slot, pairs, pads, joined, project, walk, nextAction } from '../encounter/route.js'
import { chapterEnding } from '../encounter/chapters.js'

test('关底按顺序进入下一章，仅第三章返回圣诞树，重玩第一章仍进入第二章',()=>{
 const first={action:'next',label:'前往第二章 · 星夜天文台',next:2}
 assert.deepEqual(chapterEnding(1),first)
 assert.deepEqual(chapterEnding(2),{action:'next',label:'前往第三章 · 落日归途',next:3})
 assert.deepEqual(chapterEnding(3),{action:'return',label:'回到圣诞树',next:null})
 assert.deepEqual(chapterEnding(1),first)
})

const distance = (a,b) => Math.hypot(...a.map((x,i) => x-b[i]))

for (const [part,angle,from,to] of [
  ['snow', -slot, 'start', 'plate'],
  ['bridge', 0, 'plate', 'right'],
  ['wing', slot, 'right', 'home']
]) {
  test(part + ' 过桥起点、终点和画面中的脚步连续', () => {
    assert.ok(distance(walk(part,0), pads[from]) < 1e-8)
    assert.ok(distance(walk(part,1), pads[to]) < 1e-8)
    let last = project(pads[from],angle)
    for(let i=1;i<=1000;i++){
      const current = project(walk(part,i/1000),angle)
      assert.ok(distance(last,current)<.01)
      last = current
    }
  })
  if(part==='bridge')continue
  test(part + ' 只有指定视角能把整条断边对齐', () => {
    for (const offset of [-.85,0,.85]) {
      const seam = pairs[part].map(([x,y,z]) => [x,y,z+offset])
      assert.ok(distance(...seam)>2)
      for (const view of [-slot,0,slot,angle*.99])
        assert.equal(joined(seam,view), view===angle)
    }
  })
}

test('左边拼雪花，踩踏板后才能转桥，右边拼蝶翼', () => {
  for (const view of [-slot,0,slot]) {
    assert.equal(nextAction(0,view), view===-slot?'plate':'left')
    assert.equal(nextAction(1,view), 'handle')
    assert.equal(nextAction(2,view), 'rightPad')
    assert.equal(nextAction(3,view), view===slot?'home':'right')
    assert.equal(nextAction(4,view), 'door')
  }
})
