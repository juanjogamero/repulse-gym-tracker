import webpush from "npm:web-push@3.6.7";
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const origin="https://juanjogamero.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"content-type,x-repulse-cron","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
const secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db=createClient(Deno.env.get("SUPABASE_URL")!,secret,{auth:{persistSession:false}});
async function config(){const r=await db.from("repulse_push_config").select("*").eq("id",1).single();if(r.error)throw r.error;if(r.data.vapid_public)return r.data;const k=webpush.generateVAPIDKeys();const u=await db.from("repulse_push_config").update({vapid_public:k.publicKey,vapid_private:k.privateKey}).eq("id",1).is("vapid_public",null);if(u.error)throw u.error;const fresh=await db.from("repulse_push_config").select("*").eq("id",1).single();if(fresh.error||!fresh.data.vapid_public)throw Error("config");return fresh.data;}
const enc=new TextEncoder();
async function hash(t:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(t))),x=>x.toString(16).padStart(2,"0")).join("")}
function subValid(s:any){try{const u=new URL(s.endpoint);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&s.endpoint.length<=2048&&(u.hostname==="fcm.googleapis.com"||u.hostname==="updates.push.services.mozilla.com"||u.hostname==="web.push.apple.com"||u.hostname.endsWith(".push.apple.com")||u.hostname==="wns.windows.com"||u.hostname.endsWith(".notify.windows.com"))&&typeof s.keys?.p256dh==="string"&&/^[A-Za-z0-9_-]{87}$/.test(s.keys.p256dh)&&typeof s.keys?.auth==="string"&&/^[A-Za-z0-9_-]{22}$/.test(s.keys.auth)}catch{return false}}
const messages=["Cada sesión cuenta. ¡A por tu siguiente objetivo!","La constancia vale más que la perfección.","Entrena a tu ritmo. El progreso se construye día a día.","Hoy es una oportunidad para moverte y cuidarte.","Descansar también forma parte del progreso.","Compite contigo, no con los demás.","Una buena técnica vale más que una repetición extra."];
async function send(row:any,c:any,test:boolean){if(!subValid(row.subscription))return false;try{await webpush.sendNotification(row.subscription,JSON.stringify({title:"REPULSE",body:test?"¡Prueba recibida! Cada entrenamiento cuenta.":messages[Math.floor(Date.now()/86400000)%messages.length],tag:test?"repulse-test":"repulse-daily"}),{vapidDetails:{subject:"https://juanjogamero.github.io/repulse-gym-tracker/",publicKey:c.vapid_public,privateKey:c.vapid_private},TTL:3600,timeout:8000});return true}catch(e:any){if([404,410].includes(e.statusCode))await db.from("repulse_push_devices").delete().eq("token_hash",row.token_hash).eq("endpoint",row.endpoint);return false}}
function status(row:any){return {registered:!!row,testSent:!!row?.test_sent_at,daily:!!row?.daily_enabled}}
Deno.serve(async req=>{try{
if(req.method==="OPTIONS")return reply(200,{});
if(req.method!=="POST")return reply(405,{error:"Método no permitido"});
const len=Number(req.headers.get("content-length")||0);if(len>8192)return reply(413,{error:"Petición demasiado grande"});
const raw=await req.text();if(raw.length>8192)return reply(413,{error:"Petición demasiado grande"});let b:any;try{b=JSON.parse(raw)}catch{return reply(400,{error:"Petición inválida"})}
if(b.action==="daily"){const c=await config();if(req.headers.get("x-repulse-cron")!==c.cron_token)return reply(403,{error:"No autorizado"});const hh=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());if(hh<"17:30"||hh>"17:39")return reply(200,{sent:0});const {data,error}=await db.rpc("repulse_push_claim_daily");if(error)throw error;let sent=0;for(let i=0;i<data.length;i+=10){const result=await Promise.all(data.slice(i,i+10).map((r:any)=>send(r,c,false)));sent+=result.filter(Boolean).length}return reply(200,{sent})}
if(req.headers.get("origin")!==origin)return reply(403,{error:"Origen no permitido"});
if(b.action==="key"){const c=await config();return reply(200,{publicKey:c.vapid_public})}
if(typeof b.token!=="string"||!/^[a-f0-9]{64}$/.test(b.token))return reply(400,{error:"Dispositivo inválido"});
const h=await hash(b.token);
if(b.action==="register"){if(!subValid(b.subscription))return reply(400,{error:"Suscripción no compatible"});const s={endpoint:b.subscription.endpoint,expirationTime:null,keys:{p256dh:b.subscription.keys.p256dh,auth:b.subscription.keys.auth}};const {data,error}=await db.rpc("repulse_push_register",{p_hash:h,p_endpoint:s.endpoint,p_subscription:s});if(error)throw error;if(!data)return reply(409,{error:"No se pudo registrar el dispositivo"});}
const {data:row,error}=await db.from("repulse_push_devices").select("*").eq("token_hash",h).maybeSingle();if(error)throw error;
if(b.action==="status"||b.action==="register")return reply(200,status(row));
if(!row)return reply(404,{error:"Activa las notificaciones primero"});
if(b.action==="disable"){const r=await db.from("repulse_push_devices").delete().eq("token_hash",h);if(r.error)throw r.error;return reply(200,status(null))}
if(b.action==="test"){const claim=await db.rpc("repulse_push_claim_test",{p_hash:h});if(claim.error)throw claim.error;if(!claim.data.length)return reply(429,{error:"Espera un minuto. Máximo tres pruebas diarias."});const c=await config();if(!await send(claim.data[0],c,true))return reply(502,{error:"No se pudo enviar. Comprueba el permiso."});const r=await db.from("repulse_push_devices").update({test_sent_at:new Date().toISOString()}).eq("token_hash",h).eq("endpoint",row.endpoint);if(r.error)throw r.error;return reply(200,{...status(row),testSent:true})}
if(b.action==="confirm"){if(!row.test_sent_at)return reply(409,{error:"Envía primero una prueba"});const r=await db.from("repulse_push_devices").update({test_accepted:true,daily_enabled:true}).eq("token_hash",h).eq("endpoint",row.endpoint);if(r.error)throw r.error;return reply(200,{...status(row),daily:true})}
if(b.action==="pause"){const r=await db.from("repulse_push_devices").update({daily_enabled:false}).eq("token_hash",h);if(r.error)throw r.error;return reply(200,{...status(row),daily:false})}
return reply(400,{error:"Acción inválida"});
}catch{return reply(500,{error:"Servicio temporalmente no disponible"})}});
