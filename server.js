const fs=require('fs')
require('http').createServer((req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 if(path==='cloud.js'){res.setHeader('Content-Type','text/javascript');return res.end(require('esbuild').buildSync({entryPoints:['cloud.js'],bundle:true,globalName:'cloud',write:false}).outputFiles[0].contents)}
 if(!/^(index.html|asteroids.js|asteroids.css|clocks.js|install.js|manifest.webmanifest|icon-(180|192|512).png|app.js|overijssel.png|nl.svg|node_modules\/(pdfjs-dist\/build|tesseract.js\/dist|tesseract.js-core|@tesseract.js-data\/nld\/4.0.0_best_int)\/[\w.-]+)$/.test(path)||!fs.statSync(path,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({css:'text/css',webmanifest:'application/manifest+json',html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml',png:'image/png',wasm:'application/wasm'})[path.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(path).pipe(res)
}).listen(3191,'127.0.0.1')



