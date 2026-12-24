'use strict';
const {app,BrowserWindow,webContents}=require('electron'),path=require('node:path'),assert=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.setPath('userData',path.resolve('.cache/live-layout'));
require(process.argv.includes('--packaged')?'../dist/win-unpacked/resources/app.asar/src/main.js':'../src/main');
async function until(fn,label){
 for(let i=0;i<150;i++){const v=await fn();if(v)return v;await delay(150);}
 throw Error(label);
}
async function run(){
 await app.whenReady();
 const win=await until(()=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL()==='bili-app://shell/'&&!w.webContents.isLoading()),'shell');
 const js=s=>win.webContents.executeJavaScript(s,true);
 await js('document.querySelector("[data-route=live]").click()');
 await until(()=>js('!!document.querySelector(".live-card")'),'rooms');
 await js('document.querySelector(".live-spotlight").click()');
 const room=await until(()=>webContents.getAllWebContents().find(w=>w.getURL().startsWith('https://live.bilibili.com/')),'room');
 const page=s=>room.executeJavaScript(s,true);
 await until(()=>page('!!document.querySelector(".player-section")'),'room structure');
 room.setBackgroundThrottling(false);
 win.webContents.setBackgroundThrottling(false);
 const measure=()=>page(`['#player-ctnr','.player-section','#live-player-ctnr','#aside-area-vm'].map(s=>{let {x,y,width,height}=document.querySelector(s).getBoundingClientRect();return [x,y,width,height]})`);
 const click=async id=>{await js('document.getElementById("'+id+'").click()');await delay(500);};
 await delay(1800);
 const state=()=>js("document.getElementById('live-chat-toggle').getAttribute('aria-expanded')");
 if(await state()==='false')await click('live-chat-toggle');
 const before=await measure();
 const [width,height]=win.getContentSize();
 const key=async keyCode=>{
   win.webContents.focus();
   for(const type of (keyCode==='Enter'?['keyDown','char','keyUp']:['keyDown','keyUp']))win.webContents.sendInputEvent({type,keyCode:type==='char'?'\r':keyCode});
   await delay(450);
 };
 await click('live-wide-toggle');
 assert.equal(win.isFullScreen(),false);
 const wide=await measure();
 assert.equal(wide[2][1],0);
 assert.equal(wide[2][3],height-46);
 assert.equal(wide[2][2]+wide[3][2],width);
 await js("document.getElementById('live-chat-toggle').focus()");
 await key('Enter');
 assert.equal(await state(),'false');
 assert.equal(await js("storage.read('live-chat-folded')"),true);
 const folded=await measure();
 assert.deepEqual(folded[2],[0,0,width,height-46]);
 assert.equal(folded[3][2],0);
 await key('Space');
 assert.equal(await state(),'true');
 assert.deepEqual((await measure())[2],wide[2]);
 await key('Escape');
 await until(async()=> (await measure())[2][2]===before[2][2],'exit');
 assert.deepEqual((await measure())[2],before[2]);
 console.log({before:before[2],wide:wide[2],folded:folded[2],restored:(await measure())[2],video:await page('!!document.querySelector("video")')});
}
run().then(()=>app.exit(0),e=>{console.error(e);app.exit(1)});setTimeout(()=>app.exit(2),65000);