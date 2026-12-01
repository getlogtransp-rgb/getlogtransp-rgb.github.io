// Tema claro/escuro do portal: uma escolha só para todas as telas (inclusive a Performance, no quadro), guardada no aparelho.
// Anti-clickjacking: o portal só pode ser aberto dentro de outra página do próprio site (ex.: a Performance no quadro).
(()=>{try{if(top!==self&&top.location.origin!==location.origin)throw 0}catch(e){document.documentElement.style.display='none';try{top.location=location.href}catch(x){}}})();
(()=>{const K='getlog_tema';let t='light';try{t=localStorage.getItem(K)==='dark'?'dark':'light'}catch(e){}
const H=document.documentElement;const ap=v=>{t=v==='dark'?'dark':'light';H.dataset.theme=t;H.style.colorScheme=t};ap(t);
const st=document.createElement('style');st.textContent='[data-tema] .t-sol,[data-theme=dark] [data-tema] .t-lua{display:none}[data-theme=dark] [data-tema] .t-sol{display:inline}[data-tema] svg{width:18px;height:18px}';document.head.appendChild(st);
window.GL_TEMA={btn:(cls)=>`<button type="button" class="${cls}" data-tema aria-label="Alternar tema claro ou escuro" title="Tema claro / escuro"><svg class="t-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="t-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>`};
document.addEventListener('click',e=>{if(!e.target.closest('[data-tema]'))return;ap(t==='dark'?'light':'dark');try{localStorage.setItem(K,t)}catch(e){}
try{for(const f of document.querySelectorAll('iframe'))f.contentWindow.document.documentElement.dataset.theme=t}catch(e){}});
addEventListener('storage',e=>{if(e.key===K)ap(e.newValue)});
// Botão fixo no canto superior direito, em qualquer tela e tamanho (só na janela principal)
if(top!==self){const f2=document.createElement('style');f2.textContent='[data-tema]{display:none!important}.top-in{padding-right:56px!important}';document.head.appendChild(f2)}
if(top===self){const fx=document.createElement('style');fx.textContent='.tema-fixo{position:fixed;top:calc(6px + env(safe-area-inset-top,0px));right:calc(8px + env(safe-area-inset-right,0px));z-index:90;width:28px;height:28px;border-radius:50%;border:1px solid rgba(128,140,170,.3);background:transparent;color:#5b6b8c;opacity:.75;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:none}.tema-fixo:hover{opacity:1}.tema-fixo svg{width:15px;height:15px}[data-theme=dark] .tema-fixo{background:transparent;color:#a9b6d3}[data-tema]:not(.tema-fixo){display:none!important}';document.head.appendChild(fx);
const mk=()=>{if(document.querySelector('.tema-fixo'))return;const d=document.createElement('div');d.innerHTML=window.GL_TEMA.btn('tema-fixo');document.body.appendChild(d.firstChild)};
document.body?mk():document.addEventListener('DOMContentLoaded',mk)}
})();

try{if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}catch(e){}
