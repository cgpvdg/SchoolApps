const fs=require('node:fs')
const path=require('node:path')
function copy(src,dest=src){
 const target=path.join('dist',dest)
 fs.mkdirSync(path.dirname(target),{recursive:true})
 fs.copyFileSync(src,target)
}
for(const file of ['asteroids.js','asteroids.css','nl.svg','overijssel.png','manifest.webmanifest','install.js','icon-180.png','icon-192.png','icon-512.png'])copy(file)
for(const file of ['index.html','app.js','clocks.js']){
 const content=fs.readFileSync(file,'utf8')
  .replaceAll("location.origin+'/node_modules/", "new URL('.',document.baseURI).href+'vendor/")
  .replaceAll('/node_modules/','./vendor/')
 fs.writeFileSync('dist/'+file,content)
}
for(const file of [
 'pdfjs-dist/build/pdf.mjs','pdfjs-dist/build/pdf.worker.mjs','pdfjs-dist/LICENSE',
 'tesseract.js/dist/tesseract.min.js','tesseract.js/dist/worker.min.js','tesseract.js/LICENSE.md',
 'tesseract.js-core/LICENSE','@tesseract.js-data/nld/4.0.0_best_int/nld.traineddata.gz',
 ...fs.readdirSync('node_modules/tesseract.js-core').filter(f=>f.endsWith('.wasm.js')).map(f=>'tesseract.js-core/'+f)
])copy('node_modules/'+file,'vendor/'+file)

require('esbuild').buildSync({entryPoints:['cloud.js'],bundle:true,globalName:'cloud',minify:true,outfile:'dist/cloud.js'})
