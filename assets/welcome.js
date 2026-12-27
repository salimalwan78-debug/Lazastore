(() => {
  const root = document.getElementById('start')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const A = 'M0 60L21 0L42 60H32L21 27L14 46H26L29 54H11L9 60Z'
  // Independent contours allow each light point to follow its own letter.
  const glyphs = [
    [0,'M0 0V60H29L32 51H10V0Z'],
    [31,A],
    [74,'M0 0H38L14 51H36V60H0L24 9H0Z'],
    [112,A],
    [157,'M34 0H15C-4 0 -6 25 9 32L22 38C30 42 27 51 20 51H0L4 60H21C40 60 43 36 27 29L14 23C6 19 9 9 16 9H34Z'],
    [196,'M0 0H39V9H24V60H14V9H0Z'],
    [238,'M22 0C-8 0 -8 60 22 60C52 60 52 0 22 0ZM22 10C39 10 39 50 22 50C5 50 5 10 22 10Z'],
    [287,'M0 60V0H17C40 0 44 29 26 37L40 60H28L11 31C31 31 31 9 16 9H10V60Z'],
    [330,'M0 0H33V9H10V25H29V34H10V51H33V60H0Z']
  ]
  const spark = 'M0 -14Q1 -1 14 0Q1 1 0 14Q-1 1 -14 0Q-1 -1 0 -14Z'
  root.innerHTML = `<svg viewBox="0 0 363 60">
    <defs>
      <linearGradient id="gold"><stop stop-color="#fff"/><stop offset=".5" stop-color="#ffce91"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <linearGradient id="silk" gradientUnits="userSpaceOnUse" x1="28" x2="335"><stop stop-color="#ffd1b2" stop-opacity="0"/><stop offset=".5" stop-color="#ffddba"/><stop offset="1" stop-color="#ffd1b2" stop-opacity="0"/></linearGradient>
    </defs>
    ${glyphs.map(([x,d])=>`<g transform="translate(${x})"><path d="${d}" fill-rule="evenodd" stroke="#ffdfbc" stroke-width=".85"/><circle r="2" fill="#fff7da" style="filter:drop-shadow(0 0 4px #ffc693)"/></g>`).join('')}
    <path id="glint" d="${spark}" fill="white"/>
    <g id="rule"><path stroke="url(#silk)" stroke-width="1" d="M28 85H335"/><circle cx="181.5" cy="85" r="3" fill="#ffdcba"/></g>
    </svg><div class="motto">نكبر معًا</div><div class="credit">LAZASTORE</div>
    <div id="burst" style="position:absolute;left:50%;top:58%;height:0;width:0">
    <svg viewBox="-15 -15 30 30" style="width:44px"><path d="${spark}" fill="white"/></svg></div>`
  const letters = [...root.querySelectorAll('svg > g:not(#rule)')].map(g=>{
    const [path,point]=g.children
    const length=path.getTotalLength()
    path.style.strokeDasharray=length
    return {path,point,length}
  })
  const dust=Array.from({length:26},(_,i)=>{
    const dot=document.createElement('span')
    dot.className='dust'
    dot.style.cssText='left:'+((i*37)%99)+'%;top:'+((i*61)%100)+'%;width:2px;height:2px'
    root.appendChild(dot)
    return dot
  })
  const clamp=x=>Math.min(1,Math.max(0,x))
  const rule=root.querySelector('#rule'),glint=root.querySelector('#glint')
  const motto=root.querySelector('.motto'),credit=root.querySelector('.credit')
  const burst=root.querySelector('#burst')
  let opened=false
  function draw(t){
    letters.forEach(({path,point,length},i)=>{
      const p=clamp((t-280-i*135)/420)
      const pt=path.getPointAtLength(p*length)
      path.style.strokeDashoffset=(1-p)*length
      path.style.strokeOpacity=clamp(p*12)*(1-clamp((t-2050)/180))
      path.style.fillOpacity=clamp((t-670-i*135)/360)
      path.style.fill=Math.abs(t-2180-i*56)<105?'url(#gold)':'white'
      point.setAttribute('cx',pt.x)
      point.setAttribute('cy',pt.y)
      point.style.opacity=p>0&&p<1?1:0
    })
    dust.forEach((dot,i)=>{
      dot.style.opacity=clamp((t-500)/1100)*(.15+.14*Math.sin(i+t/500))
      dot.style.transform='translateY('+(-t*(i%4+1)/180)+'px)'
    })
    const shine=clamp((t-2550)/620)
    glint.setAttribute('transform',`translate(363 1) rotate(${shine*100}) scale(${Math.sin(Math.PI*shine)})`)
    const line=clamp((t-2300)/620)
    rule.setAttribute('transform',`translate(181.5 85) scale(${line}) translate(-181.5 -85)`)
    motto.style.opacity=credit.style.opacity=clamp((t-2650)/480)
    motto.style.transform='translateY('+8*(1-clamp((t-2650)/480))+'px)'
    const exit=clamp((t-4070)/430)
    burst.style.transform='rotate('+exit*130+'deg) scale('+Math.sin(exit*Math.PI)*1.4+')'
    burst.style.filter='drop-shadow(0 0 10px #ffbc81)'
    if(t>=4400){
      if(!opened){intro();opened=true}
      const r=clamp((t-4400)/620)**2*120
      root.style.webkitMaskImage='radial-gradient(circle farthest-corner at 50% 58%,transparent '+r+'%,black '+(r+6)+'%)'
      root.style.opacity=1-clamp((t-4720)/300)
    }
  }
  const begin=performance.now()
  function animate(now){
    const elapsed=now-begin
    if(elapsed>=(reduced?950:5020)){
      if(!opened)intro()
      root.remove()
      return
    }
    draw(reduced?3500:elapsed)
    requestAnimationFrame(animate)
  }
  draw(reduced?3500:0)
  requestAnimationFrame(animate)
})()
