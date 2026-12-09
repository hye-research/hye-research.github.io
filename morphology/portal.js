'use strict';
const $=id=>document.getElementById(id),copy={zh:{title:'自监督形态 · 射电源、猫、人脸与穿搭',intro:'射电源、猫、人脸表情与穿搭聚类实验。请输入访问密码。',label:'访问密码',unlock:'解锁',note:'解锁后可切换四个实验；人脸仅提供汇总结果，完整图库请联系导师。审核进度仅保存在当前浏览器。',loading:'正在下载并解密图库，请稍候…',wrong:'密码不正确，或加密文件损坏。请重试。',network:'无法下载图库，请检查网络后重试。',unsupported:'此浏览器不支持所需的安全解密功能，请使用较新版浏览器。'},en:{title:'Self-learning morphology: radio, cats, faces & lookbooks',intro:'Radio-source, cat-photo, facial-expression and lookbook clustering. Enter the access password.',label:'Access password',unlock:'Unlock',note:'Switch between four experiments after unlocking. For the full face gallery, contact the supervisor. Review progress stays in this browser.',loading:'Downloading and decrypting the gallery…',wrong:'Incorrect password or damaged encrypted file. Please try again.',network:'Could not download the gallery. Check your connection and retry.',unsupported:'This browser does not support the required secure decryption. Please use a recent browser.'}};
let lang='zh',files=null,assets={},activeURL=null,opening=false,sessionKey=null,sessionSalt=null,navigating=false;
function language(value){lang=value;const c=copy[lang];document.documentElement.lang=lang==='zh'?'zh-CN':'en';for(const id of ['title','intro','note'])$(id).textContent=c[id];$('password-label').textContent=c.label;$('unlock').textContent=c.unlock;document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));$('status').textContent=''}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>language(b.dataset.lang));language(navigator.language.startsWith('zh')?'zh':'en');
const bytes=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
async function openPage(target){
 if(navigating)return;
 if($('app').contentWindow?.__MORPH_CAN_LEAVE__&&!$('app').contentWindow.__MORPH_CAN_LEAVE__())return;
 const [name,query='']=target.split('?');
 if(!/^lookbook\/(?:index|products)\.html$/.test(name)&&name!=='faces/index.html'&&!/^(?:index|gallery)(?:\.en)?\.html$/.test(name)&&!/^cats-(?:pretrained|cropped|padded)\/index\.html$/.test(name))return;
 navigating=true;$('nav-radio').disabled=true;$('nav-cats').disabled=true;$('nav-faces').disabled=true;$('nav-lookbook').disabled=true;
 try{
 if(!files?.[name]&&(name.startsWith('cats-')||name==='faces/index.html'||name.startsWith('lookbook/'))){
  $('workspace-status').textContent=lang==='zh'?'正在下载并解密实验…':'Downloading and decrypting experiment…';
  const response=await fetch(name.split('/')[0]+'.bin');if(!response.ok)throw Error('download');
  const buffer=new Uint8Array(await response.arrayBuffer());if(!buffer.slice(0,16).every((v,i)=>v===sessionSalt[i]))throw Error('Archive version mismatch; reload');
  const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:buffer.slice(16,28)},sessionKey,buffer.slice(28));
  const payload=JSON.parse(await new Response(new Blob([decrypted]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  if(payload.version!==1)throw Error('version');Object.assign(files,payload.files);registerAssets(payload.files);
 }
 if(!files?.[name])throw Error('Missing page');
 const cat=name.startsWith('cats-'),face=name==='faces/index.html',lookbook=name.startsWith('lookbook/');$('nav-radio').classList.toggle('active',!cat&&!face&&!lookbook);$('nav-cats').classList.toggle('active',cat);$('nav-faces').classList.toggle('active',face);$('nav-lookbook').classList.toggle('active',lookbook);
 const prefix=cat?name.split('/')[0]+'/':'';
 let html=new TextDecoder().decode(bytes(files[name].data));if(face||lookbook)html=html.replace("let lang='zh'",'let lang='+JSON.stringify(lang));
 html=html.replace("const imageName=id=>'cluster_'+String(id).padStart(3,'0')+'.png';","const imageName=id=>window.__MORPH_ASSETS__['cluster_'+String(id).padStart(3,'0')+'.png'];");
 html=html.replace("const src=id=>'members/source_'+String(id).padStart(5,'0')+'.png';","const src=id=>window.__MORPH_ASSETS__['members/source_'+String(id).padStart(5,'0')+'.png'];");
 if(cat){
 html=html.replace("const img=i=>'images/'+String(i).padStart(5,'0')+'.jpg'", "const img=i=>window.__MORPH_ASSETS__["+JSON.stringify(prefix+"images/")+"+String(i).padStart(5,'0')+'.jpg']");
 html=html.replace(/<nav class="tools"[\s\S]*?<\/nav>/,'');
 html=html.replace("let lang='zh'", "let lang="+JSON.stringify(lang));
 const catNav='<nav style="padding:12px;display:flex;flex-wrap:wrap;gap:14px;background:white"><a href="cats-pretrained/index.html">DINOv2 · 新版 / New</a><a href="cats-cropped/index.html">旧版中心裁剪 / Old crop</a><a href="cats-padded/index.html">旧版原始画幅 / Old framing</a></nav>';
 html=html.replace('<body>','<body>'+catNav);
 }
 html=html.replaceAll('new URLSearchParams(location.search)','new URLSearchParams(window.__MORPH_QUERY__)');
 const bridge=`<script>window.__MORPH_PAGE__=${JSON.stringify(name)};window.__MORPH_CAN_LEAVE__=()=>typeof dirty==='undefined'||!dirty||confirm(document.documentElement.lang==='en'?'Discard unsaved edits?':'放弃未保存的修改？');window.__MORPH_ASSETS__=${JSON.stringify(assets)};window.__MORPH_QUERY__=${JSON.stringify('?'+query).replaceAll('<','\\u003c')};document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const href=a.getAttribute('href');if(/^(?:(index|gallery)(\\.en)?\\.html(\\?|$)|cats-(pretrained|cropped|padded)\\/index\\.html$|lookbook\\/(index|products)\\.html$)/.test(href)){e.preventDefault();parent.postMessage({type:'morphology-navigate',target:href},location.origin)}});<\/script>`;
 html=html.replace('<body>','<body>'+bridge);
 const previous=activeURL;activeURL=URL.createObjectURL(new Blob([html],{type:'text/html'}));$('app').src=activeURL;if(previous)setTimeout(()=>URL.revokeObjectURL(previous),1000);$('workspace-status').textContent='';
 }catch(error){$('workspace-status').textContent=lang==='zh'?'图库加载失败，请重试或刷新页面。':'Gallery could not load. Retry or reload.'}finally{navigating=false;$('nav-radio').disabled=false;$('nav-cats').disabled=false;$('nav-faces').disabled=false;$('nav-lookbook').disabled=false}
}
window.addEventListener('message',e=>{if(e.source===$('app').contentWindow&&e.data?.type==='morphology-navigate'&&typeof e.data.target==='string')openPage(e.data.target)});
$('unlock-form').onsubmit=async e=>{e.preventDefault();if(opening)return;if(!crypto.subtle||!globalThis.DecompressionStream){$('status').textContent=copy[lang].unsupported;return}opening=true;$('unlock').disabled=true;document.querySelectorAll('[data-lang]').forEach(b=>b.disabled=true);$('status').textContent=copy[lang].loading;let stage='network';
 try{const response=await fetch('content.bin');if(!response.ok)throw Error('download');const buffer=new Uint8Array(await response.arrayBuffer());stage='decrypt';const material=await crypto.subtle.importKey('raw',new TextEncoder().encode($('password').value),'PBKDF2',false,['deriveKey']);$('password').value='';const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:buffer.slice(0,16),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:buffer.slice(16,28)},key,buffer.slice(28));const stream=new Blob([decrypted]).stream().pipeThrough(new DecompressionStream('gzip'));const payload=JSON.parse(await new Response(stream).text());if(payload.version!==1)throw Error('version');files=payload.files;sessionKey=key;sessionSalt=buffer.slice(0,16);registerAssets(files);await openPage(lang==='en'?'gallery.en.html':'gallery.html');$('gate').hidden=true;$('workspace').hidden=false;
 }catch(error){$('status').textContent=copy[lang][stage==='network'?'network':'wrong'];$('password').focus()}finally{$('password').value='';opening=false;$('unlock').disabled=false;document.querySelectorAll('[data-lang]').forEach(b=>b.disabled=false)}};
$('lock').onclick=()=>location.reload();

function registerAssets(collection){for(const [name,file] of Object.entries(collection))if(file.type.startsWith('image/')&&!assets[name])assets[name]=URL.createObjectURL(new Blob([bytes(file.data)],{type:file.type}));}
$('nav-radio').onclick=()=>openPage(lang==='en'?'gallery.en.html':'gallery.html');
$('nav-cats').onclick=()=>openPage('cats-pretrained/index.html');

$('nav-faces').onclick=()=>openPage('faces/index.html');

$('nav-lookbook').onclick=()=>openPage('lookbook/index.html');
