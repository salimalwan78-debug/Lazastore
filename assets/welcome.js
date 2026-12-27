(() => {
  const root = document.getElementById('start')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // The first contour is the launcher icon's L translated by (-28,-21).
  const A = 'M0 53V50H4L21 0H25L43 50H47V53H27V50H33L28 36H12L8 50H14V53ZM14 32H27L20 13Z'
  const glyphs = [
    [0,'M6 49V3H4V0H20V3H15V48H27Q34 48 37 37H40L38 53H0V49Z'],
    [43,A],
    [94,'M1 0H39V3L11 49H24Q34 49 36 36H39L38 53H0V50L28 4H16Q6 4 4 16H1Z'],
    [136,A],
    [187,'M33 0V16H30C25 -2 8 1 8 11C8 23 36 21 36 39C36 51 23 58 6 51L4 54H1V36H4C8 55 29 54 29 42C29 30 1 31 1 14C1 2 13 -4 28 3L30 0Z'],
    [228,'M1 0H44L45 15H42Q40 4 31 4H27V50H34V53H11V50H18V4H14Q5 4 3 15H0Z'],
    [278,'M24 -1C56 -1 56 54 24 54C-8 54 -8 -1 24 -1ZM24 3C5 3 5 50 24 50C43 50 43 3 24 3Z'],
    [332,'M0 0H23C48 0 49 25 28 28L43 50H47V53H33L18 29H15V50H21V53H0V50H6V3H0ZM15 4V25H20C36 25 36 4 20 4Z'],
    [383,'M0 0H38L39 14H36Q34 4 25 4H15V24H20Q27 24 27 16H30V36H27Q27 28 20 28H15V49H26Q35 49 38 37H41L39 53H0V50H6V3H0Z']
  ]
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
    <g transform="translate(181.5 -55)">
      <g id="lotus" stroke="url(#metal)" stroke-width="2" stroke-linejoin="round">
        ${[-1,1].map(sign=>`<g transform="scale(${sign} 1)">
          <path fill="#a35d57" d="M0 21Q19 -4 64 0Q39 29 0 21Z"/>
          <path fill="#803949" d="M0 21Q3 -13 43 -31Q43 9 0 21Z"/>
          <path fill="none" d="M0 27Q19 34 42 21"/>
        </g>`).join('')}
        <path fill="#69233a" d="M0 21Q-32 -5 0 -49Q32 -5 0 21Z"/>
        <path fill="url(#metal)" stroke="none" d="M0 14Q-12 -1 0 -24Q12 -1 0 14Z"/>
        <circle cy="-61" r="3" fill="#ffe0a8"/>
      </g>
    </g>
    <g transform="translate(0 7) scale(.855)">
      <g id="word" fill-rule="evenodd" stroke="#e8ab68" stroke-width="1.45" stroke-linejoin="round">
        ${glyphs.map(([x,d],i)=>`<g transform="translate(${x})">
          <clipPath id="ink${i}"><rect x="-2" y="-2" width="54" height="58"/></clipPath>
          <path d="${d}" clip-path="url(#ink${i})" stroke="none" fill="url(#gleam)"/>
          ${d.split(/(?=M)/).map(part=>`<path class="trace" d="${part}"/>`).join('')}
          <circle r="2.4" fill="#fffbe0" stroke="none" style="filter:drop-shadow(0 0 4px #ffd694) drop-shadow(0 0 7px #ffbe83)"/>
        </g>`).join('')}
      </g>
      <g transform="translate(422 0)">
        <path id="star" fill="#fffbe5" style="filter:drop-shadow(0 0 5px #ffda87) drop-shadow(0 0 11px #ffab65)" d="M0 -30Q2 -3 24 0Q2 3 0 30Q-2 3 -24 0Q-2 -3 0 -30Z"/>
      </g>
    </g>
    <path id="ornament" fill="#eac08f" d="M45 92L165 91V93ZM318 92L198 91V93ZM175 92L181.5 87L188 92L181.5 97Z"/>
  </svg><div class="motto">صُنعَ ليُكمل أناقَتكِ</div>`
  const find=s=>root.querySelector(s)
  const lotus=find('#lotus'),star=find('#star'),gleam=find('#gleam')
  // Trace the outside and inner contours in sequence, with a single moving tip.
  const letters=[...root.querySelectorAll('#word > g')].map(group=>{
    let length=0
    const contours=[...group.querySelectorAll('.trace')].map(path=>{
      const size=path.getTotalLength(),start=length
      path.style.strokeDasharray=size+' '+size
      length+=size
      return {path,size,start}
    })
    return {contours,length,tip:group.querySelector('circle'),ink:group.querySelector('rect')}
  })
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
    const bloom=ease(t/1150)
    lotus.setAttribute('transform',`translate(0 ${24*(1-bloom)}) scale(${bloom*bloom} ${bloom})`)
    lotus.style.opacity=bloom
    letters.forEach(({contours,length,tip,ink},i)=>{
      const age=t-480-i*157
      const distance=length*clamp(age/370)
      tip.style.opacity=clamp((age+75)/75)*clamp((390-age)/60)
      for(const {path,size,start} of contours){
        const travel=Math.max(0,Math.min(size,distance-start))
        path.style.strokeDashoffset=size-travel
        if(distance>=start && distance<=start+size){
          const point=path.getPointAtLength(travel)
          tip.setAttribute('cx',point.x)
          tip.setAttribute('cy',point.y)
        }
      }
      const fill=clamp((age-320)/365)
      ink.setAttribute('y',56-58*fill)
    })
    const pulse=clamp((t-2540)/1010)
    star.setAttribute('transform',`rotate(${90*pulse}) scale(${Math.sin(Math.PI*pulse)**2})`)
    gleam.setAttribute('gradientTransform','translate('+(-120+590*clamp((t-2370)/650))+')')
    ornament.setAttribute('transform',`translate(181.5 92) scale(${ease((t-2100)/700)}) translate(-181.5 -92)`)
    const reveal=ease((t-2300)/800)
    motto.style.opacity=reveal
    motto.style.transform='translateY('+14*(1-reveal)+'px)'
    dust.forEach((dot,i)=>{
      dot.style.opacity=bloom*(.18+.15*Math.sin(i+t/550))
      dot.style.transform='translateY('+(-t*(i%4+1)/210)+'px)'
    })
    if(t>=5400){
      if(!opened){intro();opened=true}
      const fade=clamp((t-5400)/800)
      root.style.opacity=1-fade*fade*(3-2*fade)
      root.style.transform='scale('+(1+.12*fade*fade)+')'
    }
  }
  // A single local track keeps the star shimmer aligned even on slower devices.
  const sound=new Audio("welcome.m4a")
  function stopSound(){ sound.pause() }
  function onVisibility(){ if(document.hidden)stopSound() }
  document.addEventListener("visibilitychange",onVisibility)
  if(!document.hidden){
    if(reduced) sound.currentTime=2.45
    sound.play().catch(()=>{})
  }
  const begin=performance.now()
  function animate(now){
    const elapsed=now-begin
    if(elapsed>=(reduced?3750:6200)){
      if(!opened)intro()
      stopSound()
      document.removeEventListener("visibilitychange",onVisibility)
      root.remove()
      return
    }
    draw(reduced?3500:elapsed)
    requestAnimationFrame(animate)
  }
  draw(reduced?3500:0)
  requestAnimationFrame(animate)
})()
