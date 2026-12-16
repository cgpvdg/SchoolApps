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



