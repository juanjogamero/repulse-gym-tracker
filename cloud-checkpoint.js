/* REPULSE v0.18: first checkpoint migration primitive. No local writes or automatic restore. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RepulseCloudCheckpoint=api;})(globalThis,function(){
'use strict';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES=10*1024*1024;
function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';}
function verifiedSnapshot(snapshot,validate){const serialized=JSON.stringify(snapshot);if(typeof serialized!=='string')throw Error('Copia local no disponible');const frozen=JSON.parse(serialized);
 if(frozen.version!==2)throw Error('Versión local no compatible');
 validate(frozen);
 if(new TextEncoder().encode(serialized).length>MAX_BYTES)throw Error('La copia supera el límite técnico. Se conserva localmente.');
 return frozen;}
async function firstCheckpoint({client,deviceId,readCommitted,validate,expectedUserId}){
 if(!UUID.test(deviceId)||!UUID.test(expectedUserId))throw Error('Identidad del dispositivo o cuenta no válida');
 if(typeof readCommitted!=='function'||typeof validate!=='function')throw Error('No se puede comprobar el guardado local');
 const verifyUser=async()=>{const {data,error}=await client.auth.getUser();if(error||data?.user?.id!==expectedUserId)throw Error('La cuenta ha cambiado o no está autenticada');};
 await verifyUser();
 const snapshot=verifiedSnapshot(await readCommitted(),validate);
 const table=()=>client.from('repulse_cloud_checkpoints');
 const read=async()=>{const {data,error}=await table().select('snapshot').eq('user_id',expectedUserId).eq('device_id',deviceId).maybeSingle();if(error)throw Error('No se pudo verificar la copia remota');return data;};
 const verify=async row=>{await verifyUser();if(!row||canonical(row.snapshot)!==canonical(snapshot))return {status:'conflict'};return {status:'verified',history:snapshot.history.length,routines:snapshot.routines.length,active:!!snapshot.active};};
 const existing=await read();if(existing)return verify(existing);
 await verifyUser();
 const {error}=await table().insert({user_id:expectedUserId,device_id:deviceId,snapshot});
 if(error&&error.code!=='23505')throw Error('No se pudo completar la copia remota; los datos locales no se han modificado');
 return verify(await read());
}
function content(snapshot){const {savedAt,revision,...data}=snapshot;return canonical(data);}
async function automaticBackup({client,deviceId,expectedUserId,readCommitted,validate,knownRevision=null,knownPending=null,rememberPending,initialDigest,hash,guard=()=>true}){
 if(!UUID.test(deviceId)||!UUID.test(expectedUserId)||!guard())throw Error('Vinculación no válida');
 const verifyUser=async()=>{const {data,error}=await client.auth.getUser();if(error||data?.user?.id!==expectedUserId||!guard())throw Error('La cuenta o vinculación ha cambiado');};
 await verifyUser();
 const snapshot=verifiedSnapshot(await readCommitted(),validate);
 const fingerprint=await hash(content(snapshot));
 const query=()=>client.from('repulse_cloud_autosaves');
 const filter=q=>q.eq('user_id',expectedUserId).eq('device_id',deviceId);
 const read=async()=>{const {data,error}=await filter(query().select('revision,snapshot,saved_at')).maybeSingle();if(error)throw Error('No se pudo consultar la copia automática');return data;};
 const result=async row=>{await verifyUser();if(!row||content(row.snapshot)!==content(snapshot))return {status:'conflict'};return {status:'verified',revision:Number(row.revision),savedAt:row.saved_at,digest:fingerprint};};
 const row=await read();
 if(row){validate(row.snapshot);if(content(row.snapshot)===content(snapshot))return result(row);}
 if(row){
  const revision=Number(row.revision);
  const ownPending=knownPending?.revision===revision&&knownPending.digest===await hash(content(row.snapshot));
  if(!Number.isSafeInteger(revision)||(!ownPending&&revision!==knownRevision)||Number(snapshot.savedAt)<Number(row.snapshot.savedAt))return {status:'conflict'};
  if(!hasData(snapshot)&&hasData(row.snapshot))return {status:'conflict'};
 }else{
  if(knownRevision!==null)return {status:'conflict'};
  const {data,error}=await client.from('repulse_cloud_checkpoints').select('snapshot').eq('user_id',expectedUserId).eq('device_id',deviceId).maybeSingle();
  if(error||!data?.snapshot||await hash(canonical(data.snapshot))!==initialDigest)throw Error('No se pudo verificar la copia inicial protegida');
  validate(data.snapshot);if(!hasData(snapshot)&&hasData(data.snapshot))return {status:'conflict'};
 }
 await verifyUser();
 const next=row?Number(row.revision)+1:1;
 await rememberPending({revision:next,digest:fingerprint});
 if(!guard())throw Error('Vinculación modificada');
 const payload={revision:next,snapshot};
 const write=row?await filter(query().update(payload)).eq('revision',row.revision):await query().insert({...payload,user_id:expectedUserId,device_id:deviceId});
 if(write.error&&write.error.code!=='23505')throw Error('No se pudo guardar en la nube; la copia local se conserva');
 return result(await read());
}
function hasData(s){return !!(s.active||s.history.length||s.routines.length||s.custom.length||s.measures?.length||s.media?.length||s.progressPics?.length||Object.keys(s.plan||{}).length||s.bodyWeight);}
return Object.freeze({canonical,content,verifiedSnapshot,firstCheckpoint,automaticBackup});
});
