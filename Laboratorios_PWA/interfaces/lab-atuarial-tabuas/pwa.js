/* Instalação e cache do próprio laboratório; não altera cálculos atuariais. */
(() => {
  const base=new URL('.',document.currentScript.src);
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  let deferred=null,reg=null,refresh=false;
  const toolbar=document.createElement('aside');
  toolbar.className='halley-pwa';
  toolbar.setAttribute('aria-label','Instalação do laboratório');
  toolbar.innerHTML='<div class="halley-pwa-info"><strong>Aplicativo Android</strong><span role="status">Verificando disponibilidade offline…</span></div><div class="halley-pwa-actions"><button type="button" data-install hidden>Instalar aplicativo</button><button type="button" data-update hidden>Atualizar aplicativo</button><a data-doc>Documentação</a><a data-help>Instalar / desinstalar</a><a data-home>Todos os laboratórios</a></div>';
  const status=toolbar.querySelector('[role=status]'),install=toolbar.querySelector('[data-install]'),update=toolbar.querySelector('[data-update]');
  toolbar.querySelector('[data-doc]').href=new URL(document.currentScript.dataset.doc,base);
  toolbar.querySelector('[data-help]').href=new URL('guia-pwa.html',base);
  toolbar.querySelector('[data-home]').href=new URL('../laboratorios-pwa.html',base);
  function mount(){const head=document.querySelector('header');if(head&&head.parentElement===document.body)head.after(toolbar);else document.body.prepend(toolbar)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  function state(message){status.textContent=message}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone())install.hidden=false});
  window.addEventListener('appinstalled',()=>{deferred=null;install.hidden=true});
  install.addEventListener('click',async()=>{if(!deferred)return;const p=deferred;deferred=null;install.hidden=true;try{await p.prompt();await p.userChoice}catch(e){state('Use o menu do Chrome para instalar.')}});
  update.addEventListener('click',()=>{if(reg?.waiting){refresh=true;reg.waiting.postMessage({type:'HALLEY_UPDATE'});state('Aplicando atualização…');update.hidden=true}});
  if(!('serviceWorker' in navigator)||!isSecureContext){state('Para instalar, abra o endereço HTTPS publicado no Chrome.');return}
  async function check(){
    const worker=navigator.serviceWorker.controller;
    if(!worker){state('Preparando arquivos para uso offline…');return}
    const channel=new MessageChannel();const timeout=setTimeout(()=>state('Cache ainda não confirmado. Reabra conectado à internet.'),4000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);state(e.data.ready?'Pronto para uso offline'+(standalone()?' · instalado':''):'Arquivos offline incompletos. Reabra conectado.');channel.port1.close()};
    worker.postMessage({type:'HALLEY_STATUS'},[channel.port2]);
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refresh){location.reload();return}check()});
  navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href}).then(r=>{
    reg=r;const pending=()=>{if(r.waiting&&navigator.serviceWorker.controller){update.hidden=false;}};
    pending();r.addEventListener('updatefound',()=>{r.installing?.addEventListener('statechange',pending)});
    navigator.serviceWorker.ready.then(check);
    if(navigator.onLine)r.update().catch(()=>{});
    window.addEventListener('online',()=>{r.update().catch(()=>{});check()});
  }).catch(()=>state('Não foi possível preparar o modo offline. Confira a publicação HTTPS e os arquivos.'));
})();
