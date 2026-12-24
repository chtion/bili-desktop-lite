'use strict';
const {app,BrowserWindow,ipcMain}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve('.cache/parts-test'));
let url;
const handle=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(name,fn)=>handle(name,name!=='app:request'?fn:async(event,method,data)=>{
  const bvid='BV1R54y1n7wh';
  const fixtures={
    video:{bvid,title:'Parts',pages:[1,2,3].map(page=>({page,title:'Part '+page,cid:page,duration:6}))},
    playback:{bvid,cid:data?.part,type:'mp4',url},
    'subtitle-tracks':{tracks:[{label:'English',language:'en',token:'test'}]},
    'subtitle-content':{cues:[{from:0,to:6,text:'Test'}]},
    danmaku:{xml:'<i/>'},related:{items:[]},progress:{},'video-extra':{}
  };
  if(method in fixtures)return {ok:true,data:fixtures[method]};
  return fn(event,method,data);
});
require(process.argv.includes('--packaged')?'../dist/win-unpacked/resources/app.asar/src/main.js':'../src/main');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function run(){
  await app.whenReady();
  let wc;
  while(!wc){
    wc=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL()==='bili-app://shell/'&&!w.webContents.isLoading())?.webContents;
    await delay(100);
  }
  const js=s=>wc.executeJavaScript(s,true);
  const until=async s=>{
    for(let i=0;i<100;i++){if(await js(s))return;await delay(60);}
    throw Error(s+' '+await js("JSON.stringify([route.part,$('play-status').textContent,NativePlayer.current?.art?.video?.playbackRate,document.querySelector('.bili-subtitles')?.textContent])"));
  };
  url=await js(`(()=>{
    const buf=new Uint8Array(48044).fill(128),view=new DataView(buf.buffer);
    buf.set(new TextEncoder().encode('RIFF....WAVEfmt '));
    buf.set(new TextEncoder().encode('data'),36);
    for(const [i,n] of [[4,48036],[16,16],[24,8000],[28,8000],[40,48000]])view.setUint32(i,n,true);
    for(const [i,n] of [[20,1],[22,1],[32,1],[34,8]])view.setUint16(i,n,true);
    return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
  })()`);
  await js("appPreferences.detailAutoNext=true; $('search').value='BV1R54y1n7wh';$('search-form').requestSubmit()");
  const ready=p=>"route.part==="+p+"&&NativePlayer.current?.art?.video?.readyState>=2&&!!document.querySelectorAll('#player-slot .bili-player-menu')[1]?.children[1]";
  await until("!!document.querySelector('[data-part]')&&!!NativePlayer.current?.art");
  await js('document.querySelectorAll("[data-part]")[0].click()');
  await until(ready(1));
  const click=(menu,item)=>js(`document.querySelectorAll('#player-slot .bili-player-menu')[${menu}].children[${item}].click()`);
  await click(0,4);await click(1,1);
  const enabled="&&NativePlayer.current.art.video.playbackRate===1.5&&document.querySelector('.bili-subtitles').textContent==='Test'";
  await until(ready(1)+enabled);
  await js('NativePlayer.current.art.video.currentTime=5.8;NativePlayer.current.art.video.play()');
  await until(ready(2)+enabled);
  console.log('Auto P2 passed');
  await js('document.querySelectorAll("[data-part]")[2].click()');
  await until(ready(3)+enabled);
  console.log('Manual P3 passed');
  await click(1,0);
  await js('document.querySelectorAll("[data-part]")[0].click()');
  await until(ready(1)+"&&NativePlayer.current.art.video.playbackRate===1.5&&!document.querySelector('.bili-subtitles').textContent&&document.querySelectorAll('#player-slot .bili-player-menu')[1].children[0].getAttribute('aria-pressed')==='true'");
  console.log('Off P1 passed');
}
setTimeout(()=>app.exit(2),30000);
run().then(()=>app.exit(0),error=>{console.error(error);app.exit(1);});
