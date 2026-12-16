const clockTypes=['Analoog','Digitaal'],clockGroups=['Hele uren','Halve uren','Kwartieren','Alle tijden']
const clockSets=clockTypes.flatMap((type,d)=>clockGroups.map((group,g)=>({id:'klok-'+d+g,title:type+' · '+group,d,g})))
const clockMode=()=>clockSets.includes(set)
function dial(t){
 let face='<svg class="dial" viewBox="-110 -110 220 220" aria-hidden="true"><circle r="105" fill="#fffdf5" stroke="#17384a" stroke-width="8"/>'
 for(let i=0;i<60;i++){
  const major=i%5===0,a=i*Math.PI/30
  face+='<path d="M0 -98v'+(major?10:5)+'" stroke="#366275" stroke-width="'+(major?3:1.5)+'" transform="rotate('+i*6+')"/>'
  if(major)face+='<text x="'+74*Math.sin(a)+'" y="'+(-74*Math.cos(a)+7)+'" text-anchor="middle" fill="#17384a" font-family="Arial" font-weight="bold" font-size="21">'+(i/5||12)+'</text>'
 }
 return face+'<g stroke-linecap="round"><path d="M0 5V-48" stroke="#17384a" stroke-width="10" transform="rotate('+t/2+')"/><path d="M0 8V-82" stroke="#d74929" stroke-width="6" transform="rotate('+t*6+')"/></g><circle r="6" fill="#17384a"/></svg>'
}
function digital(t,use24=false){
 const hour=Math.floor(t/60)
 return (use24?String(hour).padStart(2,'0'):hour%12||12)+':'+String(t%60).padStart(2,'0')
}
function spoken(t){
 const h=Math.floor(t/60)%12||12,n=h%12+1
 return [h+' uur','5 over '+h,'10 over '+h,'kwart over '+h,'10 voor half '+n,'5 voor half '+n,'half '+n,'5 over half '+n,'10 over half '+n,'kwart voor '+n,'10 voor '+n,'5 voor '+n][t%60/5]
}
function matchesTime(value,t,wordsOnly=false){
 if(wordsOnly&&(!/uur|half|over|voor/i.test(value)||/[.:]/.test(value)))return false
 const words='nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig'.split(' ')
 const s=value.toLowerCase().replaceAll('é','e').replace(/[a-z]+/g,w=>words.includes(w)?String(words.indexOf(w)):w)
  .replace(/minuten|uur|\s/g,'').replace('.',':').replace(/^0(?=\d)/,'').replace(/^15(voor|over)/,'kwart$1')
 const m=t%60,h=Math.floor(t/60)%12||12
 return s===digital(t)||s===spoken(t).replace(/uur|\s/g,'')||(m===20&&s==='20over'+h)||(m===40&&s==='20voor'+(h%12+1))
}
function clockMenu(){
 main.innerHTML='<span class="tag">Tijden</span><h1>Klokkijken</h1><p>Welke klok wil je leren lezen?</p><div class="row">'+clockTypes.map((name,d)=>'<button class="tile clockType" onclick="clockGroup('+d+')">'+(d?'<span class="digital">10:10</span>':dial(610))+'<b>'+name+' →</b></button>').join('')+'</div>'
}
function clockGroup(d){
 main.innerHTML=btn('← Klokkijken','clockMenu()')+'<h1 style="margin-top:20px">'+clockTypes[d]+'</h1><div class="row">'+clockGroups.map((g,i)=>'<button class="tile" onclick="clockLevels('+(d*4+i)+')"><b>'+g+'</b>'+['Bijvoorbeeld 3 uur','Bijvoorbeeld half 4','Kwart over en kwart voor','In stappen van 5 minuten'][i]+'</button>').join('')+'</div>'
}
function clockLevels(i){
 set=clockSets[i]
 main.innerHTML=btn('← '+clockTypes[set.d],'clockGroup('+set.d+')')+'<h1 style="margin-top:20px">'+set.title+'</h1><p>Oefen met 6 klokken of maak de volledige ronde foutloos voor een Fat Card.</p><div class="row">'+levels.map((name,l)=>'<article class="tile"><i>'+['🌱','🧭','🏆'][l]+'</i><b>'+name+'</b><p>'+(l===2?'Vul zelf de tijd in':'Kies uit '+(l?5:3)+(set.d?' klokken':' tijden'))+' · '+(l?12:8)+' vragen</p>Beste score · '+(scores[set.id+l]??'–')+'%<div class="clockButtons">'+btn('Oefenen','start('+l+',true)')+btn('Volledige ronde','start('+l+')','primary')+'</div></article>').join('')+'</div>'
}
function clockRound(group,l,short,isDigital){
 const use24=isDigital&&l>0
 const hours=Array.from({length:12},(_,i)=>i+1)
 const count=short?6:l?12:8
 const minutes=[[0],[30],[15,45],[0,30,15,45,5,10,20,25,35,40,50,55]][group]
 const five=shuffle([5,25,35,55]),ten=shuffle([10,20,40,50])
 const offsets=group===3?shuffle([0,30,...shuffle([15,45]),...five.flatMap((m,i)=>[m,ten[i]])].slice(0,count)):shuffle(minutes)
 const selected=shuffle(hours).slice(0,count)
 const afternoon=use24?new Set(shuffle(selected).slice(0,count/2)):null
 if(l===0)selected.sort((a,b)=>a-b)
 return selected.map((h,i)=>{
  const hour=use24?h%12+(afternoon.has(h)?12:0):h
  const t=hour*60+offsets[i%offsets.length]
  return {t,code:digital(t,use24),name:spoken(t)}
 })
}
function clockQuestion(p){
 const wrong=shuffle([-60,60,-120,120]).map(delta=>(p.t+delta+660)%720+60)
 if(set.g>=2)wrong.unshift(Math.floor(p.t/60)*60+(p.t+30)%60)
 answers=shuffle([p.t,...wrong.slice(0,level?4:2)])
 const controls=level===2?'<form><label>Hoe laat is het?<input required autocomplete="off" placeholder="Schrijf de tijd in woorden"></label><button class="primary">Controleer</button></form>':
 '<div class="clockOptions">'+answers.map((t,i)=>'<button onclick="check(answers['+i+'])" aria-label="'+spoken(t)+'">'+(set.d?dial(t):spoken(t))+'</button>').join('')+'</div>'
 main.innerHTML='<div class="row">'+back()+'<b>'+set.title+' · '+levels[level]+(practice?' · Oefenen':'')+'</b></div><section class="panel clockGame"><div class="row">Klok '+(index+1)+' van '+queue.length+' · ⭐ '+right+'</div><progress value="'+index+'" max="'+queue.length+'"></progress><div class="clockPrompt">'+(set.d?'<span class="digital">'+p.code+'</span>':dial(p.t))+'</div><div id="play">'+controls+'</div></section>'
 if(level===2){
  const form=$('#play form')
  form.onsubmit=e=>{e.preventDefault();check(form.elements[0].value)}
  form.elements[0].focus()
 }
}
