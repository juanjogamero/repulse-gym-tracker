/* REPULSE v0.19: verified first checkpoint and automatic rolling backup. No automatic restore or live sync. */
'use strict';
const repulseCloud=(()=>{
 const url='https://eladrccmstfxanpixyhm.supabase.co',key="sb_publishable_QO8Nu27nGN1IpmlL8T-HSQ_Lv0i66ON",returnTo='https://juanjogamero.github.io/repulse-gym-tracker/',markKey='repulse-cloud-installation-v1';
 let client=null,user=null,busy=false,checking=true,message='',markerError=false;
 let autoTimer=null,autoRunning=false,autoStatus='',autoBlocked=false,autoDirty=false,lastAutoAttempt=0;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function readMarker(){try{const raw=localStorage.getItem(markKey);if(!raw)return null;const m=JSON.parse(raw);if(!m||typeof m.userId!=='string'||typeof m.deviceId!=='string')throw Error('marker');return m}catch(e){markerError=true;return null}}
 function writeMarker(m){localStorage.setItem(markKey,JSON.stringify(m));if(localStorage.getItem(markKey)!==JSON.stringify(m))throw Error('No se pudo vincular este dispositivo de forma segura.');}
 function sameMarker(m){const current=readMarker();return !markerError&&current?.userId===m.userId&&current?.deviceId===m.deviceId;}
 const button=(label,action,style='ghost')=>'<button type="button" class="'+style+'" data-cloud-action="'+action+'" '+(busy||checking||autoRunning?'disabled':'')+'>'+label+'</button>';
 function body(){
  const m=readMarker(); let html='<h2>Cuenta y copia en la nube</h2><p class="muted">Guardado local y copia automática privada en la nube. La primera copia queda protegida. La sincronización entre dispositivos aún no está activa.</p>';
  if(checking)html+='<p class="muted" role="status">Comprobando cuenta…</p>';
  else if(!client)html+='<p role="status">Conexión de cuenta no disponible. Tus entrenamientos siguen guardándose aquí.</p>';
  else if(!user)html+=button('Continuar con Google','login','primary')+(m?'<p class="muted subtle">Este dispositivo ya está vinculado a una cuenta. Inicia sesión con esa misma cuenta.</p>':'');
  else {html+='<p>Cuenta: <strong>'+escape(user.email||'Google')+'</strong></p>';
   if(markerError)html+='<p role="alert">No se puede comprobar la vinculación local. No se realizará ninguna copia.</p>';
   else if(m&&m.userId!==user.id)html+='<p role="alert">Este dispositivo está vinculado a otra cuenta. No se enviará ni mezclará ningún dato. Cierra sesión y usa la cuenta correcta.</p>';
   else if(m?.verified)html+='<p role="status">✓ Primera copia verificada: '+escape(m.history)+' entrenamientos y '+escape(m.routines)+' rutinas. </p><p role="status" aria-live="polite">'+escape(autoStatus||(m.autoSavedAt?'Última copia automática: '+formatDate(m.autoSavedAt):'Preparando copia automática…'))+'</p>'+button('Guardar ahora','autosave')+button('Verificar copia inicial','verify');
   else html+=button('Crear primera copia segura','backup','primary')+'<p class="muted subtle">Confirma la cuenta y revisa el número de registros. Después, se guardarán copias automáticas privadas de estos datos, incluidas las fotos personales, si existen.</p>';
   html+=button('Cerrar sesión','logout');
  }
  if(message)html+='<p role="status" aria-live="polite">'+escape(message)+'</p>';
  return html;
 }
 function redraw(){const el=document.querySelector('#cloud-settings');if(el)el.innerHTML=body();}
 function panel(){return '<section id="cloud-settings" class="panel data-panel">'+body()+'</section>'}
 async function refresh(){if(!client)return;checking=true;redraw();try{const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session){user=null;return;}const verified=await client.auth.getUser();if(verified.error||!verified.data.user?.email){user=null;message='No pudimos verificar la cuenta. Comprueba tu conexión.';return;}user=verified.data.user;}catch(e){user=null;message='No pudimos comprobar la cuenta. Los datos locales siguen disponibles.';}finally{checking=false;redraw();scheduleAuto();}}
 function stripMeta(d){const {savedAt,revision,...rest}=d;return rest;}
 async function committed(){
  if(!ready||writeBlocked||restoring())throw Error('El guardado local no está confirmado. Vuelve a abrir REPULSE antes de continuar.');
  if(!(await saveLocal()))throw Error('No se pudo confirmar el guardado local.');
  await pendingWrite;if(writeBlocked||!storageOK||pendingCount)throw Error('El guardado local todavía no está confirmado.');
  let persisted=null,mirror=null;
  try{if(db)persisted=await dbRead();}catch(e){}
  try{const raw=currentLocal();if(raw)mirror=JSON.parse(raw);}catch(e){}
  const chosen=RepulseCore.chooseSnapshot(mirror,persisted);
  if(!chosen||!chosen.savedAt||writeBlocked||!storageOK)throw Error('No se pudo leer una copia local válida.');
  validated(chosen);
  if(RepulseCloudCheckpoint.canonical(stripMeta(chosen))!==RepulseCloudCheckpoint.canonical(stripMeta(snapshot())))throw Error('Los datos guardados no coinciden con la sesión visible. Vuelve a abrir REPULSE.');
  return RepulseCloudCheckpoint.verifiedSnapshot(chosen,validated);
 }
 function restoring(){return typeof restoreBusy!=='undefined'&&restoreBusy;}
 async function action(name){
  if(busy||checking||autoRunning||!client)return;if(name==='autosave'){autoBlocked=false;clearTimeout(autoTimer);autoTimer=null;return runAuto(true);}busy=true;message='';redraw();
  try{
   if(name==='login'){
    if(!ready||writeBlocked||!(await saveLocal()))throw Error('No se ha confirmado el guardado local. No se iniciará sesión.');
    const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:returnTo,queryParams:{prompt:'select_account'}}});if(error)throw Error('No se pudo iniciar sesión con Google.');
   }else if(name==='logout'){
    const {error}=await client.auth.signOut({scope:'local'});if(error)throw Error('No se pudo cerrar sesión.');user=null;message='Sesión cerrada. Los datos del móvil no se han borrado.';
   }else if(name==='backup'||name==='verify'){
    if(!user||!user.email)throw Error('Inicia sesión con Google primero.');
    const uid=user.id;let m=readMarker();if(markerError||m&&m.userId!==uid)throw Error('La vinculación de este dispositivo no coincide con la cuenta.');
    if(name==='verify'){
      if(!m?.verified)throw Error('Todavía no hay una copia verificada.');
      const {data,error}=await client.from('repulse_cloud_checkpoints').select('snapshot').eq('user_id',uid).eq('device_id',m.deviceId).maybeSingle();
      if(error||!data?.snapshot)throw Error('No se pudo verificar la copia remota.');
      validated(data.snapshot);
      const hash=await digest(data.snapshot);
      if(hash!==m.digest)throw Error('La copia remota no coincide con la primera copia verificada.');
      message='Copia inicial remota verificada de nuevo. No se ha modificado el móvil.';return;
    }
    const d=await committed();const h=d.history.length,r=d.routines.length,p=(d.progressPics||[]).length+(d.media||[]).length;
    if(!confirm('Cuenta: '+user.email+'\nEntrenamientos: '+h+'\nRutinas: '+r+'\nSesión activa: '+(d.active?'sí':'no')+'\nImágenes personales: '+p+'\n\nConfirma que estos datos te pertenecen y deseas guardar una copia privada en Supabase. No se sustituirá ningún dato local. Después se activarán las copias automáticas privadas cuando haya conexión y la app esté abierta.')){message='Copia cancelada.';return;}
    const v=await client.auth.getUser();if(v.error||v.data.user?.id!==uid)throw Error('La cuenta ha cambiado. No se enviará la copia.');
    if(!m){if(!crypto?.randomUUID)throw Error('No se puede generar un identificador seguro.');m={userId:uid,deviceId:crypto.randomUUID()};if(readMarker()||markerError)throw Error('Otra ventana ha vinculado el dispositivo.');writeMarker(m);}
    if(!sameMarker(m))throw Error('La vinculación ha cambiado. No se enviará la copia.');
    const result=await RepulseCloudCheckpoint.firstCheckpoint({client,deviceId:m.deviceId,expectedUserId:uid,validate:validated,readCommitted:async()=>{if(!sameMarker(m))throw Error('Vinculación modificada.');const actual=await committed();if(RepulseCloudCheckpoint.canonical(actual)!==RepulseCloudCheckpoint.canonical(d))throw Error('Los datos cambiaron durante la confirmación. Inténtalo otra vez.');return d;}});
    if(result.status!=='verified')throw Error('Ya existe una primera copia distinta. No se ha sobrescrito. Conserva tus datos locales y solicita ayuda.');
    if(!sameMarker(m))throw Error('La vinculación cambió. La copia local no se ha modificado.');
    writeMarker({...m,verified:true,history:h,routines:r,digest:await digest(d)});
    message='Primera copia verificada. Tus datos originales se conservan.';
   }
  }catch(e){message=e?.message&&name!=='login'?String(e.message).slice(0,350):'No se pudo completar la conexión. Los datos locales no se han borrado.';}
  finally{busy=false;redraw();scheduleAuto();}
 }
 async function digest(d){return hashText(RepulseCloudCheckpoint.canonical(d));}
 async function hashText(value){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
 function formatDate(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('es-ES'):'fecha no disponible';}
 function eligible(){const m=readMarker();return !markerError&&!!client&&!!user&&m?.verified&&m.userId===user.id&&ready&&!writeBlocked&&!restoring();}
 function scheduleAuto(delay=5000){if(!eligible()||autoBlocked)return;autoDirty=true;if(autoTimer||autoRunning||busy||checking)return;autoTimer=setTimeout(()=>{autoTimer=null;runAuto();},Math.max(delay,15000-(Date.now()-lastAutoAttempt)));}
 async function runAuto(force=false){
  if(!eligible()||autoRunning||busy||checking||autoBlocked)return;
  if(navigator.onLine===false){autoStatus='Sin conexión. Los cambios se guardan en este dispositivo; se reintentará al conectar.';redraw();return;}
  autoRunning=true;autoDirty=false;lastAutoAttempt=Date.now();let retry=false;
  const m=readMarker(),uid=user.id,guard=()=>user?.id===uid&&sameMarker(m)&&!writeBlocked&&!restoring();
  try{
   const d=await committed(),hash=await hashText(RepulseCloudCheckpoint.content(d));
   if(!force&&m.autoDigest===hash&&!m.autoPending){autoStatus='Copia automática al día: '+formatDate(m.autoSavedAt);return;}
   autoStatus='Guardando copia automática…';redraw();
   const result=await RepulseCloudCheckpoint.automaticBackup({client,deviceId:m.deviceId,expectedUserId:uid,readCommitted:async()=>d,validate:validated,knownRevision:m.autoRevision??null,knownPending:m.autoPending??null,initialDigest:m.digest,hash:hashText,guard,rememberPending:async pending=>{if(!guard())throw Error('Vinculación modificada');writeMarker({...readMarker(),autoPending:pending});}});
   if(result.status!=='verified'){autoBlocked=true;autoStatus='Copia automática pausada: hay una versión distinta o faltan datos locales. Conserva tus datos y solicita ayuda.';return;}
   if(!guard())throw Error('Vinculación modificada');
   writeMarker({...readMarker(),autoRevision:result.revision,autoDigest:result.digest,autoSavedAt:result.savedAt,autoPending:null});
   autoStatus='Copia automática al día: '+formatDate(result.savedAt);
  }catch(e){autoStatus='Copia automática pendiente. '+String(e?.message||'No se pudo conectar').slice(0,200)+'. Los datos locales se conservan.';retry=true;}
  finally{autoRunning=false;redraw();if(retry)scheduleAuto(60000);else if(autoDirty)scheduleAuto();}
 }
 window.addEventListener('repulse-local-committed',()=>{if(eligible()&&!autoBlocked){autoStatus='Cambios locales pendientes de copia automática…';redraw();}scheduleAuto();});
 window.addEventListener('online',()=>{if(client&&!busy)refresh();else scheduleAuto(0);});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')scheduleAuto(0);});
 function init(){try{client=globalThis.supabase?.createClient(url,key,{auth:{flowType:'pkce',storageKey:'repulse-cloud-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})||null;}catch(e){client=null;}
 if(!client){checking=false;redraw();return;}client.auth.onAuthStateChange(()=>{setTimeout(()=>{if(!busy&&!autoRunning)refresh();},0)});refresh();}
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-cloud-action]');if(b){e.preventDefault();action(b.dataset.cloudAction);}});
 document.addEventListener('DOMContentLoaded',init,{once:true});
 return Object.freeze({panel});
})();
