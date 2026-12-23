function winterWalk(canvas) {
  const ctx = canvas.getContext('2d')
  const scene = canvas.parentElement.querySelector('.walk-scene')
  const portrait = matchMedia('(max-aspect-ratio: 2/3)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width, height, house, stars, snow, lights, frame, litAt
  let last = 0
  const rand = () => Math.random()
  const scatter = (count, create) => Array.from({length:count}, create)

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.65)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    const rect = scene.getBoundingClientRect()
    const point = (x,y) => [rect.left + x * rect.width, rect.top + y * rect.height]
    house = portrait.matches ? point(.642,.76) : point(.617,.795)
    lights = (portrait.matches
      ? [[.2,.84],[.56,.82],[.64,.695],[.8,.756],[.57,.762]]
      : [[.328,.89],[.386,.858],[.55,.878],[.595,.715],[.684,.788],[.57,.79]]
    ).map(([x,y]) => point(x,y))
    const count = Math.min(200, Math.ceil(width*height/5200))
    stars = scatter(count*2, () => ({
      x:rand()*width, y:rand()*height*.69, phase:rand()*6.28,
      r:.28+rand()**4*1.1, gold:rand()<.33
    }))
    snow = scatter(count, () => {
      const depth = rand()**3
      return {x:rand()*width, y:rand()*height, r:.48+depth*1.7,
              speed:10+depth*31, phase:rand()*6.28}
    })
    if (reduced.matches) draw(performance.now())
  }

  function glow(x,y,r,a) {
    const light = ctx.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,'rgba(255,210,125,'+a+')')
    light.addColorStop(1,'rgba(255,135,32,0)')
    ctx.fillStyle = light
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }

  function draw(now) {
    const t = now/1000
    const dt = Math.min(.07,(now-last)/1000)
    last = now
    const warmth = litAt == null ? 0 : Math.min(1,(now-litAt)/1150)
    ctx.clearRect(0,0,width,height)
    ctx.globalCompositeOperation = 'lighter'
    for (const [i,[x,y]] of lights.entries()) {
      glow(x,y,height*(.028+.038*warmth),.15+.04*Math.sin(2*t+i)+warmth*.13)
    }
    glow(...house,height*(.14+.14*warmth),.05+.15*warmth)
    for (const s of stars) {
      const nearText = Math.abs(s.x-width/2)<Math.min(285,width*.47) && s.y>height*.085 && s.y<height*.55
      if (nearText && s.r>.8) continue
      const pulse = .55 + .35*Math.sin(s.phase+t*1.4)
      ctx.globalAlpha = pulse*(nearText ? .25 : s.r>.97 ? .88 : .56)
      ctx.fillStyle = s.gold ? '#ffdc90' : '#c2dbff'
      ctx.beginPath()
      ctx.arc(s.x,s.y,s.r,0,Math.PI*2)
      ctx.fill()
      if (s.r>1.24) {
        const ray = s.r*4*pulse
        ctx.fillRect(s.x-.35,s.y-ray,.7,2*ray)
        ctx.fillRect(s.x-ray,s.y-.35,2*ray,.7)
        glow(s.x,s.y,ray*2,.4)
      }
    }
    ctx.fillStyle = '#e2eeff'
    for (const flake of snow) {
      flake.y += dt*flake.speed
      if (flake.y>height+4) flake.y=-4
      const x = flake.x+12*Math.sin(t*.52+flake.phase)
      const nearText = Math.abs(x-width/2)<Math.min(285,width*.47) && flake.y<height*.54
      ctx.globalAlpha = (.43+.18*Math.cos(t+flake.phase))*(nearText ? .32 : 1)
      ctx.beginPath()
      ctx.arc(x,flake.y,flake.r,0,Math.PI*2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  function animate(now) {
    if (reduced.matches) return
    if (now-last>=30) draw(now)
    frame = requestAnimationFrame(animate)
  }
  function start() {
    cancelAnimationFrame(frame)
    draw(performance.now())
    if (!reduced.matches) frame = requestAnimationFrame(animate)
  }
  resize()
  start()
  window.addEventListener('resize',resize)
  reduced.addEventListener('change',start)
  return {
    light() {
      litAt = performance.now()
      if (reduced.matches) draw(litAt+1150)
    },
    stop() {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      reduced.removeEventListener('change',start)
    }
  }
}
