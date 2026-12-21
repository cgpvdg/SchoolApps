import {initializeApp} from 'firebase/app'
import {initializeAuth,browserLocalPersistence,signInWithEmailAndPassword,signOut} from 'firebase/auth'
import {getFirestore,doc,collection,getDoc,getDocs,setDoc,deleteDoc,updateDoc,runTransaction} from 'firebase/firestore'
import config from './web-config.json'
const firebase=initializeApp(config)
const auth=initializeAuth(firebase,{persistence:browserLocalPersistence})
const db=getFirestore(firebase,'schoolapps')
const list=async path=>(await getDocs(collection(db,path))).docs.map(d=>({...d.data(),id:d.id}))
export async function enter(name,pin){
 name=name.trim().toLowerCase()
 if(!/^[a-z]+$/.test(name)||!/^\d{4}$/.test(pin))throw Error('login')
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('schoolapps:'+name+':'+pin))
 const password=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 const {user}=await signInWithEmailAndPassword(auth,name+'@schoolapps.invalid',password)
 return profile(user)
}
async function profile(user){
 const data=(await getDoc(doc(db,'users',user.uid))).data()
 if(!data)throw Error('login')
 return {...data,id:user.uid}
}
export async function restore(){
 await auth.authStateReady()
 return auth.currentUser?profile(auth.currentUser):null
}
export const watchSession=fn=>auth.onAuthStateChanged(u=>fn(u?.uid))
export const leave=()=>signOut(auth)
export const children=async()=> (await list('users')).filter(u=>u.role==='child')
export const sets=()=>list('topos')
export const remove=id=>deleteDoc(doc(db,'topos',id))
export const results=uid=>list('users/'+uid+'/results')
export const revoke=(uid,key)=>updateDoc(doc(db,'users',uid,'results',key),{card:false})
export async function record(uid,s,l,score){
 const ref=doc(db,'users',uid,'results',s.id+l)
 return runTransaction(db,async tx=>{
  const old=(await tx.get(ref)).data()
  if(old && old.score>=score && (l==='space'||score!==100||old.card))return {...old,fresh:false}
  const result=l==='space'?{score}:{topo:s.id,title:s.title,level:String(l),score,card:score===100}
  tx.set(ref,result)
  return {...result,fresh:result.card}
 })
}
export async function add(s){
 // Houd kaart en punten samen onder de documentlimiet van Firestore.
 const img=new Image()
 img.src=s.map
 await img.decode()
 const canvas=document.createElement('canvas')
 for(const size of [2000,1500,1100,800]){
  const scale=Math.min(1,size/Math.max(img.width,img.height))
  canvas.width=img.width*scale
  canvas.height=img.height*scale
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#ace2f4'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  const data={...s,map:canvas.toDataURL('image/jpeg',.89),created:Date.now()}
  if(new Blob([JSON.stringify(data)]).size<950000){
   await setDoc(doc(db,'topos',s.id),data)
   return data
  }
 }
 throw Error('Kaart is te groot')
}
