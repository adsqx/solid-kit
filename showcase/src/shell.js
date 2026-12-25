const doc=document.documentElement;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const themeBtn=$('[data-theme-toggle]'), themeChoices=$$('[data-use-theme]');
function setTheme(theme){doc.dataset.theme=theme;themeBtn?.setAttribute('aria-label','Use '+(theme==='dark'?'light':'dark')+' theme');themeBtn?.setAttribute('aria-pressed',String(theme==='dark'));for (const choice of themeChoices)choice.setAttribute('aria-pressed',String(theme===choice.dataset.useTheme));try{localStorage.setItem('kit-docs-theme',theme)}catch{} syncSkinLinks()}
const skinControls=$$('[data-kit-skin]'), frameworkLinks=$$('.frameworks a').map(a=>[a,a.getAttribute('href')]);
function syncSkinLinks(){
 const skin=doc.dataset.skin;
 for(const [a,href] of frameworkLinks){
   if(!skin){a.setAttribute('href',href);continue}
   const u=new URL(href,location.href);u.searchParams.set('skin',skin);u.searchParams.set('theme',doc.dataset.theme);a.href=u.href;
 }
 const current=new URL(location.href);
 if(current.searchParams.has('skin')||current.searchParams.has('theme')){
   if(skin){current.searchParams.set('skin',skin);current.searchParams.set('theme',doc.dataset.theme)}
   else{current.searchParams.delete('skin');current.searchParams.delete('theme')}
   if(current.href!==location.href)history.replaceState(null,'',current);
 }
}
// A skin is fetched when it is chosen, and worn once it is here. The last choice wins.
const skinSheets=JSON.parse(doc.dataset.skins);let wanted;
function fetchSkin(skin){
 const old=$('link[data-skin-sheet="'+skin+'"]');if(old?.sheet||skin==='default')return Promise.resolve();
 const link=old??Object.assign(document.createElement('link'),{rel:'stylesheet',href:skinSheets[skin]});
 return new Promise(done=>{link.addEventListener('load',done,{once:true});link.addEventListener('error',done,{once:true});if(!old){link.dataset.skinSheet=skin;document.head.append(link)}});
}
async function setSkin(skin){
 wanted=skin;for(const select of skinControls)select.value=skin;
 if(skin!==(doc.dataset.skin||'default')){await fetchSkin(skin);if(wanted!==skin)return}
 if(skin==='default')delete doc.dataset.skin;else doc.dataset.skin=skin;
 try{localStorage.setItem('kit-docs-skin',skin)}catch{}
 syncSkinLinks();
}
setSkin(doc.dataset.skin||'default');
for(const select of skinControls)select.addEventListener('change',()=>setSkin(select.value));
setTheme(doc.dataset.theme||'dark');themeBtn?.addEventListener('click',()=>setTheme(doc.dataset.theme==='dark'?'light':'dark'));
for(const choice of themeChoices)choice.addEventListener('click',()=>setTheme(choice.dataset.useTheme));
const rail=$('#component-menu'), menu=$('[data-menu-toggle]'),overlay=$('[data-dismiss-menu]'), search=$('[data-search]'),empty=$('[data-empty-search]');
if(rail&&menu&&overlay&&search&&empty){
function setMenu(open){rail.dataset.open=String(open);overlay.dataset.open=String(open);menu.setAttribute('aria-expanded',String(open));if(open){requestAnimationFrame(()=>search.focus())}else if(innerWidth<=800&&rail.contains(document.activeElement)){menu.focus()}}
menu.addEventListener('click',()=>setMenu(rail.dataset.open!=='true'));overlay.addEventListener('click',()=>setMenu(false));
matchMedia('(min-width:801px)').addEventListener('change',ev=>{if(ev.matches)setMenu(false)});
const entries=$$('[data-component]',rail), sections=$$('[data-navgroup]',rail);
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function filter(){const q=norm(search.value);let n=0;for(const link of entries){link.hidden=!!q&&!norm(link.dataset.component+' '+link.textContent+' '+link.dataset.category).includes(q);if(!link.hidden)n++}for(const group of sections)group.hidden=!group.querySelector('[data-component]:not([hidden])');empty.hidden=n!==0;empty.textContent='No components match “'+search.value+'”.';}
search.addEventListener('input',filter);
search.addEventListener('keydown',e=>{if(e.key==='Enter'){const dest=entries.find(x=>!x.hidden);if(dest){e.preventDefault();dest.click()}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(rail.dataset.open==='true'){e.preventDefault();setMenu(false);return}if(document.activeElement===search){if(search.value){search.value='';filter()}else{search.blur()}return}}if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();if(innerWidth<=800)setMenu(true);else search.focus()}});
}
for(const btn of $$('[data-copy]'))btn.addEventListener('click',async()=>{const code=$(btn.dataset.copy);if(!code)return;let worked=false;try{await navigator.clipboard.writeText(code.textContent);worked=true}catch{const r=document.createRange(),s=getSelection();r.selectNodeContents(code);s.removeAllRanges();s.addRange(r);try{worked=document.execCommand('copy')}catch{}}
btn.textContent=worked?'Copied':'Select & copy';setTimeout(()=>{btn.textContent='Copy'},1600)});
const stage=$('[data-preview]');
const details=$('[data-landing-demo]');
let mounted=false;
async function mountExample() {
  if(!stage||mounted)return;
  mounted=true;
  try{
    if (details && doc.dataset.previewCss) {
      const link=document.createElement('link');
      link.rel='stylesheet';
      link.href=doc.dataset.previewCss;
      document.head.insertBefore(link,document.head.querySelector('link[rel=stylesheet]'));
    }
    const mod=await import(doc.dataset.previews), name=stage.dataset.name;
    const snippet=mod.usage(name);if(!snippet)throw Error('Missing native example');
    const usage=$('[data-usage-code]');if(usage)usage.textContent=snippet;
    const dispose=await mod.mountPreview(stage,name);if(typeof dispose==='function'){window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()},{once:true})}
    stage.querySelector(':scope > .noscript')?.remove();
    stage.dataset.ready='true';stage.removeAttribute('aria-busy');
  }catch{stage.dataset.ready='false';stage.removeAttribute('aria-busy');const m=document.createElement('p');m.className='noscript';m.textContent='This example could not start. Reload the page to try again.';stage.replaceChildren(m);}
}

if(details){
  const openDemo=()=>{if(details.open)void mountExample()};
  details.addEventListener('toggle',openDemo);
  openDemo();
}else await mountExample();
