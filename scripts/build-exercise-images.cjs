/* Build only selected, licensed in-app visual references. No runtime network dependency. */
'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const manifest=require('../media-sources.json');
const root=path.resolve(__dirname,'..');
const poses=['start','mid','peak','end','main','hold'];
const labels={start:'Posición inicial',mid:'Posición intermedia',peak:'Posición final',end:'Posición final',main:'Referencia visual',hold:'Posición mantenida'};
async function download(url,expected,ext){
 let last;for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw new Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length<500||b.length>2*1024*1024)throw Error('Invalid image size');if(ext==='webp'&&(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'))throw Error('Invalid WebP');if(ext==='svg'){const s=b.toString('utf8');if(!s.includes('<svg')||/<script|<foreignObject|\son[a-z]+\s*=|(?:href|src)\s*=/i.test(s)||!expected||crypto.createHash('sha256').update(b).digest('hex')!==expected)throw Error('Invalid SVG or hash');}return b;}catch(e){last=e;if(attempt<2)await new Promise(r=>setTimeout(r,500*(attempt+1)));}}throw new Error(url+': '+last.message)
}
(async()=>{
 await fs.mkdir(path.join(root,'media'),{recursive:true});
 const out={},tasks=[],cache=[];
 for(const [id,e] of Object.entries(manifest.entries)){
  if(!/^\d+$/.test(id)||!manifest.sources[e.provider]||!e.images.length)throw Error('Invalid entry '+id);
  const source=manifest.sources[e.provider];out[id]={provider:e.provider,slug:e.slug,images:[]};
  for(const image of [...e.images].sort((a,b)=>poses.indexOf(a.pose)-poses.indexOf(b.pose))){
   if(!poses.includes(image.pose)||! /^(?:images\/[a-zA-Z0-9_\/.-]+\.webp|svg\/[a-zA-Z0-9_-]+\.svg)$/.test(image.path)||image.path.includes('..'))throw Error('Invalid path '+id);
   const ext=path.extname(image.path).slice(1);const name='media/'+id+'-'+image.pose+'.'+ext;const url='https://raw.githubusercontent.com/'+source.repo+'/'+source.rev+'/'+image.path;
   tasks.push({name,url,ext,expected:image.sha256});cache.push('./'+name);out[id].images.push({url:'./'+name,label:labels[image.pose]});
  }
 }
 let cursor=0;await Promise.all(Array.from({length:12},async()=>{while(cursor<tasks.length){const t=tasks[cursor++];const b=await download(t.url,t.expected,t.ext);await fs.writeFile(path.join(root,t.name),b)}}));
 await fs.writeFile(path.join(root,'exercise-media-f.js'),'/* Selected licensed exercise illustrations. See media-sources.json and README. */\nconst repulseIllustrations='+JSON.stringify(out)+';\n');
 await fs.writeFile(path.join(root,'media-cache.js'),'const MEDIA_CACHE_PATHS='+JSON.stringify(cache)+';\n');
 console.log('Integrated '+Object.keys(out).length+' exercises / '+tasks.length+' image assets');
})().catch(e=>{console.error(e);process.exitCode=1});
