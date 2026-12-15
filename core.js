/* REPULSE 0.8: lógica pura para navegador y Node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RepulseCore=api;})(globalThis,function(){
'use strict';
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const num=(n,min=0,max=1e9)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const str=(s,max=3000)=>typeof s==='string'&&s.length<=max;
const imageOK=s=>typeof s==='string'&&s.length<=12000000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s);
function validateSnapshot(d,{builtinIds,days,seriesKinds}){
 if(!d||typeof d!=='object'||Array.isArray(d)||![1,2].includes(d.version)||!Array.isArray(d.custom)||!Array.isArray(d.routines)||!Array.isArray(d.history)||d.custom.length>10000||d.history.length>100000||d.routines.length>10000)throw Error('Formato o versión no compatible');
 const ids=new Set(builtinIds);for(const e of d.custom){if(!num(e.id,1,1e15)||ids.has(e.id)||!str(e.n,150)||!e.n.trim()||!str(e.m,80)||!str(e.e,80)||!['peso','reps','duración'].includes(e.type)||!str(e.notes??'')||!str(e.grip??'',100))throw Error('Ejercicio inválido');ids.add(e.id)}
 if(d.savedAt!=null&&!num(d.savedAt,0,1e15))throw Error('Fecha de guardado inválida');
 const setOK=s=>s&&num(s.w,0,100000)&&num(s.r,0,1000000)&&typeof s.done==='boolean'&&(s.kind==null||seriesKinds.includes(s.kind))&&(s.rir==null||num(s.rir,0,10))&&(s.rpe==null||num(s.rpe,1,10));
 const configOK=c=>c&&num(c.sets,1,30)&&Number.isInteger(c.sets)&&num(c.reps,0,1000000)&&num(c.rest,0,1800);
 const rs=new Set();for(const r of d.routines){if(!num(r.id,1,1e15)||rs.has(r.id)||!str(r.n,150)||!r.n.trim()||!str(r.folder,100)||!Array.isArray(r.ids)||!r.ids.length||r.ids.length>250||r.ids.some(id=>!ids.has(id))||(r.config!=null&&(!isRecord(r.config)||Object.entries(r.config).some(([id,c])=>!ids.has(Number(id))||!configOK(c)))))throw Error('Rutina inválida');rs.add(r.id)}
 for(const h of d.history){if(!str(h.n,150)||!str(h.date,80)||!str(h.detail,50000)||!num(h.finishedAt,1,1e15)||!num(h.duration,0,1000000)||!num(h.sets,0,1000000)||!num(h.volume,0,1e12)||!(h.kcal==null||num(h.kcal,0,1e9))||!Array.isArray(h.records)||h.records.length>10000||h.records.some(r=>!ids.has(r.id)||!str(r.name,150)||!['peso','reps','duración'].includes(r.type)||!num(r.w,0,100000)||!num(r.r,0,1000000)||!num(r.series,1,10000)||(r.kind!=null&&!seriesKinds.includes(r.kind))||(r.rir!=null&&!num(r.rir,0,10))||(r.rpe!=null&&!num(r.rpe,1,10))))throw Error('Historial inválido')}
 if(d.active!=null&&(!str(d.active.n,150)||!num(d.active.started,1,1e15)||!Array.isArray(d.active.items)||d.active.items.length>250||d.active.items.some(x=>!ids.has(x.id)||!Array.isArray(x.sets)||!x.sets.length||x.sets.length>1000||!x.sets.every(setOK)||(x.rest!=null&&!num(x.rest,0,1800))||(x.note!=null&&!str(x.note))||(x.group!=null&&!str(x.group,12)))))throw Error('Sesión activa inválida');
 if(!num(d.bodyWeight??0,0,500)||![3.5,6].includes(d.met??3.5)||!num(d.deadline??0,0,1e15))throw Error('Preferencias inválidas');
 if(!Array.isArray(d.measures??[])||(d.measures??[]).some(m=>!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||!num(m.weight,1,500)||!['waist','chest','arm','hip','thigh'].every(k=>m[k]==null||num(m[k],1,300))))throw Error('Medidas inválidas');
 if(!Array.isArray(d.media??[])||(d.media??[]).some(a=>!Array.isArray(a)||!ids.has(a[0])||!imageOK(a[1]))||!Array.isArray(d.progressPics??[])||(d.progressPics??[]).some(p=>!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!imageOK(p.url)))throw Error('Imágenes inválidas');
 if(d.plan&&(typeof d.plan!=='object'||Array.isArray(d.plan)||Object.entries(d.plan).some(([k,v])=>!days.includes(k)||!rs.has(v))))throw Error('Plan inválido');
 return d;
}

// Only untouched, unreferenced factory templates from older builds are removed.
function removeUnusedStarterRoutines(d){
 const examples=[{id:1,n:'Torso A',folder:'Fuerza',ids:[1,3,6]},{id:2,n:'Pierna A',folder:'Fuerza',ids:[4,7]}];
 if(d.starterCleanup===true)return d.routines;
 const used=new Set(Object.values(d.plan||{}));
 return d.routines.filter(r=>!examples.some(e=>r.id===e.id&&r.n===e.n&&r.folder===e.folder&&Array.isArray(r.ids)&&r.ids.length===e.ids.length&&r.ids.every((id,i)=>id===e.ids[i])&&Object.keys(r).every(k=>Object.hasOwn(e,k))&&!used.has(r.id)&&d.active?.n!==r.n&&!d.history.some(h=>h.n===r.n)));
}
function token(d){return d==null?null:typeof d.revision==='string'&&d.revision?d.revision:'legacy:'+String(d.savedAt||0)}
function chooseSnapshot(local,stored){return stored&&(!local||(stored.savedAt||0)>=(local.savedAt||0))?stored:local}
function nextStamp(previous,now=Date.now()){return Math.max(now,(previous||0)+1)}
function nextId(used,now=Date.now()){let id=Math.max(1,now);while(used.has(id))id++;return id}
function workoutTotals(active,exercises){const types=new Map(exercises.map(e=>[e.id,e.type]));let all=0,count=0,vol=0;for(const item of active?.items||[]){for(const s of item.sets){all++;if(s.done&&s.r>0){count++;if(types.get(item.id)==='peso')vol+=s.w*s.r;}}}return {count,vol:Math.round(vol*1000)/1000,all}}
function isCardio(e){return e?.m==='Cardio'&&e?.type==='duración'}
function cardioSeconds(records,exercises){const ids=new Set(exercises.filter(isCardio).map(e=>e.id));return (records||[]).filter(r=>ids.has(r.id)&&r.type==='duración').reduce((n,r)=>n+(Number(r.r)||0),0)}
function energyEstimate(minutes,weight,strengthMet,records,exercises){if(!num(weight,1,500)||!num(minutes,0,1000000))return null;const byId=new Map(exercises.filter(isCardio).map(e=>[e.id,e]));let cardio=0,energy=0;for(const r of records||[]){if(!byId.has(r.id)||r.type!=='duración'||!num(r.r,0,1000000))continue;const duration=r.r/60;cardio+=duration;energy+=duration*({334:5.5,339:3.5,340:8,333:4,335:5,336:6,337:6,338:6,341:8,342:6}[r.id]||5)}return Math.round((energy+Math.max(0,minutes-cardio)*strengthMet)*3.5*weight/200)}
function estimate1RM(w,r){return num(w,0,100000)&&Number.isInteger(r)&&r>=1&&r<=10?(r===1?w:w*(1+r/30)):0}
function latestByExercise(history){const result=new Map();for(const h of history){const per=new Map();for(const r of h.records||[]){const key=r.id+':'+r.type;if(!per.has(key))per.set(key,[]);per.get(key).push(r)}for(const [key,records] of per){if(!result.has(key)||(h.finishedAt||0)>(result.get(key).session.finishedAt||0))result.set(key,{session:h,records});}}return result}
function decodeRoutine(input){let raw=String(input??'').trim();if(raw.includes('#routine='))raw=raw.split('#routine=').at(-1);else if(raw.startsWith('REPULSE1:'))raw=raw.slice(9);else throw Error('Formato');if(!/^[A-Za-z0-9_-]+$/.test(raw)||raw.length>80000)throw Error('Formato');const text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(raw.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));const d=JSON.parse(text);const vt=(x,max)=>str(x,max)&&x.trim().length>0;const configOK=c=>isRecord(c)&&Number.isInteger(c.sets)&&num(c.sets,1,30)&&num(c.reps,0,1000000)&&num(c.rest,0,1800);if(!isRecord(d)||d.v!==1||!vt(d.n,150)||!Array.isArray(d.items)||d.items.length<1||d.items.length>100||!d.items.every(x=>isRecord(x)&&vt(x.n,150)&&vt(x.m,80)&&vt(x.e,80)&&['peso','reps','duración'].includes(x.type)&&(x.config==null||configOK(x.config))&&(x.notes==null||str(x.notes))&&(x.grip==null||str(x.grip,100))))throw Error('Datos');return d}
return Object.freeze({num,str,imageOK,validateSnapshot,removeUnusedStarterRoutines,token,chooseSnapshot,nextStamp,nextId,workoutTotals,isCardio,cardioSeconds,energyEstimate,estimate1RM,latestByExercise,decodeRoutine});
});
