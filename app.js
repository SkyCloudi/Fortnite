const API='https://fortnite-api.com/v2/cosmetics/br';
let cosmetics=[];let owned=new Map();let sharedMode=false;
const $=id=>document.getElementById(id);
const normalizeType=t=>({outfit:'outfit',backpack:'backpack',pickaxe:'pickaxe',emote:'emote',glider:'glider',wrap:'wrap'}[String(t||'').toLowerCase()]||String(t||'').toLowerCase());
function priceOf(item){const history=item.shopHistory;if(!Array.isArray(history)||!history.length)return null;const vals=history.flatMap(x=>(x.entries||[]).map(e=>Number(e.regularPrice||e.finalPrice)).filter(n=>n>0));return vals.length?Math.max(...vals):null}
function render(){const q=$('search').value.toLowerCase(),type=$('typeFilter').value,view=$('viewFilter').value;const list=cosmetics.filter(x=>{const has=owned.has(x.id);return(view==='all'||has)&&(!q||x.name.toLowerCase().includes(q))&&(type==='all'||normalizeType(x.type.value)===type)});$('itemsGrid').innerHTML='';for(const x of list){const has=owned.has(x.id),p=priceOf(x),el=document.createElement('article');el.className='item'+(has?' owned':'');el.innerHTML=(has?'<span class="owned-tag">OWNED</span>':'')+`<img loading="lazy" src="${x.images.icon||x.images.smallIcon||''}" alt=""><div class="item-info"><div class="item-name"></div><div class="item-meta"></div><div class="item-price"></div></div>`;el.querySelector('.item-name').textContent=x.name;el.querySelector('.item-meta').textContent=x.rarity?.displayValue||x.type.displayValue||'Cosmetic';el.querySelector('.item-price').textContent=p? p.toLocaleString()+' V-Bucks · shop history':'Price unavailable';el.addEventListener('click',()=>{if(sharedMode)return;if(has)owned.delete(x.id);else owned.set(x.id,{id:x.id,name:x.name,type:x.type.value,price:p,image:x.images.icon});renderStats();render()});$('itemsGrid').append(el)}$('resultCount').textContent=list.length+' items';$('catalogState').hidden=list.length>0}
function renderStats(){const vals=[...owned.values()];$('outfitCount').textContent=vals.filter(x=>normalizeType(x.type)==='outfit').length.toLocaleString();$('totalCount').textContent=vals.length.toLocaleString();$('totalValue').innerHTML=vals.reduce((s,x)=>s+(Number(x.price)||0),0).toLocaleString()+' <small>V-Bucks</small>';$('statusText').textContent=vals.length?'COLLECTION LOADED':'NOT SYNCED'}
function importData(data){const catalogById=new Map(cosmetics.map(x=>[x.id.toLowerCase(),x]));let arr=Array.isArray(data)?data:(data.items||data.cosmetics||data.profile?.items||data.data?.items||[]);let added=0;for(const raw of arr){const id=raw.id||raw.templateId||raw.itemId||raw.assetId;if(!id)continue;const known=catalogById.get(String(id).toLowerCase());const itemId=known?.id||String(id).toLowerCase();owned.set(itemId,{id,name:raw.name||known?.name||id,type:raw.type?.value||raw.type||known?.type?.value||'outfit',price:raw.price||priceOf(known||{}),image:raw.images?.icon||raw.image||known?.images?.icon||''});added++}renderStats();render();$('statusText').textContent=added?'IMPORTED':'NO ITEMS FOUND'}
$('search').addEventListener('input',render);$('typeFilter').addEventListener('change',render);$('viewFilter').addEventListener('change',render);function share(){const payload={v:1,createdAt:new Date().toISOString(),items:[...owned.values()]};const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(payload))));const url=location.href.split('#')[0]+'#locker='+encoded;$('shareUrl').value=url;$('shareDialog').showModal()}
const shareTop=$('shareTop'),closeShare=$('closeShare'),copyShare=$('copyShare'),shareDialog=$('shareDialog'),shareUrl=$('shareUrl');
if(shareTop) shareTop.onclick=share;
if(closeShare) closeShare.onclick=()=>shareDialog?.close();
if(copyShare) copyShare.onclick=async()=>{try{if(!shareUrl)return;await navigator.clipboard.writeText(shareUrl.value);copyShare.textContent='Copied!'}catch{if(shareUrl){shareUrl.select();document.execCommand('copy');copyShare.textContent='Copied!'}}};
const epicLoginBtn=$('epicLoginBtn');
const setupState={tampermonkey:false,helperReady:false};
const setStep=(n,state)=>{const el=$('setupStep'+n);if(el){el.classList.remove('active','done','locked');el.classList.add(state)}};
const refreshSetup=()=>{
 setStep(1,setupState.tampermonkey?'done':'active');
 setStep(2,setupState.tampermonkey?(setupState.helperReady?'done':'active'):'locked');
 setStep(3,setupState.helperReady?'active':'locked');
 const script=$('installScriptLink'),epic=$('epicLoginBtn');
 if(script){script.classList.toggle('disabled-link',!setupState.tampermonkey);script.setAttribute('aria-disabled',String(!setupState.tampermonkey));}
 if(epic)epic.disabled=!setupState.helperReady;
 $('stepHint2').textContent=setupState.tampermonkey?'Install the helper, then refresh this page.':'Complete step 1 first.';
 $('stepHint3').textContent=setupState.helperReady?'Helper detected. You are ready to connect.':'Install and enable the helper, then refresh this page.';
 $('setupProgress').textContent=setupState.helperReady?'READY FOR EPIC':setupState.tampermonkey?'STEP 2 OF 3':'STEP 1 OF 3';
};
$('tampermonkeyLink').addEventListener('click',()=>{setupState.tampermonkey=true;try{localStorage.setItem('lv_tm_step','1')}catch(_){}refreshSetup();});
$('installScriptLink').addEventListener('click',()=>{
 try{sessionStorage.setItem('lv_install_pending','1')}catch(_){}
 $('stepHint2').textContent='Install the helper in Tampermonkey. When you return here, LockerVault will refresh and check it automatically.';
 $('setupProgress').textContent='INSTALLING HELPER';
 $('catalogState').hidden=false;
 $('catalogState').textContent='Complete the installation in the Tampermonkey tab, then return to this tab. LockerVault will refresh automatically.';
});
window.addEventListener('focus',()=>{
 let pending=false;
 try{pending=sessionStorage.getItem('lv_install_pending')==='1';if(pending)sessionStorage.removeItem('lv_install_pending')}catch(_){}
 if(pending)setTimeout(()=>location.reload(),500);
});
if(localStorage.getItem('lv_tm_step')==='1')setupState.tampermonkey=true;
refreshSetup();
if(epicLoginBtn) epicLoginBtn.onclick=()=>{$('catalogState').hidden=false;$('catalogState').textContent='Starting Epic sign-in…';$('statusText').textContent='WAITING FOR EPIC';};
window.addEventListener('message',event=>{if(event.source!==window||event.origin!==location.origin)return;if(event.data?.source==='lockervault-epic-helper'&&event.data?.type==='READY'){setupState.helperReady=true;setupState.tampermonkey=true;try{localStorage.setItem('lv_tm_step','1')}catch(_){}refreshSetup();return}if(event.data?.source==='lockervault-epic-helper'&&event.data?.type==='STATUS'){$('catalogState').hidden=false;$('catalogState').textContent=event.data.message;return}if(event.data?.source==='lockervault-epic-helper'&&event.data?.type==='LOGIN_URL'){$('catalogState').hidden=false;$('catalogState').textContent='Epic sign-in is ready. ';const link=document.createElement('a');link.href=event.data.url;link.target='_blank';link.rel='noopener';link.textContent='Open Epic Games sign-in';link.style.color='#61e7ff';$('catalogState').append(link);return}if(event.data?.source==='lockervault-epic-importer'&&event.data?.type==='IMPORT_LOCKER'&&Array.isArray(event.data.items)){const catalogIds=new Set(cosmetics.map(x=>x.id.toLowerCase()));const valid=event.data.items.filter(x=>x&&typeof x.id==='string'&&catalogIds.has(x.id.toLowerCase()));if(!valid.length){$('catalogState').hidden=false;$('catalogState').textContent='Epic returned '+event.data.items.length+' profile entries, but none matched the current cosmetics catalogue. Refresh the page and try again.';return}importData(valid);$('statusText').textContent='EPIC LOCKER IMPORTED';$('catalogState').hidden=false;$('catalogState').textContent='Imported '+valid.length.toLocaleString()+' owned cosmetics from Epic.'+(event.data.items.length>valid.length?' '+(event.data.items.length-valid.length).toLocaleString()+' profile entries were not in the cosmetics catalogue.':'')}});
function loadShared(){const raw=location.hash.match(/locker=(.+)/);if(!raw)return;try{const data=JSON.parse(decodeURIComponent(escape(atob(raw[1]))));owned=new Map((data.items||[]).map(x=>[x.id,x]));sharedMode=true;$('statusText').textContent='SHARED SNAPSHOT';$('epicLoginBtn').hidden=true;$('epicLoginBtn').hidden=true;$('shareTop').hidden=true;$('viewFilter').value='owned';renderStats();$('catalogState').hidden=false;$('catalogState').textContent='Viewing a shared locker snapshot · '+new Date(data.createdAt).toLocaleDateString();}catch{$('catalogState').textContent='This shared locker link is invalid or damaged.'}}
async function init(){loadShared();try{const res=await fetch(API);if(!res.ok)throw Error('API unavailable');const json=await res.json();cosmetics=json.data||[];if(sharedMode){for(const [id,x] of owned){const k=cosmetics.find(c=>c.id===id);if(k)owned.set(id,{...x,name:k.name,type:k.type.value,price:x.price||priceOf(k),image:k.images.icon})}}$('catalogState').textContent=sharedMode?'Shared locker items loaded.':'Catalogue loaded. Connect Epic Games to sync your locker, or select items manually.';renderStats();render()}catch{$('catalogState').hidden=false;$('catalogState').textContent='Could not load the cosmetics catalogue. Check your connection and refresh.'}}
init();
