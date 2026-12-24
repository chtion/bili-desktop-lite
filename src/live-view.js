'use strict';
// Isolated room layout only. No APIs are exposed to the site.
const {ipcRenderer}=require('electron');
if(location.origin==='https://live.bilibili.com'){
  let web=false,collapsed=false,lastNative=false;
  function sync(){
    const root=document.documentElement;
    if(!root)return;
    const player=document.querySelector('#live-player-ctnr');
    const native=!!player&&[player,player.closest('.player-section'),document.querySelector('#fullscreen-container'),document.body,root]
      .some(node=>node&&Array.from(node.classList).some(c=>/^(?:web-?full(?:-?screen)?|full-?screen-web|web-?player-?mode)$/i.test(c)));
    if(native!==lastNative){
      lastNative=native;
      ipcRenderer.send('live-site-web',native);
    }
    const room=!!player&&!!document.querySelector('#player-ctnr .player-section');
    root.classList.toggle('lite-live-wide',room&&web&&!document.fullscreenElement);
    root.classList.toggle('lite-live-fold',room&&collapsed&&!document.fullscreenElement);
  }
  ipcRenderer.on('live-display',(_event,state)=>{
    web=state.web;collapsed=state.collapsed;sync();
  });
  document.addEventListener('fullscreenchange',sync);
  document.addEventListener('DOMContentLoaded',()=>{
    sync();
    const observer=new MutationObserver(sync);
    for(const node of document.querySelectorAll('html,body,#live-player-ctnr,.player-section,#fullscreen-container,#player-ctnr')){
      observer.observe(node,{attributes:true,attributeFilter:['class'],childList:true});
    }
  },{once:true});
}