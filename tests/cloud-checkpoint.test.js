const test=require('node:test'),assert=require('node:assert/strict');
const cloud=require('../cloud-checkpoint.js');
const user='f0080000-0000-4000-8000-000000000001',device='f0080000-0000-4000-8000-000000000002';
const snapshot=()=>({version:2,history:[{name:'fixture'}],routines:[{name:'fixture routine'}],custom:[],active:{name:'active'},media:[],progressPics:[]});
function fake(initial=null,{fail=false,race=false,account=user}={}){let row=initial,insertions=0;return {get row(){return row},get insertions(){return insertions},auth:{getUser:async()=>({data:{user:{id:account}}})},from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:row}),insert:async payload=>{insertions++;if(fail)return{error:{code:'NETWORK'}};row={snapshot:JSON.parse(JSON.stringify(payload.snapshot))};return race?{error:{code:'23505'}}:{error:null};}})};}
const args=(client,s=snapshot())=>({client,deviceId:device,expectedUserId:user,readCommitted:async()=>s,validate:d=>{if(!Array.isArray(d.history)||!Array.isArray(d.routines))throw Error('bad snapshot')}});
test('first checkpoint preserves all local fields and verifies remote',async()=>{const s=snapshot(),before=JSON.stringify(s),c=fake();assert.deepEqual(await cloud.firstCheckpoint(args(c,s)),{status:'verified',history:1,routines:1,active:true});assert.equal(JSON.stringify(s),before);assert.deepEqual(c.row.snapshot,s);});
test('identical snapshot retries without insertion',async()=>{const s=snapshot(),c=fake({snapshot:s});assert.equal((await cloud.firstCheckpoint(args(c,s))).status,'verified');assert.equal(c.insertions,0);});
test('existing different snapshot never overwritten',async()=>{const c=fake({snapshot:{...snapshot(),history:[]}});assert.equal((await cloud.firstCheckpoint(args(c))).status,'conflict');assert.equal(c.insertions,0);});
test('network error and wrong account leave local data unchanged',async()=>{const s=snapshot(),before=JSON.stringify(s);await assert.rejects(cloud.firstCheckpoint(args(fake(null,{fail:true}),s)));await assert.rejects(cloud.firstCheckpoint(args(fake(null,{account:device}),s)));assert.equal(JSON.stringify(s),before);});
test('duplicate insertion race verifies exact contents',async()=>{assert.equal((await cloud.firstCheckpoint(args(fake(null,{race:true})))).status,'verified');});
test('large and invalid local copies are refused, not truncated',()=>{assert.throws(()=>cloud.verifiedSnapshot({...snapshot(),version:1},()=>{}));assert.throws(()=>cloud.verifiedSnapshot({...snapshot(),media:['a'.repeat(10*1024*1024)]},()=>{}));});
test('object order ignored but array order preserved',()=>{assert.equal(cloud.canonical({b:2,a:1}),cloud.canonical({a:1,b:2}));assert.notEqual(cloud.canonical([1,2]),cloud.canonical([2,1]));});

const hash=async s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
function rolling(initial=snapshot(),{account=user}={}){
 let row=null,checkpoint=JSON.parse(JSON.stringify(initial)),writes=0,fail=false,lose=false;
 return {get row(){return row},get writes(){return writes},set fail(v){fail=v},set lose(v){lose=v},
 auth:{getUser:async()=>({data:{user:{id:account}}})},from(table){
  let revision,patch;const get=()=>table.endsWith('autosaves')?row:{snapshot:checkpoint};
  return {select(){return this},eq(k,v){if(k==='revision')revision=v;return this},maybeSingle:async()=>({data:get()}),
    async insert(p){if(fail)return{error:{code:'NETWORK'}};if(row)return{error:{code:'23505'}};writes++;row={...p,saved_at:'2026-12-17T09:00:00Z'};return {error:lose?{code:'NETWORK'}:null};},
    update(p){patch=p;return this},then(resolve){if(fail)return resolve({error:{code:'NETWORK'}});if(row.revision===revision){writes++;row={...row,...patch,previous_snapshot:row.snapshot};}resolve({error:lose?{code:'NETWORK'}:null});}
  };
 }};
}
async function autoArgs(client,s,initial,extras={}){return {...args(client,s),hash,initialDigest:await hash(cloud.canonical(initial)),rememberPending:async()=>{},...extras};}
test('automatic rolling backup verifies full snapshot, deduplicates, keeps previous',async()=>{
 const initial=snapshot(),c=rolling(initial),s={...initial,savedAt:10};const r=await cloud.automaticBackup(await autoArgs(c,s,initial));assert.equal(r.revision,1);assert.equal(c.writes,1);
 assert.equal((await cloud.automaticBackup(await autoArgs(c,{...s,savedAt:11},initial,{knownRevision:1}))).revision,1);assert.equal(c.writes,1);
 const newer={...s,savedAt:12,history:[...s.history,{name:'new'}]};
 assert.equal((await cloud.automaticBackup(await autoArgs(c,newer,initial,{knownRevision:1}))).revision,2);assert.deepEqual(c.row.snapshot,newer);assert.deepEqual(c.row.previous_snapshot,s);
 assert.equal((await cloud.automaticBackup(await autoArgs(c,{...s,savedAt:13},initial,{knownRevision:1}))).status,'conflict');assert.equal(c.writes,2);
});
test('automatic backup refuses wrong account, wrong checkpoint and empty local',async()=>{
 const s=snapshot();await assert.rejects(cloud.automaticBackup(await autoArgs(rolling(s,{account:device}),s,s)));
 await assert.rejects(cloud.automaticBackup(await autoArgs(rolling(s),s,{...s,history:[]})));
 const c=rolling(s),empty={version:2,history:[],routines:[],custom:[]};assert.equal((await cloud.automaticBackup(await autoArgs(c,empty,s))).status,'conflict');assert.equal(c.writes,0);
});
test('network loss leaves local contents unchanged and pending acknowledgement recoverable',async()=>{
 const s=snapshot(),c=rolling(s),first={...s,savedAt:10},before=JSON.stringify(first);let pending;c.lose=true;
 await assert.rejects(cloud.automaticBackup(await autoArgs(c,first,s,{rememberPending:async p=>{pending=p}})));assert.equal(JSON.stringify(first),before);assert.equal(c.writes,1);
 c.lose=false;const newer={...s,savedAt:11,history:[...s.history,{name:'new'}]};
 assert.equal((await cloud.automaticBackup(await autoArgs(c,newer,s,{knownPending:pending}))).revision,2);assert.equal(c.writes,2);
});