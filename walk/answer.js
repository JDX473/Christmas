;(()=>{
  const walk=document.getElementById('walk')
  const form=document.getElementById('walk-form')
  const input=document.getElementById('walk-answer')
  const message=document.getElementById('walk-message')
  const submit=form.querySelector('button')
  const invitation=document.getElementById('invitation')
  invitation.inert=true
  if(location.hash)history.replaceState(null,'',location.pathname)
  const night=winterWalk(document.getElementById('winter-night'))
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function load(src) {
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.onload=resolve
      script.onerror=reject
      script.src=src
      document.body.appendChild(script)
    })
  }
  let busy=false,locked=false
  function cooldown(seconds){
    locked=true
    const until=Date.now()+seconds*1000
    function tick(){
      const left=Math.ceil((until-Date.now())/1000)
      if(left>0){
        message.textContent='歇一歇，'+left+' 秒后再试试吧。'
        setTimeout(tick,1000)
      }else{
        locked=submit.disabled=false
        message.textContent=''
      }
    }
    tick()
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    if(busy||locked)return
    if(!input.value.trim()){input.focus();return}
    busy=submit.disabled=true
    input.readOnly=true
    message.textContent='等一等，雪还在下…'
    try {
      const response=await fetch('/api/walk',{
        method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({answer:input.value}),signal:AbortSignal.timeout(15000)
      })
      if(response.status===429){
        cooldown(Number(response.headers.get('Retry-After'))||60)
        return
      }
      if(response.status===403){
        message.textContent='再想一想，宝宝。'
        return
      }
      if(!response.ok)throw Error()
      const {key}=await response.json()
      const raw=Uint8Array.from(atob(key),ch=>ch.charCodeAt(0))
      const secret=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
      const res=await fetch('home.bin',{signal:AbortSignal.timeout(45000)})
      if(!res.ok)throw Error()
      const blob=new Uint8Array(await res.arrayBuffer())
      const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.subarray(0,12)},secret,blob.subarray(12))
      window.giftBook=JSON.parse(new TextDecoder().decode(bytes))
      await load('memories.js')
      await load('app.js')
      if(typeof stage==='undefined')throw Error()
      input.blur()
      night.light()
      walk.querySelector('.walk-welcome').textContent='宝宝，我们回家吧。'
      walk.classList.add('lit')
      const instant=matchMedia('(prefers-reduced-motion: reduce)').matches
      await pause(instant?900:2150)
      walk.classList.add('leaving')
      await pause(instant?0:1150)
      night.stop()
      walk.remove()
      invitation.inert=false
    } catch {
      if(window.giftBook){
        message.textContent='礼物加载中断，请刷新页面再试。'
        return
      }
      message.textContent='网络有点慢，再试一次吧。'
    } finally {
      if(!window.giftBook){
        submit.disabled=locked
        busy=input.readOnly=false
      }
    }
  })
})()
