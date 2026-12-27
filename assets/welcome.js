(() => {
  const root = document.getElementById('start')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const A = 'M0 60L21 0L42 60H32L21 27L14 46H26L29 54H11L9 60Z'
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
  const petals = Array.from({length:8},(_,i)=>i*45)
  root.innerHTML = `<svg viewBox="0 0 363 60" aria-hidden="true">
    <defs>
      <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#b3774d"/><stop offset=".42" stop-color="#fff6cb"/>
        <stop offset=".7" stop-color="#ce935c"/><stop offset="1" stop-color="#ffe9bd"/>
      </linearGradient>
      <linearGradient id="gleam" gradientUnits="userSpaceOnUse" x1="-65" x2="65" y2="35">
        <stop stop-color="#fff4eb"/><stop offset=".35" stop-color="#edbb82"/>
        <stop offset=".54" stop-color="#fffde0"/><stop offset="1" stop-color="#fff4eb"/>
      </linearGradient>
    </defs>
    <g transform="translate(181.5 -70)">
      <g id="flower" stroke="url(#metal)" stroke-width="1.8">
        ${petals.map(a=>`<path transform="rotate(${a})" d="M0 0 Q-25 -23 0 -49 Q25 -23 0 0Z" fill="#ffc58b" fill-opacity=".055"/>`).join('')}
      </g>
      <path id="stone" fill="url(#metal)" d="M0 -17Q2 -2 17 0Q2 2 0 17Q-2 2 -17 0Q-2 -2 0 -17"/>
    </g>
    <g id="word" fill-rule="evenodd">
      ${glyphs.map(([x,d])=>`<g transform="translate(${x})"><path d="${d}" fill="url(#gleam)"/></g>`).join('')}
    </g>
    <path id="ornament" fill="#eac08f" d="M45 92L165 91V93ZM318 92L198 91V93ZM175 92L181.5 87L188 92L181.5 97Z"/>
  </svg><div class="motto">صُنعَ ليُكمل أناقَتكِ</div>`
  const find=s=>root.querySelector(s)
  const flower=find('#flower'),stone=find('#stone'),gleam=find('#gleam')
  const letters=[...root.querySelectorAll('#word path')]
  const motto=find('.motto'),ornament=find('#ornament')
  const dust=Array.from({length:32},(_,i)=>{
    const dot=document.createElement('span')
    dot.className='dust'
    dot.style.cssText='left:'+((i*37)%99)+'%;top:'+((i*61)%100)+'%;width:2px;height:2px'
    root.appendChild(dot)
    return dot
  })
  const clamp=x=>Math.min(1,Math.max(0,x))
  const ease=x=>1-(1-clamp(x))**3
  let opened=false
  function draw(t){
    const bloom=ease(t/1700)
    flower.setAttribute('transform',`translate(0 ${100*(1-bloom)}) rotate(${-100*(1-bloom)+t*.003}) scale(${bloom*(1.65-.65*bloom)})`)
    flower.style.opacity=clamp(t/380)
    stone.setAttribute('transform',`scale(${ease((t-950)/600)*(1+.1*Math.sin(t/210))})`)
    letters.forEach((path,i)=>{
      const side=i-4
      const p=ease((t-780-Math.abs(side)*120)/950)
      path.style.opacity=p
      path.setAttribute('transform',`translate(${side*(1-p)*14} ${(1-p)*38}) rotate(${side*(1-p)*6} 18 30)`)
    })
    gleam.setAttribute('gradientTransform','translate('+(-120+590*clamp((t-1950)/1250))+')')
    ornament.setAttribute('transform',`translate(181.5 92) scale(${ease((t-1600)/900)}) translate(-181.5 -92)`)
    const reveal=ease((t-1920)/900)
    motto.style.opacity=reveal
    motto.style.transform='translateY('+14*(1-reveal)+'px)'
    dust.forEach((dot,i)=>{
      dot.style.opacity=bloom*(.18+.15*Math.sin(i+t/550))
      dot.style.transform='translateY('+(-t*(i%4+1)/210)+'px)'
    })
    if(t>=4000){
      if(!opened){intro();opened=true}
      const fade=clamp((t-4000)/800)
      root.style.opacity=1-fade*fade*(3-2*fade)
      root.style.transform='scale('+(1+.12*fade*fade)+')'
    }
  }
  const begin=performance.now()
  function animate(now){
    const elapsed=now-begin
    if(elapsed>=(reduced?1400:4800)){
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
