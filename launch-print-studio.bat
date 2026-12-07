@echo off
title Ministry of Policing & Communications — Print & 300 DPI Export Studio
cd /d "%~dp0"

echo Starting local Print & High-Res PNG Export server on http://localhost:8765 ...
echo Keep this window open while exporting 300 DPI PNG files. Press Ctrl+C to stop.
echo.

start "" "http://localhost:8765/static-cards.html"

node -e "const http=require('http'),fs=require('fs'),path=require('path');const mime={'.html':'text/html','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.css':'text/css','.js':'application/javascript'};http.createServer((req,res)=>{const cleanUrl=decodeURIComponent(req.url.split('?')[0]);const rel=cleanUrl==='/'?'static-cards.html':cleanUrl.replace(/^\/+/,'');const filePath=path.join(process.cwd(),rel);fs.readFile(filePath,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return;}const ext=path.extname(filePath).toLowerCase();res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);});}).listen(8765,'127.0.0.1',()=>console.log('Server running at http://localhost:8765/static-cards.html'));"
