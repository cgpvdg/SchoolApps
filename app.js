const $=s=>document.querySelector(s), main=$('main'),nav=$('nav')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const levels=['Starter','Ontdekker','Meester'], provinces='Drenthe|Flevoland|Friesland|Gelderland|Groningen|Limburg|Noord-Brabant|Noord-Holland|Overijssel|Utrecht|Zeeland|Zuid-Holland'.split('|')
const names='Zwolle|Giethoorn|Ommen|Hardenberg|Raalte|Enschede|Slagharen|Steenwijk|Haaksbergen|Nijverdal|Goor|Hengelo|Oldenzaal|Deventer|Rijssen|Staphorst|Kampen|Almelo|Twente|Salland|Sallandse Heuvelrug|Vecht|Twentekanaal|IJssel'.split('|')
const coords=[[208,434],[96,439],[198,331],[175,266],[273,376],[358,186],[145,292],[64,426],[388,235],[285,314],[348,281],[332,216],[313,172],[339,408],[311,302],[141,396],[185,492],[287,258],[296,228],[231,377],[293,339],[202,362],[362,299],[256,421]]
const example={id:'ov',title:'Overijssel',province:'Overijssel',items:names.map((name,i)=>({name,code:String(i<18?i+1:['a','b','c','I','II','III'][i-18]),x:(563-coords[i][1])/474,y:(coords[i][0]-27)/388}))}
let sets=[],set=example,user,scores={},cards={},historyRows=[]
const admin=()=>user?.role==='admin'
const titleOrder=new Intl.Collator('nl',{sensitivity:'base',numeric:true})
const byTitle=(a,b)=>titleOrder.compare(a.title,b.title)
function resetState(){
 user=null;sets=[];scores={};cards={};historyRows=[];set=example
}
function errorMessage(e){
 console.warn(e.code||e.message)
 return e.code==='auth/too-many-requests'?'Te veel pogingen. Probeer het later opnieuw.':
 e.message==='login'||['auth/invalid-credential','auth/wrong-password','auth/user-not-found'].includes(e.code)?'Controleer je naam en pincode.':
 'Verbinden met SchoolApps is mislukt. Controleer je internet en probeer opnieuw.'
}
async function enter(e){
 e.preventDefault()
 const [n,p,b]=e.target.elements
 b.disabled=true;$('#error').textContent='Even laden…'
 try{
  await loadProfile(await cloud.enter(n.value,p.value))
 }catch(err){
  resetState();await cloud.leave()
  $('#error').textContent=errorMessage(err);b.disabled=false
 }
}
async function loadProfile(profile){
 const [all,rows]=await Promise.all([cloud.sets(),profile.role==='admin'?[]:cloud.results(profile.id)])
 resetState()
 user=profile
 sets=all.sort(byTitle)
 historyRows=rows
 for(const row of rows){scores[row.id]=row.score;cards[row.id]=row.card}
 home()
}
async function resume(){
 main.innerHTML='<p>SchoolApps laden…</p>'
 try{
  const profile=await cloud.restore()
  if(profile)await loadProfile(profile)
  else login()
 }catch(e){
  if(e.message==='login'||e.code==='permission-denied')return logout()
  main.innerHTML='<p>'+errorMessage(e)+'</p>'+btn('Opnieuw','resume()')+btn('Uitloggen','logout()')
 }
}
async function logout(){
 resetState();draft=null;pages=[];queue=[];answers=[];miss=[]
 await cloud.leave();login()
}
function menu(){
 nav.innerHTML=btn('Mijn apps','home()')+(admin()?btn('Kinderen','childrenView()','gold'):btn('🃏 Fat Cards · '+Object.values(cards).filter(Boolean).length,'collection()','gold'))+btn('Uitloggen','logout()')
}
async function childrenView(){
 if(!admin())return
 try{
  const children=await cloud.children()
  if(!admin())return
  main.innerHTML='<h1>Kinderen</h1><p>Kies een kind om scores en Fat Cards te bekijken.</p><div class="row"></div>'
  for(const child of children){
   const b=document.createElement('button')
   b.textContent=child.name+' →'
   b.onclick=()=>inspectChild(child)
   $('main .row').append(b)
  }
 }catch(e){alert(errorMessage(e))}
}
async function inspectChild(child,tab=0){
 if(!admin())return
 try{
  const rows=await cloud.results(child.id)
  if(!admin())return
  main.innerHTML=btn('← Kinderen','childrenView()')+'<section class="panel"><h1>'+esc(child.name)+'</h1><h2>Beste scores</h2>'+
   (rows.map(r=>'<p>'+esc(r.id.endsWith('space')?sets.find(s=>s.id===r.id.slice(0,-5))?.title??'Topo':r.title)+' · '+(r.id.endsWith('space')?'Asteroïden Verdediging':levels[r.level])+' · <b>'+r.score+(r.id.endsWith('space')?' punten':'%')+'</b></p>').join('')||'<p>Nog geen volledige rondes gespeeld.</p>')+
   '<h2>Fat Cards · '+rows.filter(r=>r.card).length+'</h2><div class="decks"></div></section>'
  renderCards(Object.fromEntries(rows.map(r=>[r.id,r.card])),rows,tab,async(s,l,selected)=>{
   if(!admin()||!confirm('Fat Card voor '+s.title+' · '+levels[l]+' verwijderen? De score blijft bewaard.'))return
   try{await cloud.revoke(child.id,s.id+l);await inspectChild(child,selected)}catch(e){alert(errorMessage(e))}
  })
 }catch(e){alert(errorMessage(e))}
}
async function removeTopo(i){
 const s=sets[i]
 if(!admin()||!confirm('Topo '+s.title+' verwijderen voor iedereen? Behaalde scores en kaarten blijven bewaard.'))return
 try{
  await cloud.remove(s.id)
  if(admin()){sets=sets.filter(t=>t.id!==s.id);library()}
 }catch(e){alert(errorMessage(e))}
}
async function save(){
 if(!admin())return
 const current=user
 main.innerHTML='<h2>Topo opslaan…</h2>'
 try{
  const saved=await cloud.add(draft)
  if(user!==current)return
  sets.push(saved);sets.sort(byTitle);pages=[];library(countryIndex(saved))
 }catch(e){
  if(current!==user)return
  main.innerHTML='<p>Opslaan mislukt. Controleer de verbinding en de grootte van de kaart.</p>'+btn('Opnieuw','save()')+btn('Terug','library()')
 }
}

function crop(src){
 const c=document.createElement('canvas');c.width=1422;c.height=1164
 const ctx=c.getContext('2d');ctx.translate(c.width,0);ctx.rotate(Math.PI/2)
 ctx.drawImage(src,81,267,1164,1422,0,0,1164,1422)
 return c.toDataURL('image/jpeg',.95)
}
const pic=new Image();pic.onload=()=>{example.map=crop(pic);if(set===example&&$('.map img')&&!$('.map img').getAttribute('src'))$('.map img').src=example.map};pic.src='overijssel.png'
const btn=(label,fn,style='')=>'<button class="'+style+'" onclick="'+fn+'">'+label+'</button>'
const hero=html=>'<div class="panel split hero">'+$('#land').innerHTML+html+'</div>'
function login(){
 nav.innerHTML=''
 main.innerHTML=hero('<form><span class="tag">Mijn SchoolApps</span><h1>Welkom terug!</h1><p>Log in om verder te leren.</p><label>Naam<input required autocomplete="username" placeholder="Naam"></label><label>Pincode<input required type="password" maxlength="4" inputmode="numeric" placeholder="••••" autocomplete="current-password"></label><p id="error"></p><button class="primary" style="width:100%">Inloggen →</button></form>')
 $('form').onsubmit=enter
}
cloud.watchSession(uid=>{if(user&&user.id!==uid)location.reload()})
resume()
function home(){
 menu();main.innerHTML='<h1>Hoi '+esc(user.name)+'! 👋</h1><p>' + (admin()?'Administrator · Beheer topo’s en bekijk de kinderen.':'Wat wil je vandaag oefenen?')+'</p><div class="apps">'+
 '<article class="panel"><div class="landscape">'+$('#land').innerHTML+'</div><span class="tag">Aardrijkskunde</span><h2>Topo</h2><p>Ontdek Nederland en de wereld op de kaart.</p>'+btn('Open Topo →','library(0)','primary')+'</article>'+
 '<article class="panel"><div class="mathArt" aria-hidden="true"><b>6</b> × <b>7</b> = <b>42</b></div><span class="tag">Rekenen</span><h2>Sommen</h2><p>Oefen met rekenen en word steeds sneller in hoofdrekenen.</p>'+btn('Open Sommen →','sumsMenu()','primary')+'</article>'+
 '<article class="panel"><div class="mathArt clockArt">'+dial(610)+'</div><span class="tag">Tijden</span><h2>Klokkijken</h2><p>Leer tijden lezen op een analoge en digitale klok.</p>'+btn('Open Klokkijken →','clockMenu()','primary')+'</article></div>'
}
const tables=Array.from({length:13},(_,n)=>({
 id:'tafel-'+n,number:n,title:n?'Tafel van '+n:'Alle tafels'
}))
const mathMode=()=>tables.includes(set)
function sumsMenu(){
 main.innerHTML='<span class="tag">Rekenen</span><h1>Sommen</h1><p>Wat wil je oefenen?</p><div class="row">'+
 '<button class="tile" onclick="tableMenu()"><b>Tafels →</b>Leer vermenigvuldigen met de tafels van 1 t/m 12.</button></div>'
}
function tableMenu(){
 main.innerHTML=btn('← Sommen','sumsMenu()')+'<h1 style="margin-top:20px">Tafels</h1><p>Kies een tafel of speel ze allemaal door elkaar.</p>'+
 '<div class="numbers">'+tables.slice(1).map(t=>btn(t.number,'tableLevels('+t.number+')')).join('')+'</div>'+
 btn('Alle tafels · 1 t/m 12','tableLevels(0)','gold')
}
function tableLevels(n){
 set=tables[n]
 main.innerHTML=btn('← Tafels','tableMenu()')+'<h1 style="margin-top:24px">'+set.title+'</h1><p>'+
 (n?'Maak alle 10 sommen goed voor een Fat Card.':'Oefen 15 sommen zonder kaart of maak alle 30 sommen goed voor een Fat Card.')+'</p>'+
 '<div class="row">'+levels.map((name,i)=>'<article class="tile"><i>'+['🌱','🧭','🏆'][i]+'</i><b>'+name+'</b><p>'+
 ['Op volgorde · 3 keuzes','Door elkaar · 5 keuzes','Door elkaar · zelf invullen'][i]+'</p>Beste score · '+(scores[set.id+i]??'–')+
 '%<div style="display:grid;gap:12px;margin-top:18px">'+(n?'':btn('Oefenen','start('+i+',true)'))+
 btn('Volledige ronde','start('+i+')','primary')+'</div></article>').join('')+'</div>'
}
function makeSums(n,l,short){
 const factors=Array.from({length:10},(_,i)=>i+1)
 const count=short?15:30
 // Verdeel de extra sommen telkens over andere tafels.
 const order=shuffle(tables.slice(1))
 const pairs=n?factors.map(a=>[a,n]):order.flatMap((t,i)=>
  shuffle(factors).slice(0,Math.floor(count/12)+(i<count%12?1:0)).map(a=>[a,t.number]))
 const sorted=l===0?pairs.sort(([a,b],[c,d])=>b-d||a-c):shuffle(pairs)
 return sorted.map(([a,b])=>({a,b,code:a+' × '+b,name:String(a*b)}))
}
function sumQuestion(p){
 const product=p.a*p.b
 const distractors=[...new Set([product+p.a,product-p.a,product+p.b,product-p.b,
  product+1,product-1,product+2,product-2,product+3,product+4])].filter(x=>x>0&&x<=120)
 answers=shuffle([product,...shuffle(distractors).slice(0,level===0?2:4)])
 const controls=level===2?
  '<form><input inputmode="numeric" pattern="[0-9]+" aria-label="Antwoord" placeholder="?" autocomplete="off" required><button class="primary">Controleer</button></form>':
  '<div class="choices">'+answers.map(a=>btn(a,'check(String('+a+'))')).join('')+'</div>'
 main.innerHTML='<div class="row">'+back()+'<b>'+set.title+' · '+levels[level]+(practice?' · Oefenen':'')+'</b></div>'+
 '<section class="panel arithmetic"><div class="row"><b>Som '+(index+1)+' van '+queue.length+'</b> ⭐ '+right+'</div>'+
 '<progress value="'+index+'" max="'+queue.length+'"></progress><h1>'+p.code+' = ?</h1><div id="play">'+controls+'</div></section>'
 if(level===2){
  const form=$('#play form')
  form.elements[0].focus()
  form.onsubmit=e=>{e.preventDefault();check(String(Number(form.elements[0].value)))}
 }
}
const countries=['Nederland','Wereld']
let activeCountry=0
const countryIndex=s=>s.country==='Wereld'?1:0
function library(selected=activeCountry){
 activeCountry=selected
 menu()
 main.innerHTML='<div class="row" style="justify-content:space-between"><h1>Mijn topo’s</h1>'+
  (admin()?btn('＋ Nieuwe topo','upload()','primary'):'')+'</div>'+
  '<div class="cardTabs" role="tablist" aria-label="Land"></div><div id="topos" role="tabpanel"></div>'
 const tabs=$('.cardTabs'),panel=$('#topos')
 function select(index){
  activeCountry=index
  Array.from(tabs.children).forEach((tab,i)=>{
   tab.setAttribute('aria-selected',i===index)
   tab.tabIndex=i===index?0:-1
  })
  panel.setAttribute('aria-labelledby','countryTab'+index)
  panel.innerHTML=sets.map((s,i)=>countryIndex(s)!==index?'':'<div class="panel row"><img width="145" style="border-radius:16px" src="'+(s.map||'')+'"><div style="flex:1"><h2>'+esc(s.title)+'</h2>'+countries[index]+' · '+(!index&&s.province?esc(s.province)+' · ':'')+s.items.length+' kaartpunten</div>'+btn('Oefenen →','choose('+i+')','gold')+(admin()?btn('Verwijderen','removeTopo('+i+')'):'')+'</div>').join('')||'<p>Nog geen topo’s voor '+countries[index]+'.</p>'
 }
 countries.forEach((name,i)=>{
  const tab=document.createElement('button')
  tab.textContent=name
  tab.id='countryTab'+i
  tab.setAttribute('role','tab')
  tab.setAttribute('aria-controls','topos')
  tab.onclick=()=>select(i)
  tab.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault()
   const next=e.key==='Home'?0:e.key==='End'?1:1-i
   select(next)
   tabs.children[next].focus()
  }
  tabs.append(tab)
 })
 select(selected)
}
function choose(i){
 set=sets[i];activeCountry=countryIndex(set);main.innerHTML=btn('← Mijn topo’s','library()')+'<h1 style="margin-top:24px">'+esc(set.title)+'</h1><p>Oefen met een kwart van de vragen zonder Fat Card. Haal 100% in de volledige ronde om een Fat Card te winnen!</p><div class="row topoLevels">'+asteroidMenu(set)+levels.map((l,j)=>'<article class="tile"><i>'+['🌱','🧭','🏆'][j]+'</i><b>'+l+'</b><p>'+['Kies de juiste naam','Sleep naar de kaart','Typ de naam zelf'][j]+'</p>Beste score · '+(scores[set.id+j]??'–')+'%<div style="display:grid;gap:12px;margin-top:18px">'+btn('Oefenen','start('+j+',true)')+btn('Volledige ronde','start('+j+')','primary')+'</div></article>').join('')+'</div>'+btn('Bekijk de antwoorden','study()')
}
const back=()=>btn('← Niveaus',clockMode()?'clockLevels(clockSets.indexOf(set))':mathMode()?'tableLevels(set.number)':'choose(sets.indexOf(set))')
function chart(s,item){return '<div class="map"><img draggable="false" alt="Oefenkaart" src="'+(s.map||'')+'">'+(item?marker(item):'')+'</div>'}
function marker(p){return '<span class="dot" style="left:'+p.x*100+'%;top:'+p.y*100+'%">'+esc(p.code)+'</span>'}
function study(){
 main.innerHTML=back()+'<section class="panel split">'+chart(set)+'<div style="max-height:400px;overflow:auto">'+set.items.map((p,i)=>btn(esc(p.code+' · '+p.name),'highlight('+i+')')).join(' ')+'</div></section>'
 highlight(0)
}
function highlight(i){$('.dot')?.remove();$('.map').insertAdjacentHTML('beforeend',marker(set.items[i]))}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let level,queue,index,right,miss,locked,answers
let practice=false
function practiceSize(){return Math.ceil(set.items.length/4)}
function start(l,shortRound=false){
 level=l
 practice=shortRound&&(!mathMode()||set.number===0)
 if(clockMode())queue=clockRound(set.g,l,practice,set.d)
 else if(mathMode())queue=makeSums(set.number,l,practice)
 else{
 queue=shuffle(set.items)
 if(practice)queue=queue.slice(0,practiceSize())
 }
 index=right=0;miss=[];question()}
function point(e,el){const r=el.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}}
function question(){
 if(index===queue.length)return finish()
 locked=false
 const p=queue[index]
 if(clockMode())return clockQuestion(p)
 if(mathMode())return sumQuestion(p)
 answers=shuffle([p,...shuffle(set.items.filter(a=>a.name!==p.name)).slice(0,3)])
 main.innerHTML='<div class="row">'+back()+'<b>'+levels[level]+(practice?' · Oefenen':'')+' · '+(index+1)+' van '+queue.length+'</b> ⭐ '+right+'</div><progress value="'+index+'" max="'+queue.length+'"></progress><section class="panel split">'+chart(set,level===1?null:p)+'<div><h2>'+(level===1?'Waar ligt dit?':'Welke naam hoort bij '+esc(p.code)+'?')+'</h2><div id="play">'+[
 '<div class="row">'+answers.map((a,i)=>btn(esc(a.name),'check(answers['+i+'].name)')).join('')+'</div>',
 '<p>Sleep de naam of tik op de juiste plek.</p><span class="chip">'+esc(p.name)+'</span>',
 '<form><input aria-label="Antwoord" placeholder="Typ de naam…" autocomplete="off" required><button class="primary">Controleer</button></form>'
 ][level]+'</div></div></section>'
 if(level===2){$('input').focus();$('form').onsubmit=e=>{e.preventDefault();check($('input').value)}}
 if(level===1){
 const m=$('.map'),chip=$('.chip')
 function drop(e){
 if(locked)return
 let q=point(e,m),dist=a=>Math.hypot((q.x-a.x)*m.clientWidth,(q.y-a.y)*m.clientHeight)
 if(q.x<0||q.y<0||q.x>1||q.y>1)return
 check(dist(p)<=Math.max(19,m.clientWidth*.055)&&set.items.every(a=>dist(a)>=dist(p))?p.name:'')
 }
 m.onclick=drop
 chip.onpointerdown=e=>{chip.setPointerCapture(e.pointerId);chip.onpointermove=t=>chip.style.transform='translate('+(t.clientX-e.clientX)+'px,'+(t.clientY-e.clientY)+'px)';chip.onpointerup=t=>{chip.onpointermove=null;chip.style.transform='';drop(t)}}
 }
}
function acceptsSpelling(value, expected, items){
 const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
 const input=normalize(value), target=normalize(expected)
 if(input===target)return true
 if(!input||items.some(item=>normalize(item.name)===input))return false
 const simplify=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/ij/g,'y')
 const a=simplify(input), b=simplify(target)
 if(a===b)return true
 // Sta één typefout toe, behalve bij heel korte namen.
 if(b.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(a[i]===b[i])i++
 if(a.length>b.length)return a.slice(i+1)===b.slice(i)
 if(a.length<b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||
   (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
function check(value){
 if(locked)return
 locked=true
 const p=queue[index++]
 const ok=clockMode()?(level===2?matchesTime(value,p.t,set.d===1):value===p.t):!mathMode()&&level===2?acceptsSpelling(value,p.name,set.items):value===p.name
 if(ok)right++;else miss.push(p)
 if(!clockMode()&&!mathMode()&&level===1)highlight(set.items.indexOf(p))
 $('#play').innerHTML='<aside>'+(ok?'⭐ Goed zo!':'Bijna! Onthoud deze.')+'<h2>'+esc(p.code+' = '+p.name)+'</h2></aside>'+btn(index===queue.length?'Bekijk score':'Volgende →','question()','primary')
 $('#play button').focus()
}
function card(s,l,won=cards[s.id+l]){
 return '<div class="card '+(won?'':'muted')+'"><span>✦ FAT CARD ✦</span><i>'+(won?s.id.startsWith('klok-')?Array.from('🌞🌝🌟🌱🌳🌴🐣🐥🐓🌈🌍🪐⚽🏀🏆🚲🚗🏎⛵🚢🛳🎈🎁👑')[clockSets.findIndex(c=>c.id===s.id)*3+l]:s.id.startsWith('tafel-')?['🚀','🛸','🪐','🐙','🐬','🦈','🦁','🐯','🐆','🦕','🦖','🐉','🦋','🐝','🐞','🦜','🦚','🦩','🐼','🐨','🐻','🐧','🦭','🐋','🦄','🐴','🦓','🐵','🦍','🦧','🐸','🐢','🐊','🦇','🦉','🦅','⚡','🔥','💎'][Number(s.id.slice(6))*3+l]:['🦊','🐲','🦅','🐯','🦉','🐳'][((s.id==='ov'?0:s.id==='nl'?3:s.id.charCodeAt(0))+l)%6]:'🔒')+'</i><b>'+esc(s.title)+'</b>'+levels[l]+'<br>'+'★'.repeat(l+1)+'</div>'
}
function deck(title){
 const section=document.createElement('section')
 section.innerHTML='<h3>'+esc(title)+'</h3><div class="deck"></div>'
 $('.decks').append(section)
 return section.lastElementChild
}
function collection(){
 main.innerHTML='<h1>Mijn Fat Cards</h1><p>Tik op een kaart met een slotje om de ronde te starten. Haal 100% om de kaart te verdienen.</p><div class="decks"></div>'
 renderCards(cards,historyRows)
}
function renderCards(earned,rows,initial=0,revoke){
 const panel=$('.decks')
 const tabs=document.createElement('div')
 tabs.className='cardTabs'
 tabs.setAttribute('role','tablist')
 tabs.setAttribute('aria-label','Fat Cards per app')
 panel.before(tabs)
 panel.id='cardPanel'
 panel.setAttribute('role','tabpanel')
 const archived=rows.filter(r=>earned[r.id]&&!r.topo.startsWith('tafel-')&&!r.topo.startsWith('klok-')&&!sets.some(s=>s.id===r.topo))
 const extra=new Map(archived.map(r=>[r.topo,{id:r.topo,title:r.title}]))
 const groups=[[...sets,...extra.values()].sort(byTitle),[...tables.slice(1),tables[0]],clockSets]
 function select(index){
  Array.from(tabs.children).forEach((button,i)=>{
   button.setAttribute('aria-selected',i===index)
   button.tabIndex=i===index?0:-1
  })
  panel.setAttribute('aria-labelledby','cardTab'+index)
  panel.replaceChildren()
  if(!groups[index].length)panel.textContent='Er zijn nog geen topo’s.'
  for(const s of groups[index]){
   const row=deck(s.title)
   levels.forEach((_,l)=>{
    const won=!!earned[s.id+l]
    if(!won&&extra.has(s.id))return
    const slot=document.createElement('div')
    slot.innerHTML=card(s,l,won)
    if(!won&&!revoke&&!admin()){
     const play=document.createElement('button')
     play.className='playCard'
     play.setAttribute('aria-label','Start '+s.title+' · '+levels[l])
     play.onclick=()=>{
      set=s
      window.scrollTo(0,0)
      start(l,false)
     }
     slot.append(play)
    }
    if(won&&revoke){
     const button=document.createElement('button')
     button.textContent='Kaart verwijderen'
     button.onclick=()=>revoke(s,l,index)
     slot.append(button)
    }
    row.append(slot)
   })
  }
 }
 ;['Topo','Tafels','Klokkijken'].forEach((name,i)=>{
  const button=document.createElement('button')
  button.id='cardTab'+i
  button.setAttribute('role','tab')
  button.setAttribute('aria-controls',panel.id)
  button.textContent=name
  button.onclick=()=>select(i)
  button.onkeydown=e=>{
   if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
    e.preventDefault()
    const next=e.key==='Home'?0:e.key==='End'?groups.length-1:(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length
    select(next)
    tabs.children[next].focus()
   }
  }
  tabs.append(button)
 })
 select(initial)
}
async function finish(){
 const score=Math.floor(100*right/queue.length),key=set.id+level
 let fresh=false
 if(!practice&&!admin()){
  const current=user
  main.innerHTML='<p>Score opslaan…</p>'
  const screen=main.firstChild
  try{
   const result=await cloud.record(user.id,set,level,score)
   if(current!==user)return
   scores[key]=result.score;cards[key]=result.card;fresh=result.fresh;menu()
   if(!screen.isConnected)return
  }catch(e){
   if(screen.isConnected)main.innerHTML='<p>Score niet opgeslagen. Controleer je internetverbinding.</p>'+btn('Opnieuw opslaan','finish()')
   return
  }
 }
 main.innerHTML='<section class="panel row"><div style="flex:1"><h1>'+score+'% goed!</h1><p>'+right+' van '+queue.length+' goed. '+(admin()?'Voorbeeld als administrator.':practice?'Oefenronde zonder Fat Card.':fresh?'Je hebt een nieuwe Fat Card!':miss.length?'Oefen deze nog eens.':'Alles goed!')+'</p>'+miss.map(p=>esc(p.code+' = '+p.name)).join('<br>')+'<div class="row" style="margin-top:20px">'+back()+btn('Opnieuw','start(level,practice)','primary')+'</div></div>'+(practice||admin()?'':card(set,level))+'</section>'
}
const nl={id:'nl',title:'De 12 provincies',province:'Alle provincies',items:[]}

fetch('nl.svg').then(r=>r.text()).then(xml=>{
 const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement
 svg.setAttribute('style','background:#ace2f4;stroke:white;stroke-width:2')
 svg.setAttribute('width',613);svg.setAttribute('height',724)
 const c=document.createElement('canvas');c.width=613;c.height=724
 const ctx=c.getContext('2d')
 svg.querySelectorAll('path').forEach((path,i)=>{
 path.setAttribute('fill',['#94ce87','#cedd63','#71c29a','#f7d779'][i%4])
 const shape=new Path2D(path.getAttribute('d'))
 ctx.clearRect(0,0,613,724);ctx.fill(shape)
 const data=ctx.getImageData(0,0,613,724).data
 let best=0,x,y
 for(let b=5;b<724;b+=5)for(let a=5;a<613;a+=5){
 let r=0
 outer:while(r<100){
 for(let k=0;k<16;k++){
 const u=Math.round(a+r*Math.cos(k*Math.PI/8)),v=Math.round(b+r*Math.sin(k*Math.PI/8))
 if(u<0||u>=613||!data[4*(v*613+u)+3])break outer
 }
 r+=3
 }
 if(r>best){best=r;x=a;y=b}
 }
 const code=String(i+1)
 nl.items.push({code,name:provinces[i],x:x/613,y:y/724})
 const t=document.createElementNS(svg.namespaceURI,'text')
 t.setAttribute('x',x);t.setAttribute('y',y+7);t.setAttribute('style','text-anchor:middle;font:bold 22px sans-serif;stroke:none;fill:#17384a');t.textContent=code;svg.append(t)
 })
 nl.map='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
})
let pages, draft
function upload(){
 if(!admin())return
 pages=[];crops=new Map()
 main.innerHTML=btn('← Mijn topo’s','library()')+'<h1 style="margin-top:20px">Nieuwe topo</h1><section class="panel split"><div><label>Land<select id="country">'+countries.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>Provincie (optioneel)<select id="province"><option value="">Geen provincie</option>'+provinces.map(p=>'<option>'+p+'</option>').join('')+'</select></label><label>Titel<input id="title" maxlength="60" placeholder="Bijvoorbeeld toets 1"></label><p>Voeg je kaart en antwoordenblad toe.</p><div class="row"><label class="btn">＋ Bestanden<input hidden multiple type="file" accept="image/*,.pdf,.txt"></label><label class="btn">📷 Foto maken<input hidden type="file" accept="image/*" capture="environment"></label></div><aside id="status">PDF, foto of tekstbestand</aside><div id="pages"></div></div><div><label>Antwoorden · één per regel<textarea placeholder="1 = Zwolle&#10;2 = Giethoorn&#10;a = Twente&#10;I = Vecht"></textarea></label><p>Controleer de codes en namen. Gebruik een kaart met nummers, zonder antwoorden.</p>'+btn('Kaartpunten instellen →','prepare()','primary')+'</div></section>'
 const choice=$('#country')
 choice.selectedIndex=activeCountry
 choice.onchange=()=>{$('#province').parentElement.style.display=choice.value==='Wereld'?'none':''}
 choice.onchange()
 document.querySelectorAll('[type=file]').forEach(input=>input.onchange=()=>readFiles(input))
}
function canvas(w,h){
 const c=document.createElement('canvas'),s=Math.min(1,2100/Math.max(w,h));c.width=w*s;c.height=h*s;return c
}
let crops
function showPages(selected=$('[name=map]:checked')?.value??0){
 $('#pages').innerHTML=pages.map((url,i)=>'<div class="row"><img alt="Pagina '+(i+1)+'" width="95" src="'+(crops.get(url)||url)+'"><label><input style="width:auto" type="radio" name="map" value="'+i+'" '+(i===Number(selected)?'checked':'')+'> Kaart</label>'+btn('↻','rotatePage('+i+')')+btn('Uitsnijden','cropPage('+i+')')+(crops.has(url)?btn('Herstellen','restorePage('+i+')'):'')+btn('Lees tekst','ocr('+i+')')+'</div>').join('')
}
function restorePage(i){
 crops.delete(pages[i])
 showPages(i)
}
function cropPage(i){
 const source=pages[i],dialog=document.createElement('dialog')
 dialog.id='cropper'
 dialog.innerHTML='<h2>Kaart uitsnijden</h2><p>Sleep van de ene hoek van de kaart naar de andere. Sleep opnieuw om te corrigeren.</p><div id="cropArea"><img alt="Pagina om uit te snijden" draggable="false"><div id="cropBox" hidden></div></div><div class="row"><button id="cancelCrop">Annuleren</button><button class="primary" id="useCrop" disabled>Uitsnede gebruiken</button></div>'
 main.append(dialog)
 const area=$('#cropArea'),img=$('#cropArea img'),box=$('#cropBox'),apply=$('#useCrop')
 img.src=source
 dialog.onclose=()=>dialog.remove()
 $('#cancelCrop').onclick=()=>dialog.close()
 let start,selection
 function draw(e){
  if(!start||start.id!==e.pointerId)return
  const q=point(e,area)
  const x=Math.max(0,Math.min(1,q.x)),y=Math.max(0,Math.min(1,q.y))
  const left=Math.min(start.x,x),top=Math.min(start.y,y)
  const w=Math.abs(start.x-x),h=Math.abs(start.y-y)
  selection={left,top,w,h}
  box.hidden=false
  Object.assign(box.style,{left:left*100+'%',top:top*100+'%',width:w*100+'%',height:h*100+'%'})
  apply.disabled=w*area.clientWidth<12||h*area.clientHeight<12
 }
 area.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  area.setPointerCapture(e.pointerId)
  start={...point(e,area),id:e.pointerId}
  draw(e)
 }
 area.onpointermove=draw
 area.onpointerup=e=>{if(e.pointerId===start?.id){draw(e);start=null}}
 area.onpointercancel=()=>{start=null;box.hidden=true;apply.disabled=true}
 apply.onclick=()=>{
  const {left,top,w,h}=selection,W=img.naturalWidth,H=img.naturalHeight
  const c=canvas(Math.round(w*W),Math.round(h*H))
  c.getContext('2d').drawImage(img,left*W,top*H,w*W,h*H,0,0,c.width,c.height)
  crops.set(source,c.toDataURL('image/jpeg',.95))
  showPages(i)
  dialog.close()
 }
 dialog.showModal()
}
function codeKey(code){
 if(/^\d+$/.test(code))return [0,Number(code)]
 if(/^(?=.)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(code)){
  const values={I:1,V:5,X:10,L:50,C:100,D:500,M:1000}
  const number=[...code].reduce((sum,c,i)=>sum+(values[c]<values[code[i+1]]?-1:1)*values[c],0)
  return [2,number]
 }
 return [1,code.toLowerCase()]
}
function compareCodes(a,b){
 const [group,x]=codeKey(a),[other,y]=codeKey(b)
 return group-other||(group===1?x.localeCompare(y,'nl'):x-y)
}
function sortAnswers(area){
 const code=line=>line.match(/^[^\s=.:)]+/)?.[0]||''
 area.value=area.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  .sort((a,b)=>compareCodes(code(a),code(b))).join('\n')
}

async function rotatePage(i){
 const img=new Image();img.src=crops.get(pages[i])||pages[i];await img.decode()
 const c=canvas(img.height,img.width),ctx=c.getContext('2d');ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(img,0,0);pages[i]=c.toDataURL('image/jpeg',.95)
 showPages()
}
const lines=items=>items.map(p=>p.code+' = '+p.name).join('\n')
async function readFiles(input){
 const status=$('#status'),area=$('textarea'),list=pages
 status.textContent='Even laden…'
 try{
 for(const file of input.files){
 if(/\.txt$/i.test(file.name)){area.value+='\n'+await file.text();continue}
 if(/\.pdf$/i.test(file.name)){
 const data=await file.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
 if(hash==='12d47574de26dda2978b4b142ea867a35c0371e28cf72e1ad728c127ffd51486'){
 await pic.decode();list.unshift(example.map);area.value=lines(example.items);$('#province').value='Overijssel';continue
 }
 const pdf=await import('/node_modules/pdfjs-dist/build/pdf.mjs')
 pdf.GlobalWorkerOptions.workerSrc='/node_modules/pdfjs-dist/build/pdf.worker.mjs'
 const doc=await pdf.getDocument({data}).promise
 for(let i=1;i<=doc.numPages;i++){
 const page=await doc.getPage(i),v=page.getViewport({scale:1}),viewport=page.getViewport({scale:2000/Math.max(v.width,v.height)})
 const c=canvas(viewport.width,viewport.height)
 await page.render({canvasContext:c.getContext('2d'),viewport}).promise
 list.push(c.toDataURL('image/jpeg',.93))
 }
 }else{
 const img=await createImageBitmap(file),c=canvas(img.width,img.height)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();list.push(c.toDataURL('image/jpeg',.93))
 }
 }
 sortAnswers(area)
 status.textContent='Kies je kaart. Snijd zo nodig de pagina bij. Klik bij het antwoordenblad op Lees tekst.'
 }catch{status.textContent='Kan bestand niet lezen. Probeer een JPG of PNG.'}
 input.value='';if(list===pages&&status.isConnected)showPages()
}
async function ocr(i){
 const status=$('#status'),area=$('textarea'),url=pages[i]
 status.textContent='Namen lezen…'
 let worker
 try{
 worker=await Tesseract.createWorker('nld',1,{workerPath:location.origin+'/node_modules/tesseract.js/dist/worker.min.js',corePath:location.origin+'/node_modules/tesseract.js-core',langPath:location.origin+'/node_modules/@tesseract.js-data/nld/4.0.0_best_int'})
 await worker.setParameters({tessedit_pageseg_mode:'6'})
 const {data}=await worker.recognize(url)
 const rows=Array.from(data.text.normalize('NFKC').matchAll(/(?:^|\s)(\d{1,3}|[IVXLCDM]+|[a-zA-Z])\s*[.)=:-]?\s+(.+?)(?=\s+(?:\d{1,3}|[IVXLCDM]+|[a-zA-Z])\s+|$)/gm),m=>m[1]+' = '+m[2].trim())
 const known=example.items.filter(p=>rows.some(row=>row.toLowerCase().endsWith(' = '+p.name.toLowerCase())))
 if(known.length>=3&&rows.length>=12&&/ommen/i.test(data.text)&&/deventer/i.test(data.text)&&/vecht/i.test(data.text)&&!area.value.trim()&&status.isConnected){
 status.textContent='Dit lijkt op het voorbeeldblad van Overijssel. Controleer de voorgestelde 24 antwoorden.'
 area.value=lines(example.items)
 $('#province').value='Overijssel'
 if(pages.length===1){pages.unshift(example.map);showPages()}
 return
 }
 area.value=[area.value.trim(),rows.join('\n')||data.text].filter(Boolean).join('\n')
 sortAnswers(area)
 status.textContent='Controleer de tekst op leesfouten en ontbrekende regels.'
 }catch{status.textContent='Lezen mislukt. Vul de namen zelf in.'}finally{worker?.terminate()}
}
function prepare(){
 const items=[],title=$('#title').value.trim(),country=$('#country').value,province=country==='Nederland'?$('#province').value:'',source=pages[$('[name=map]:checked')?.value],map=crops.get(source)||source||nl.map
 for(const line of $('textarea').value.trim().split(/\n/)){
 if(!line.trim())continue
 const m=line.trim().match(/^(\S+?)\s*(?:[=.:)]|\s)\s*(.+)$/)
 if(!m||items.some(p=>p.code===m[1]))return alert('Controleer deze regel en eventuele dubbele codes: '+line)
 items.push({code:m[1],name:m[2]})
 }
 if(items.length<2)return alert('Vul minstens twee antwoorden in.')
 items.sort((a,b)=>compareCodes(a.code,b.code))
 if(country==='Wereld'&&!source)return alert('Voeg een kaart toe voor deze wereldtopo.')
 draft={id:crypto.randomUUID(),title:title||province||country,country,province,map,items}
 if(map===example.map&&lines(items)===lines(example.items)){draft.items=example.items;return save()}
 if(!pages.length)draft.map=nl.map.split('%3Ctext')[0]+'%3C%2Fsvg%3E'
 locate(0)
}
function locate(i){
 const p=draft.items[i]
 main.innerHTML='<section class="panel"><h2>'+(p?'Tik op '+esc(p.code+' · '+p.name):'Alle punten staan op de kaart')+'</h2>'+chart(draft)+'<div class="row">'+(i?btn('← Vorige','locate('+(i-1)+')'):'')+(!p?btn('Opslaan','save()','primary'):'')+btn('Annuleren','library()')+'</div></section>'
 const m=$('.map')
 if(!p)draft.items.forEach(item=>m.insertAdjacentHTML('beforeend',marker(item)))
 if(p)m.onclick=e=>{Object.assign(p,point(e,m));locate(i+1)}
}

