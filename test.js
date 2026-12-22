const {chromium}=require('playwright-core')
const assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage()
 p.on('pageerror',console.error)
 // Houd automatische tests volledig gescheiden van echte kinderprofielen.
 await p.route('**/cloud.js',r=>r.fulfill({contentType:'text/javascript',body:`
 window.cloud={
  restore:async()=>null,watchSession:()=>{},
  enter:async name=>({id:'test',name,role:name==='Testbeheer'?'admin':'child'}),
  leave:async()=>{},
  sets:async()=>[example,nl],results:async()=>[],
  children:async()=>[{id:'test',name:'Testkind'}],
  revoke:async()=>{cloud.results=async()=>[]},
  add:async s=>s,
  record:async(uid,s,l,score)=>({score,card:score===100,fresh:true})
 }`}))
 await p.goto('http://127.0.0.1:3191')
 await p.waitForFunction(()=>nl.map&&example.map)
 await p.fill('input:first-of-type >> nth=0','Testkind')
 await p.fill('[type=password]','0000')
 await p.click('form button')
 await p.click('nav .gold')
 assert.equal(await p.locator('.deck').count(),2)
 assert.deepStrictEqual(await p.locator('.decks h3').allTextContents(),['De 12 provincies','Overijssel'])
 await p.getByRole('tab',{name:'Tafels'}).click()
 assert.equal(await p.locator('.deck').count(),13)
 assert.equal(await p.locator('.deck .muted').count(),39)
 for(const width of [320,375,768,1280]){
  await p.setViewportSize({width,height:800})
  assert(await p.evaluate(()=>{
   const aligned=el=>el.children.length===3&&new Set([...el.children].map(c=>c.offsetTop)).size===1&&el.scrollWidth<=el.clientWidth
   return aligned(document.querySelector('nav'))&&[...document.querySelectorAll('.deck')].every(aligned)&&document.documentElement.scrollWidth<=innerWidth
  }), 'Indeling op '+width+'px')
 }
 for(const [title,id,l,count] of [['Alle tafels','tafel-0',2,30],['Tafel van 7','tafel-7',0,10],['Overijssel','ov',1,24]]){
  await p.getByRole('tab',{name:id==='ov'?'Topo':'Tafels'}).click()
  await p.getByRole('button',{name:'Start '+title+' · '+['Starter','Ontdekker','Meester'][l]}).click()
  assert.deepStrictEqual(await p.evaluate(()=>[set.id,level,queue.length,practice,index]),[id,l,count,false,0])
  await p.click('nav .gold')
 }
 assert.equal(await p.locator('.deck .muted').count(),6)
 await p.click('text=Mijn apps')
 await p.setViewportSize({width:320,height:760})
 await p.click('text=Open Klokkijken')
 await p.click('text=Digitaal →')
 await p.click('text=Alle tijden')
 await p.evaluate(async()=>{
  const expect=(ok,label)=>{if(!ok)throw Error(label)}
  expect(set.id==='klok-13','Keuze')
  expect(digital(30,true)==='00:30'&&matchesTime('half één',30,true),'Middernacht')
  expect(digital(1335,true)==='22:15'&&matchesTime('kwart over 10',1335,true)&&!matchesTime('22:15',1335,true),'Avond')
  expect(matchesTime('Kwart over 10',615)&&matchesTime('10 voor half 12',680)&&matchesTime('9 uur',540),'Voorbeelden')
  expect(matchesTime('half één',750)&&!matchesTime('half twaalf',750),'Uurgrens')
  for(let t=60;t<780;t+=5)expect(matchesTime(spoken(t),t,true)&&matchesTime(digital(t),t)&&!matchesTime(digital(t),t,true),'Tijd '+t)
  expect(!matchesTime('10.15',615,true)&&!matchesTime('9',540,true)&&matchesTime('kwart over 10',615,true),'Uitgeschreven tijd')
  clockLevels(7)
  start(2,true)
  check(queue[0].code)
  expect(right===0,'Overtypen bij Digitaal Meester')
  for(let c=0;c<8;c++)for(let l=0;l<3;l++)for(const short of [true,false]){
   clockLevels(c)
   document.querySelectorAll('.tile')[l].querySelector(short?'button':'.primary').click()
   const count=short?6:l?12:8
   expect(queue.length===count&&new Set(queue.map(q=>q.t)).size===count,'Aantal')
   if(set.d&&l)expect(queue.filter(q=>q.t>=720).length===count/2,'Beide daghelften')
   for(const q of queue)expect(q.code===digital(q.t,set.d&&l>0),'Kloknotatie')
   if(!l)expect(queue.every((q,i)=>!i||Math.floor(q.t/60)>Math.floor(queue[i-1].t/60)),'Volgorde')
   for(const q of queue){
    if(l===2){
     const f=document.querySelector('#play form')
     f.elements[0].value=q.name
     f.requestSubmit()
    }else{
     expect(new Set(answers).size===(l?5:3),'Keuzes')
     expect(document.querySelectorAll('#play svg').length===(set.d?answers.length:0),'Analoge antwoorden')
     document.querySelectorAll('.clockOptions button')[answers.indexOf(q.t)].click()
    }
    document.querySelector('#play button').click()
   }
   await Promise.resolve()
   expect(right===count&&!!cards[set.id+l]===!short,'Klokbeloning')
  }
  collection()
  document.querySelector('#cardTab2').click()
  expect(document.querySelectorAll('.deck .card:not(.muted)').length===24,'Klokkaarten')
 })
 await p.click('text=Mijn apps')
 await p.click('text=Open Sommen')
 await p.click('text=Tafels →')
 assert.equal(await p.locator('.numbers button').count(),12)
 await p.getByText('12',{exact:true}).click()
 assert.equal(await p.getByRole('button',{name:'Oefenen'}).count(),0)
 await p.evaluate(async()=>{
  const expect=(ok,label)=>{if(!ok)throw Error(label)}
  for(const n of [12,0]){
   for(const l of [0,1,2]){
    for(const short of (n?[false]:[true,false])){
     tableLevels(n)
     document.querySelectorAll('.tile')[l].querySelector(short?'button':'.primary').click()
     const count=n?10:short?15:30
     expect(queue.length===count&&new Set(queue.map(q=>q.code)).size===count,'Aantal sommen')
     expect(new Set(queue.map(q=>q.b)).size===(n?1:12),'Verdeling')
     if(!l)expect(queue.every((q,i)=>!i||q.b*100+q.a>queue[i-1].b*100+queue[i-1].a),'Volgorde')
     for(const q of queue){
      expect(document.documentElement.scrollWidth<=innerWidth,'Mobiele breedte')
      if(l===2){
       document.querySelector('#play input').value=q.name
       document.querySelector('#play form').requestSubmit()
      }else{
       const options=[...document.querySelectorAll('.choices button')]
       expect(new Set(options.map(b=>b.textContent)).size===(l?5:3),'Keuzes')
       options.find(b=>b.textContent===q.name).click()
      }
      document.querySelector('#play button').click()
     }
     await Promise.resolve()
     expect(right===count&&!!cards[set.id+l]===!short,'Beloning')
    }
   }
  }
  tableLevels(1)
  start(2)
  for(const q of queue){check(index===0?'11':q.name);question()}
  await Promise.resolve()
  expect(right===9&&!cards[set.id+2],'Geen kaart bij een fout')
  collection()
  expect(document.querySelectorAll('.deck .card:not(.muted)').length===0,'Topo apart')
  document.querySelector('#cardTab1').click()
  expect(document.querySelectorAll('.deck .muted').length===33,'Vergrendelde kaarten')
  expect(document.querySelectorAll('.playCard').length===33,'Alleen vergrendelde kaarten starten een ronde')
  expect(document.querySelectorAll('.deck .card:not(.muted)').length===6,'Verzameling')
 })
 await p.setViewportSize({width:1280,height:800})
 await p.click('text=Mijn apps')
 await p.click('text=Open Topo')
 await p.waitForFunction(()=>nl.map&&example.map)
 assert.deepStrictEqual(await p.evaluate(()=>['Ysel','Ijsel','ijssel','Vecht',''].map(
   value=>acceptsSpelling(value,'IJssel',example.items))),[true,true,true,false,false])
 assert.deepStrictEqual(await p.locator('main h2').allTextContents(),['De 12 provincies','Overijssel'])
 await p.locator('.panel').filter({hasText:'Overijssel'}).getByText('Oefenen →').click()
 for(const [width,columns] of [[768,2],[1280,4]]){
  await p.setViewportSize({width,height:800})
  assert.equal(await p.locator('.topoLevels').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),columns)
 }
 assert.deepStrictEqual(await p.evaluate(()=>[0,19,20,39,40,60,400].map(asteroidSeconds)),[20,20,19,19,18,17,1])
 await p.click('.spaceStart')
 await p.waitForSelector('.targetPin')
 await p.setViewportSize({width:768,height:1024})
 await p.waitForFunction(()=>set.items.some(item=>item.name===document.querySelector('.hint').textContent))
 const target=()=>p.evaluate(()=>set.items.findIndex(item=>document.querySelector('.hint').textContent===item.name))
 const first=await target()
 assert.equal(await p.locator('.targetPin').count(),24)
 await p.click('.spaceHint')
 const hinted=p.locator('.targetPin.hinted')
 assert.equal(await hinted.innerText(),await p.evaluate(i=>set.items[i].code,first))
 assert.equal(await hinted.evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(255, 129, 0)')
 await hinted.click()
 assert.equal(await p.innerText('.hud strong'),'0')
 assert.equal(await p.innerText('.hud span'),'Combo 0×')
 assert.equal(await hinted.count(),0)
 await p.waitForSelector('.hint.placeName')
 const nextTarget=await target()
 assert.notEqual(first,nextTarget)
 await p.mouse.move(100,300)
 assert.match(await p.locator('.turret i').evaluate(el=>el.style.transform),/rotate\(-/)
 await p.mouse.move(600,300)
 assert.match(await p.locator('.turret i').evaluate(el=>el.style.transform),/rotate\(\d/)
 await p.locator('.targetPin').nth(nextTarget).click()
 assert.equal(await p.innerText('.hud strong'),'100')
 await p.waitForFunction(()=>set.items.some(item=>item.name===document.querySelector('.hint').textContent))
 await p.locator('.targetPin').nth(first).click()
 assert.equal(await p.innerText('.hud span'),'Combo 0×')
 const wrong=p.locator('.targetPin').nth(first)
 await wrong.click()
 assert.equal(await p.innerText('.hud b'),'♥♥♥')
 await p.locator('.targetPin').nth(await target()).click()
 await p.waitForSelector('.hint.placeName')
 await wrong.click()
 await wrong.click()
 assert.equal(await p.innerText('.hud b'),'♥♥♥')
 await wrong.click()
 assert.equal(await p.innerText('.hud b'),'♥♥♡')
 for(let i=0;i<6;i++)await wrong.click()
 assert.equal(await p.innerText('.spaceEnd h2'),'Game Over')
 assert.match(await p.innerText('.spaceRecord'),/Nieuwe highscore/)
 await p.click('.exitSpace')
 // Speel twee korte rondes met een gesimuleerde animatieklok.
 await p.evaluate(async()=>{
  const original=requestAnimationFrame, originalSet=set, record=cloud.record
  let next, now=performance.now()
  window.requestAnimationFrame=callback=>{next=callback}
  function advance(count){
   for(let i=0;i<count&&next;i++){
    const callback=next
    next=null
    callback(now+=101)
   }
  }
  try{
   set={...originalSet,id:'test-space',items:originalSet.items.slice(0,3)}
   cloud.record=async()=>{throw Error('offline')}
   await startAsteroids()
   for(let i=1;i<=30;i++){
    advance(9)
    const target=set.items.findIndex(item=>$('.hint').textContent===item.name)
    const pins=document.querySelectorAll('.targetPin')
    if(i===1)for(let j=0;j<6;j++)pins[(target+1)%pins.length].click()
    pins[target].click()
    if($('.hud span').textContent!=='Combo '+i+'×')throw Error('Combo '+i)
    const hearts=i<10?'♥♡♡':i<20?'♥♥♡':'♥♥♥'
    if($('.hud b').textContent!==hearts)throw Error('Levens bij combo '+i)
   }
   if($('.spaceEnd'))throw Error('Spel te vroeg gestopt')
   advance(42)
   $('.spaceHint').click()
   const marked=document.querySelectorAll('.targetPin.hinted')
   const expected=set.items.find(item=>item.name===$('.hint').textContent)
   if(marked.length!==1||marked[0].textContent!==expected.code)throw Error('Hint bij meerdere asteroïden')
   marked[0].click()
   if($('.targetPin.hinted')||!$('.hint.placeName'))throw Error('Volgend doel na hint')
   advance(680)
   await Promise.resolve()
   if(scores['test-spacespace']!==undefined)throw Error('Niet opgeslagen')
   cloud.record=async(uid,topo,mode,score)=>{
    if(uid!==user.id||topo.id!==set.id||mode!=='space'||score!==14000)throw Error('Highscore')
    return {score}
   }
   $('.spaceEnd p button').click()
   await Promise.resolve()
   if(scores['test-spacespace']!==14000)throw Error('Highscore')
   $('.spaceEnd button').click()
   await $('.map img').decode()
   advance(680)
   await Promise.resolve()
   if($('.spaceEnd h2').textContent!=='Game Over'||scores['test-spacespace']!==14000)throw Error('Inslagen')
   if($('.spaceRecord'))throw Error('Geen nieuw record')
  }finally{
   cloud.record=record
   window.requestAnimationFrame=original
   delete scores['test-spacespace']
   choose(sets.indexOf(originalSet))
  }
 })
 await p.setViewportSize({width:1280,height:800})
 for(let l=0;l<3;l++){
 for(const short of [true,false]){
 const before=await p.evaluate(()=>JSON.stringify([scores,cards]))
 await p.locator('.tile').nth(l+1).getByRole('button',{name:short?/Oefenen/:/Volledige ronde/}).click()
 const count=short?6:24
 assert.equal(await p.evaluate(()=>new Set(queue).size),count)
 for(let i=0;i<count;i++){
 let item=await p.evaluate(()=>queue[index])
 if(l===0)await p.getByText(item.name,{exact:true}).click()
 if(l===1){const m=p.locator('.map'),r=await m.boundingBox();await m.click({position:{x:item.x*r.width,y:item.y*r.height}})}
 if(l===2){await p.fill('input',item.name==='IJssel'?'Ysel':item.name);await p.click('form button')}
 assert.equal(await p.locator('.dot').innerText(),item.code)
 assert(await p.locator('.dot').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight))
 await p.click('#play button')
 }
 assert(await p.locator('h1').innerText()==='100% goed!')
 if(short){
 assert.equal(await p.locator('.card').count(),0)
 assert.equal(await p.evaluate(()=>JSON.stringify([scores,cards])),before)
 await p.click('text=Opnieuw')
 assert.equal(await p.evaluate(()=>queue.length),6)
 }else assert.equal(await p.locator('.card:not(.muted)').count(),1)
 await p.click('text=Niveaus')
 }
 }
 await p.click('text=Mijn topo')
 assert.equal(await p.locator('text=Nieuwe topo').count(),0)
 await p.click('text=Uitloggen')
 await p.fill('main input[autocomplete=username]','Testbeheer')
 await p.fill('[type=password]','0000')
 await p.click('main form button')
 await p.evaluate(()=>{cloud.results=async()=>[{id:'tafel-10',topo:'tafel-1',level:'0',title:'Tafel van 1',score:100,card:true}]})
 await p.click('text=Kinderen')
 await p.click('text=Testkind →')
 await p.getByRole('tab',{name:'Tafels'}).click()
 assert.equal(await p.getByText('Beste scores').count(),0)
 assert.equal(await p.locator('.playCard').count(),0)
 p.once('dialog',d=>d.accept())
 await p.click('text=Kaart verwijderen')
 await p.waitForSelector('text=Fat Cards · 0')
 assert.equal(await p.getByRole('tab',{name:'Tafels'}).getAttribute('aria-selected'),'true')
 assert.equal(await p.locator('.deck .muted').count(),39)
 await p.click('text=Mijn apps')
 await p.click('text=Open Topo')
 await p.click('text=Nieuwe topo')
 assert.equal(await p.inputValue('#province'),'')
 const files=p.locator('input[type=file]').first()
 const codes=['IX','10','b','IV','2','a','I','i','1','X','II']
 await files.setInputFiles({name:'antwoorden.txt',mimeType:'text/plain',buffer:Buffer.from(codes.map(c=>c+' = Plaats '+c).join('\n'))})
 await p.waitForFunction(()=>document.querySelector('textarea').value.startsWith('1 ='))
 assert.deepStrictEqual((await p.inputValue('textarea')).split('\n').map(l=>l.split(' ')[0]),['1','2','10','a','b','i','I','II','IV','IX','X'])
 await files.setInputFiles('overijssel.png')
 await p.click('text=Uitsnijden')
 const img=p.locator('#cropArea img')
 await img.evaluate(el=>el.decode())
 const r=await img.boundingBox()
 await p.mouse.move(r.x+r.width*.2,r.y+r.height*.2)
 await p.mouse.down()
 await p.mouse.move(r.x+r.width*.8,r.y+r.height*.8)
 await p.mouse.up()
 await p.click('#useCrop')
 await p.fill('textarea','a = Twente\n1 = Zwolle')
 await p.click('text=Kaartpunten')
 assert(await p.locator('main h2').innerText().then(s=>s.includes('1 · Zwolle')))
 await p.locator('.map img').evaluate(el=>el.decode())
 assert(await p.locator('.map img').evaluate(el=>Math.abs(el.naturalHeight-1170)<12))
 await p.locator('.map').click()
 assert.equal(await p.locator('.dot').count(),0)
 await p.locator('.map').click({position:{x:50,y:50}})
 assert.equal(await p.locator('.dot').count(),2)
 await p.click('text=Opslaan')
 assert.deepStrictEqual(await p.locator('main h2').allTextContents(),['De 12 provincies','Nederland','Overijssel'])
 assert.equal(await p.evaluate(()=>sets[1].province),'')
 await p.getByRole('tab',{name:'Wereld'}).click()
 assert.equal(await p.locator('#topos h2').count(),0)
 await p.click('text=Nieuwe topo')
 assert.equal(await p.inputValue('#country'),'Wereld')
 assert(await p.locator('#province').isHidden())
 await p.selectOption('#country','Nederland')
 assert(await p.locator('#province').isVisible())
 await p.selectOption('#country','Wereld')
 await p.fill('#title','Afrika')
 await files.setInputFiles('overijssel.png')
 await p.waitForSelector('#pages img')
 await p.fill('textarea','1 = Ghana\n2 = Mali')
 await p.click('text=Kaartpunten')
 await p.locator('.map').click()
 await p.locator('.map').click({position:{x:50,y:50}})
 await p.click('text=Opslaan')
 assert.deepStrictEqual(await p.locator('#topos h2').allTextContents(),['Afrika'])
 await p.click('text=Oefenen →')
 assert.equal(await p.locator('main h1').innerText(),'Afrika')
 await p.click('text=Mijn topo')
 assert.equal(await p.getByRole('tab',{name:'Wereld'}).getAttribute('aria-selected'),'true')
 await p.getByRole('tab',{name:'Nederland'}).click()
 assert.deepStrictEqual(await p.locator('#topos h2').allTextContents(),['De 12 provincies','Nederland','Overijssel'])
 await p.click('text=Nieuwe topo')
 if(process.argv[2]){
 await p.locator('input[type=file]').first().setInputFiles(process.argv[2])
 await p.waitForSelector('#pages img')
 console.log(await p.inputValue('textarea'))
 await p.click('text=Kaartpunten')
 await p.waitForSelector('text=Nieuwe topo')
 await p.click('text=Nieuwe topo')
 }
 if(process.argv[3]){
 await p.locator('input[type=file]').first().setInputFiles(process.argv[3])
 await p.getByRole('button',{name:'Lees tekst'}).click()
 await p.waitForFunction(()=>!document.querySelector('#status').textContent.includes('Namen lezen'))
 console.log(await p.innerText('#status'),await p.inputValue('textarea'))
 }
 console.log('OK')
 }finally{await b.close()}
})()




