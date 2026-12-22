function asteroidSeconds(hits){
 return Math.max(1,20-Math.floor(hits/20))
}

function asteroidMenu(s){
 return `<article class="tile"><i>☄️</i><b>Asteroïden Verdediging</b>
  <p>Tik op de juiste plek om de kaart te verdedigen.</p>
  Highscore · ${scores[s.id+'space']??'–'} punten
  <div style="display:grid;margin-top:18px">${btn('Spelen','startAsteroids()','primary spaceStart')}</div></article>`
}

async function startAsteroids(){
 const topo=set, player=user, key=topo.id+'space'
 main.innerHTML=`<section class="orbit">
  <div class="sky"></div>
  <div class="hud"><div>Score <strong></strong><meter min="0" max="10" aria-label="Combo tot volgend leven"></meter><span></span></div>
  <div class="hint"></div><div><b></b><div class="rank"></div></div></div>
  <div class="field">${chart(topo)}<canvas></canvas><div class="turret"><i></i></div></div>
  <button class="exitSpace">← Niveaus</button>
  <button class="spaceHint" disabled>Hint</button>
 </section>`
 const root=$('.orbit'), field=root.querySelector('.field'), map=field.querySelector('.map')
 const canvas=field.querySelector('canvas'), ctx=canvas.getContext('2d'), gun=field.querySelector('.turret')
 const find=s=>root.querySelector(s)
 find('.exitSpace').onclick=()=>choose(sets.indexOf(topo))
 find('.hint').textContent='Kaart laden…'
 try{await map.querySelector('img').decode()}catch{
  find('.hint').textContent='Kaart niet geladen. Probeer opnieuw.'
  return
 }
 if(!root.isConnected)return
 const pending=shuffle(topo.items), active=[], effects=[]
 let score=0, combo=0, lives=3, mistakes=0, hits=0, delay=0, ended=false
 const rank=()=>1+Math.min(5,Math.floor(score/600))
 const pins=topo.items.map(item=>{
  const anchor=document.createElement('i'), button=document.createElement('button')
  anchor.style.cssText=`position:absolute;left:${100*item.x}%;top:${100*item.y}%`
  map.append(anchor)
  button.className='targetPin'
  button.textContent=item.code
  button.onclick=()=>shoot(button,item)
  field.append(button)
  return {anchor,button,item}
 })
 let w,h,origin
 function center(node){
  const r=node.getBoundingClientRect()
  return {x:r.left+r.width/2-origin.left,y:r.top+r.height/2-origin.top}
 }
 function layout(){
  origin=field.getBoundingClientRect()
  w=origin.width;h=origin.height
  const ratio=map.firstChild.naturalWidth/map.firstChild.naturalHeight
  const height=Math.min(h*.98, w*.91/ratio/(1+w*.00033/ratio),820)
  map.style.width=height*ratio+'px'
  map.style.height=height+'px'
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=w*scale;canvas.height=h*scale
  ctx.setTransform(scale,0,0,scale,0,0)
  const size=Math.max(24,Math.min(38,w*.047,h*.07))
  field.style.setProperty('--pin',size+'px')
  const placed=[]
  for(const pin of pins){
   const a=center(pin.anchor)
   // Zoek bij dicht bij elkaar liggende punten de dichtstbijzijnde vrije plek.
   let x,y
   for(let i=0;i<1800;i++){
    const radius=4*Math.sqrt(i)
    x=Math.max(size/2,Math.min(w-size/2,a.x+radius*Math.cos(i*2.4)))
    y=Math.max(size/2,Math.min(h-size/2,a.y+radius*Math.sin(i*2.4)))
    if(placed.every(p=>Math.hypot(x-p.x,y-p.y)>=size+2))break
   }
   placed.push({x,y})
   pin.button.style.left=x+'px';pin.button.style.top=y+'px'
   pin.point=center(pin.button)
  }
 }
 layout()
 const observer=new ResizeObserver(layout)
 observer.observe(field)
 const hintButton=find('.spaceHint')
 hintButton.onclick=()=>{
  if(ended||!active.length)return
  active[0].hinted=true
  hud()
 }
 function hud(){
  const target=active[0]
  hintButton.disabled=!lives||!target||target.hinted
  const highlighted=lives&&target?.hinted ? target.pin : null
  for(const pin of pins)pin.button.classList.toggle('hinted',pin===highlighted)
  find('strong').textContent=score.toLocaleString('nl-NL')
  find('meter').value=combo ? (combo-1)%10+1 : 0
  find('.hud span').textContent='Combo '+combo+'×'
  find('.hud b').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives)
  find('.rank').textContent='Level '+rank()
  find('.hint').classList.toggle('placeName',active.length>0)
  find('.hint').textContent=active.length?active[0].item.name:'Volgende doel…'
 }
 function position(rock){
  const p=rock.pin.point,t=rock.t
  return {x:rock.start*w*(1-t)+p.x*t,y:-18*(1-t)+p.y*t}
 }
 let pointer
 function aim(p){
  const base=center(gun)
  gun.firstChild.style.transform='rotate('+Math.atan2(p.x-base.x,base.y-p.y)+'rad)'
 }
 root.onpointermove=root.onpointerdown=e=>{
  pointer={x:e.clientX-origin.left,y:e.clientY-origin.top}
  if(!ended&&!effects.some(e=>e.laser&&e.age<.22))aim(pointer)
 }
 function shoot(button,item){
  if(ended||!active.length)return
  const index=active.findIndex(r=>r.item===item)
  if(index<0){
   combo=0
   if(++mistakes===3){
    mistakes=0
    lives--
    ended=lives===0
    find('.hud b').animate([{opacity:.2},{opacity:1}],{duration:350})
   }
   button.animate([{background:'#ff244f',translate:'-5px'},{translate:'5px',background:'#be1437'},{translate:'0'}],{duration:350})
  }else{
   mistakes=0
   const rock=active.splice(index,1)[0]
   aim(position(rock))
   effects.push({rock,age:0,laser:true})
   hits++
   if(!rock.hinted){
    combo++
    score+=100*Math.min(5,combo)
    if(combo%10===0&&lives<3){
     lives++
     find('.hud b').animate([{color:'#7fffd4',textShadow:'0 0 20px cyan'},{color:'#ff5266'}],{duration:800})
    }
   }
   delay=.62
  }
  hud()
 }
 function line(a,b,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
  ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
 }
 function circle(x,y,r,color,stroke=false){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
  if(stroke){ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke()}
  else{ctx.fillStyle=color;ctx.fill()}
 }
 function meteor(rock,time){
  const {x,y}=position(rock)
  ctx.save();ctx.translate(x,y)
  ctx.rotate(Math.atan2(rock.pin.point.x-rock.start*w,rock.pin.point.y+18))
  const fire=ctx.createLinearGradient(0,0,0,-85)
  fire.addColorStop(0,'#fff980');fire.addColorStop(.4,'#ff6a17');fire.addColorStop(1,'#ff342000')
  ctx.fillStyle=fire;ctx.shadowColor='#ff5212';ctx.shadowBlur=15
  ctx.beginPath();ctx.moveTo(-17,0);ctx.lineTo(-8,-72);ctx.lineTo(-4,-40)
  ctx.lineTo(3,-90+9*Math.sin(time*.026));ctx.lineTo(17,0);ctx.fill()
  circle(0,0,16,'#ffc549');circle(0,0,13,'#77342b')
  ctx.shadowBlur=0;ctx.rotate(time*.003)
  circle(-5,3,5,'#381e29');circle(5,-5,4,'#ff8953');circle(5,6,3,'#462028')
  ctx.restore()
  ctx.font='bold 13px sans-serif'
  const width=Math.min(w-8,ctx.measureText(rock.item.name).width+16)
  const left=Math.max(4,Math.min(w-width-4,x<w/2?x+21:x-width-21))
  const top=Math.max(3,Math.min(h-27,y-12))
  ctx.fillStyle='#061d39ed';ctx.strokeStyle='#7bfaff';ctx.lineWidth=2
  ctx.beginPath();ctx.roundRect(left,top,width,24,8);ctx.fill();ctx.stroke()
  ctx.fillStyle='white';ctx.fillText(rock.item.name,left+8,top+17,width-16)
 }
 function draw(time,dt){
  ctx.clearRect(0,0,w,h)
  for(const r of active)meteor(r,time)
  for(const e of [...effects]){
   e.age+=dt
   if(e.laser&&pointer&&e.age>=.22&&e.age-dt<.22&&!effects.some(other=>other.laser&&other.age<.22))aim(pointer)
   const p=position(e.rock), t=e.age/.6
   ctx.save();ctx.globalAlpha=Math.max(0,1-t)
   if(e.laser&&e.age<.22){
    if(e.age<.08)meteor(e.rock,time)
    else{
     ctx.shadowBlur=18;ctx.shadowColor='#00edff'
     line(center(gun),p,'#28dcff',9);line(center(gun),p,'white',3)
    }
   }
   if(!e.laser)circle(p.x,p.y,110*t,'#ff5031',true)
   for(let i=0;i<32;i++){
    const d=Math.max(0,t-.13)*(35+i*3)
    circle(p.x+d*Math.cos(i*7),p.y+d*Math.sin(i*7),2+i%3,i%2?'#ff8b21':'#fff79c')
   }
   ctx.restore()
   if(t>=1)effects.splice(effects.indexOf(e),1)
  }
 }
 async function finish(){
  observer.disconnect()
  find('.hint').classList.remove('placeName')
  find('.hint').textContent=topo.title
  const panel=document.createElement('div')
  panel.className='spaceEnd'
  panel.innerHTML=`<h2>Game Over</h2>
   ${hits} geraakt · ${score} punten<p></p>
   <button>Opnieuw spelen</button>`
  root.append(panel)
  panel.querySelector('button').onclick=startAsteroids
  const status=panel.querySelector('p')
  if(admin()){status.textContent='Beheerdersronde';return}
  const high=Math.max(scores[key]??0,score)
  if(score>(scores[key]??0)){
   panel.querySelector('h2').insertAdjacentHTML('afterend',
    '<div class="spaceRecord">🏆 Nieuwe highscore!<br><small>Jij vliegt naar de top! 🚀</small></div>')
  }
  if(high===scores[key]){
   status.textContent='Highscore \u00b7 '+high
   return
  }
  status.textContent='Highscore · '+high
  try{
   const result=await cloud.record(player.id,topo,'space',high)
   if(player!==user)return
   scores[key]=Math.max(scores[key]??0,result.score)
   if(scores[key]>score)panel.querySelector('.spaceRecord')?.remove()
   status.textContent='Highscore · '+scores[key]
  }catch(error){
   console.warn('Asteroïden highscore',error.code||error.message)
   status.textContent+=' - Nog niet opgeslagen. '
   const retry=document.createElement('button')
   retry.textContent='Online synchroniseren'
   retry.onclick=()=>{panel.remove();finish()}
   status.append(retry)
  }
 }
 let last=performance.now()
 function frame(time){
  if(!root.isConnected){observer.disconnect();return}
  const dt=Math.min(.1,(time-last)/1000)
  last=time
  if(!ended){
   delay-=dt
   if(!pending.length&&!active.length)pending.push(...shuffle(topo.items))
   if(delay<=0&&pending.length&&active.length<Math.min(3,rank())){
    const item=pending.pop()
    active.push({item,pin:pins.find(p=>p.item===item),start:.16+Math.random()*.68,t:0,seconds:asteroidSeconds(hits)})
    delay=3
    hud()
   }
   for(const rock of [...active]){
    rock.t+=dt/rock.seconds
    if(rock.t>=1){
     rock.t=1;active.splice(active.indexOf(rock),1)
     effects.push({rock,age:0});lives--;combo=0;hud()
     if(!lives)break
     if(!active.length){
      delay=.75
      find('.hint').textContent='Inslag! −1 leven'
     }
    }
   }
   ended=!lives
  }
  draw(time,dt)
  if(ended&&!effects.length)finish()
  else requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
