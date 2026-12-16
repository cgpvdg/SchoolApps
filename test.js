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
  enter:async name=>({id:'test',name,role:name==='Testbeheer'?'admin':'child'}),
  leave:async()=>{},
  sets:async()=>[example,nl],results:async()=>[],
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
 for(const width of [320,375,768,1280]){
  await p.setViewportSize({width,height:800})
  assert(await p.evaluate(()=>{
   const aligned=el=>el.children.length===3&&new Set([...el.children].map(c=>c.offsetTop)).size===1&&el.scrollWidth<=el.clientWidth
   return aligned(document.querySelector('nav'))&&[...document.querySelectorAll('.deck')].every(aligned)&&document.documentElement.scrollWidth<=innerWidth
  }), 'Indeling op '+width+'px')
 }
 await p.click('text=Mijn apps')
 await p.click('text=Open Topo')
 await p.waitForFunction(()=>nl.map&&example.map)
 assert.deepStrictEqual(await p.evaluate(()=>['Ysel','Ijsel','ijssel','Vecht',''].map(
   value=>acceptsSpelling(value,'IJssel',example.items))),[true,true,true,false,false])
 await p.locator('text=Oefenen').first().click()
 for(let l=0;l<3;l++){
 for(const short of [true,false]){
 const before=await p.evaluate(()=>JSON.stringify([scores,cards]))
 await p.locator('.tile').nth(l).getByRole('button',{name:short?/Oefenen/:/Volledige ronde/}).click()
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
 assert.deepStrictEqual(await p.evaluate(()=>[sets.at(-1).title,sets.at(-1).province]),['Nederland',''])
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




