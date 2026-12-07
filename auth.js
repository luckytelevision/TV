(function(){'use strict';
const URLBASE='https://chgzugtxmsjnxnkukyfy.supabase.co';
const KEY='sb_publishable_LMfJe-PUuczSBaXENqQVwg__soXis94';
const el=id=>document.getElementById(id);
let client, busy=false, loaded=false, poll=null, failedChecks=0, mode='login', leaving=false;
function message(t){el('authMessage').textContent=t;}
function setBusy(v){busy=v;el('authSubmit').disabled=v;el('authSwitch').disabled=v;}
function email(n){return n+'@accounts.television.example';}
function setMode(m){mode=m;el('authHeading').textContent=m==='login'?'Hoş geldin.':'Hesabını oluştur.';el('authSubmit').textContent=m==='login'?'Giriş yap':'Onay iste';el('authSwitch').textContent=m==='login'?'Hesabın yok mu? Üye ol':'Zaten hesabın var mı? Giriş yap';el('authPass').autocomplete=m==='login'?'current-password':'new-password';message('');}
function script(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error('asset'));document.head.append(s);});}
async function attachBundle(bundle,profile){
 if(bundle.version!==231||typeof bundle.html!=='string'||typeof bundle.css!=='string'||typeof bundle.js!=='string')throw new Error('bundle');
 const cssURL=URL.createObjectURL(new Blob([bundle.css],{type:'text/css'}));
 const link=document.createElement('link');link.rel='stylesheet';link.href=cssURL;
 await new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=reject;document.head.append(link);});
 URL.revokeObjectURL(cssURL);
 const t=document.createElement('template');t.innerHTML=bundle.html;const main=t.content.querySelector('main');if(!main)throw new Error('bundle');
 // Only the trusted deployment bundle is parsed; no user-generated content here.
 window.TelevisionMember={client,profile,logout:()=>leave('Çıkış yapıldı.',false)};
 document.body.append(main);main.hidden=true;
 await Promise.allSettled([script('https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js'),script('https://cdn.jsdelivr.net/npm/mpegts.js@1.8.2/dist/mpegts.js')]);
 const jsURL=URL.createObjectURL(new Blob([bundle.js],{type:'text/javascript'}));
 try{await script(jsURL);}finally{URL.revokeObjectURL(jsURL);}
 if(typeof window.TelevisionMember.shutdown!=='function')throw new Error('init');
 if(leaving)return;
 const {data,error}=await client.rpc('tv_profile');if(error||!data||data.status!=='approved'||data.user_id!==profile.user_id)throw new Error('access');
 el('authGate').hidden=true;main.hidden=false;loaded=true;
 poll=setInterval(check,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
}
async function leave(t,global){if(leaving)return;leaving=true;clearInterval(poll);if(window.TelevisionMember&&window.TelevisionMember.shutdown)try{window.TelevisionMember.shutdown();}catch(e){} const main=document.querySelector('body>main.player-app');if(main)main.remove();el('authGate').hidden=false;message(t);try{await client.auth.signOut({scope:global?'global':'local'});}catch(e){}try{sessionStorage.removeItem('tv.auth.v230');sessionStorage.setItem('tv.login.notice',t);}catch(e){}location.reload();}
let checking=false;
async function check(){if(!loaded||leaving||checking)return;checking=true;try{const {data,error}=await client.rpc('tv_profile');if(!error&&data){failedChecks=0;if(data.status!=='approved')await leave('Erişim iznin kaldırıldı.',false);}else if(error&&(error.code==='PGRST301'||error.code==='42501'))await leave('Oturumun sona erdi.',false);else if(++failedChecks>=2)await leave('Üyelik doğrulanamadı. Tekrar giriş yap.',false);}catch(e){if(++failedChecks>=2)await leave('Bağlantı doğrulanamadı. Tekrar giriş yap.',false);}finally{checking=false;}}
async function access(session){
 const {data:profile,error}=await client.rpc('tv_profile');if(error||!profile){await client.auth.signOut({scope:'local'});try{sessionStorage.removeItem('tv.auth.v230');}catch(e){}message('Hesap doğrulanamadı. Kurulum tamamlanmış mı kontrol et.');return;}
 if(profile.status!=='approved'){await client.auth.signOut({scope:'local'});try{sessionStorage.removeItem('tv.auth.v230');}catch(e){}message(profile.status==='pending'?'Üyeliğin yönetici onayı bekliyor. Onaydan sonra tekrar giriş yap.':'Bu hesap için erişim izni bulunmuyor.');return;}
 message('Kütüphane hazırlanıyor…');
 try{const r=await fetch(URLBASE+'/storage/v1/object/authenticated/television-private/player-v231.json?rev=231',{headers:{apikey:KEY,Authorization:'Bearer '+session.access_token},cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('download');await attachBundle(await r.json(),profile);}catch(e){await leave('Uygulama yüklenemedi. Yönetici özel dosya kurulumunu ve bağlantıyı kontrol etmeli.',false);}
}
async function submit(e){e.preventDefault();if(busy||loaded||!client)return;const n=el('authName').value.trim().toLowerCase(),p=el('authPass').value;if(!/^[a-z0-9_]{3,24}$/.test(n)){message('Kullanıcı adı 3–24 karakter: İngilizce harf, rakam veya alt çizgi.');return;}if(p.length<10||p.length>72){message('Şifre 10–72 karakter olmalı.');return;}if(mode==='register'&&n==='bozer'){message('Bu kullanıcı adı yöneticiye ayrılmıştır.');return;}setBusy(true);message('İşleniyor…');try{if(mode==='register'){const {data,error}=await client.auth.signUp({email:email(n),password:p});if(error){message('Kayıt tamamlanamadı. Kullanıcı adı kullanılıyor veya kayıt ayarı kapalı olabilir.');return;}if(!data.session){message('Kayıt tamamlanamadı. Yönetici e-posta onay ayarını kontrol etmeli.');return;}await access(data.session);if(!loaded){mode='login';el('authHeading').textContent='Hoş geldin.';el('authSubmit').textContent='Giriş yap';el('authSwitch').textContent='Hesabın yok mu? Üye ol';}}else{const {data,error}=await client.auth.signInWithPassword({email:email(n),password:p});if(error||!data.session){message('Kullanıcı adı veya şifre hatalı ya da hesap kapalı.');return;}await access(data.session);}}catch(e){message('Bağlantı kurulamadı. Tekrar dene.');}finally{el('authPass').value='';setBusy(false);}}
el('authForm').addEventListener('submit',submit);el('authSwitch').onclick=()=>setMode(mode==='login'?'register':'login');
(async()=>{try{const old=sessionStorage.getItem('tv.login.notice');if(old){message(old);sessionStorage.removeItem('tv.login.notice');}}catch(e){}if(!window.supabase){message('Giriş hizmeti yüklenemedi. Bağlantıyı kontrol et.');el('authSubmit').disabled=true;return;}client=window.supabase.createClient(URLBASE,KEY,{auth:{storage:window.sessionStorage,storageKey:'tv.auth.v230',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'&&loaded&&!leaving)setTimeout(()=>leave('Oturum sona erdi.',false),0);});setBusy(true);try{const {data}=await client.auth.getSession();if(data.session)await access(data.session);}catch(e){message('Oturum doğrulanamadı.');}finally{setBusy(false);}})();
})();
