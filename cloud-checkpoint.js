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
return Object.freeze({canonical,verifiedSnapshot,firstCheckpoint});
});
