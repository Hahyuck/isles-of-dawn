// Offline simulation checks. Uses Three.js math and buffers without a WebGL context.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
process.chdir(__dirname);
const source=name=>fs.readFileSync(name+'.js','utf8');
const uri=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const engine=pathToFileURL(path.resolve('vendor/three.module.min.js')).href;
const land=uri(source('land').replace("'three'","'"+engine+"'"));
const game=uri(source('game').replace("'./land.js'","'"+land+"'"));
async function main(){
 const T=await import(engine);
 const {makeLand}=await import(land),{createGame}=await import(game);
 const create=(mode=1,saved=null,heights=null)=>{
  const l=makeLand(new T.Scene(),null,heights),g=createGame(l,saved,{fx(){},note(){},dirty(){},end(){}},mode);
  const advance=seconds=>{for(let k=0;k<seconds*30&&g.state.won===-1;k++)g.tick(1/30)};
  return {l,g,advance};
 };
 const {l,g,advance}=create();
 assert(!g.sites.some(b=>g.connected(0,b)||g.connected(1,b)),'Initial shrines must be isolated');
 g.cast(1,-5.2,2.8);
 assert(g.connected(0,g.sites[0]),'First causeway');
 g.cast(5,0,2);advance(32);assert.equal(g.owns(0),1);
 for(let i=0;i<=4;i++)g.cast(1,-16+i,-9-2.5*i);
 assert(g.connected(0,g.sites[1]),'Northern causeway');
 g.cast(5,-12,-21);advance(80);
 assert.equal(g.state.won,0,'Player must be able to win');
 const copy=create(1,JSON.parse(JSON.stringify(g.state)),l.data);
 assert.deepEqual(copy.g.sites,g.sites);assert.equal(copy.g.owns(0),2);
 for(let i=0;i<4;i++)for(let x=-18;x<=-10;x+=2)copy.g.cast(2,x,-14);
 assert.equal(copy.g.owns(0),1,'Breaking a bridge should cut supply');
 console.log('PASS  crossing / player victory / restore / cut supply');
 const peace=create(0);peace.advance(236);
 assert.equal(peace.g.state.won,-1);assert.equal(peace.g.owns(1),0);
 assert(peace.g.pop(0)>23);assert(!peace.g.buildings.some(b=>b.fire));
 console.log('PASS  peaceful expansion');
 for(const mode of [1,2]){
  let sim=create(mode);sim.advance(300);assert.equal(sim.g.state.won,1,'Enemy must be able to win');
  console.log('PASS  AI victory in mode '+mode+' at '+sim.g.state.time.toFixed(1)+'s');
 }
 const bond=create();
 bond.g.cast(3,-28,12);bond.g.cast(3,-28,12);assert(bond.g.player.alignment>=25);
 const target=bond.g.buildings.find(b=>b.kind==='house'&&b.team===1);
 bond.g.cast(4,target.x,target.z);assert(target.fire>0);
 bond.g.cast(3,target.x,target.z);assert.equal(target.fire,0);
 console.log('PASS  mercy / lightning / extinguishing a fire');
}
main().catch(e=>{console.error(e.message,e.stack.split('\n')[1].slice(0,120));process.exitCode=1});
