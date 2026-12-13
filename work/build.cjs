const fs=require("node:fs");
process.chdir(__dirname);
fs.mkdirSync('../outputs',{recursive:true});
const read=f=>fs.readFileSync(f,'utf8');
const preview=process.argv.includes('--test');
const data=s=>'data:text/javascript;charset=utf-8;base64,'+Buffer.from(s).toString('base64');
let imports={};
for(const file of ['vendor/three.core.min','vendor/three.module.min','land','game','guardian','nature','village','render',...(preview?[]:['sound','effects','icons','hud','hand'])]){
 let m=read(file+'.js').replaceAll("'./three.core.min.js'","'Tcore'").replaceAll('"./three.core.min.js"','"Tcore"').replace(/(['"])\.\/(\w+)\.js\1/g,"'$2'");
 imports[file.includes('core')?'Tcore':file.includes('module')?'three':file]=data(m);
}
const body=preview?'<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas id=c></canvas>':read('ui.html');
let script=read(preview?'test.js':'main.js').replace(/(['"])\.\/(\w+)\.js\1/g,"'$2'");
let html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>파퓰러스+블랙앤화이트 · 여명의 군도</title><meta name="description" content="땅을 빚고 수호 사슴과 함께 성소를 지키는 3D 신 시뮬레이션. 비공식 독립 게임입니다."><style>:root{--title-image:url("data:image/png;base64,'+fs.readFileSync('title.png').toString('base64')+'")}</style><!-- Three.js\n'+read('vendor/LICENSE')+'--></head><body>'+body+'<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">'+script+'</script></body></html>';
if(preview)fs.writeFileSync('test.html',html);
else {
 fs.writeFileSync('../outputs/Isles_of_Dawn.html',html);
 const page=html.slice(0,html.indexOf('<script type="importmap">')).replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/,'./work/title.png')+
   '<script type="importmap">{"imports":{"three":"./work/vendor/three.module.min.js"}}</script><script type="module" src="./work/main.js"></script></body></html>';
 fs.writeFileSync('../index.html',page);
}
