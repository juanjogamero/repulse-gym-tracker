/* PWA updates: detect new controller, offer explicit reload only after saving. */
if('serviceWorker' in navigator&&window.isSecureContext){
 const panel=document.querySelector('#updateNotice'),button=document.querySelector('#applyUpdate');let registration,reloading=false,hadController=!!navigator.serviceWorker.controller;
 const offer=()=>{if(panel)panel.hidden=false};
 const check=()=>registration?.update().catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloading)offer();hadController=!!navigator.serviceWorker.controller});
 window.addEventListener('load',async()=>{try{registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});if(registration.waiting)offer();registration.addEventListener('updatefound',()=>{const worker=registration.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)offer()})});check();}catch(e){console.warn('REPULSE: offline no disponible',e)}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
 button?.addEventListener('click',async()=>{if(reloading)return; if(typeof view!=='undefined'&&view==='Editar rutina'){notify('Guarda o cancela la edición antes de actualizar.');return}if(typeof ready==='undefined'||!ready)return;button.disabled=true;try{const ok=await saveLocal();if(!ok){notify('No se pudo confirmar el guardado. Exporta una copia antes de actualizar.');return}reloading=true;if(registration?.waiting){const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));registration.waiting.postMessage({type:'REPULSE_ACTIVATE_UPDATE'});await changed}location.reload()}catch(e){reloading=false;notify('No se pudo actualizar. Vuelve a abrir REPULSE.')}finally{button.disabled=false}});
}
