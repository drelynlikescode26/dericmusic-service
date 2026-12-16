// All three stages start on one clock. A short gain ramp avoids clicks on a switch.
(() => {
 const panel=document.querySelector('#compare');
 if (!panel) return;
 const toggle=panel.querySelector('.ab-play'), seek=panel.querySelector('input');
 const time=panel.querySelector('output'), buttons=[...panel.querySelectorAll('[data-mix]')];
 const note=panel.querySelector('.ab-note');
 let context, decoded, nodes=[], selected=0, offset=0, startAt=0, frame, requested=false;
 let duration=15;
 const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
 function paint(){
   const position=nodes.length ? (offset+Math.max(0,context.currentTime-startAt))%duration : offset;
   seek.value=position/duration*1000;
   seek.parentElement.style.setProperty('--progress',seek.value/10+'%');
   time.value=clock(position)+' / '+clock(Math.round(duration));
   seek.setAttribute('aria-valuetext',position.toFixed(1)+' seconds of '+duration.toFixed(1));
   if(nodes.length) frame=requestAnimationFrame(paint);
 }
 function stop(reset=false){
   requested=false;
   if(nodes.length){
     offset=(offset+Math.max(0,context.currentTime-startAt))%duration;
     for(const {source,volume} of nodes){source.stop();source.disconnect();volume.disconnect()}
     nodes=[];
   }
   if(reset) offset=0;
   toggle.classList.remove('playing');
   toggle.setAttribute('aria-label','Play mix comparison');
   toggle.removeAttribute('aria-busy');
   cancelAnimationFrame(frame);paint();
 }
 function run(buffers){
   duration=Math.min(...buffers.map(b=>b.duration));
   startAt=context.currentTime+.02;
   nodes=buffers.map((buffer,i)=>{
     const source=context.createBufferSource(),volume=context.createGain();
     source.buffer=buffer;source.loop=true;source.loopEnd=duration;
     volume.gain.value=Number(i===selected);
     source.connect(volume).connect(context.destination);
     source.start(startAt,offset%duration);
     return {source,volume};
   });
   toggle.classList.add('playing');
   toggle.setAttribute('aria-label','Pause mix comparison');
   toggle.removeAttribute('aria-busy');
   paint();
 }
 async function play(){
   requested=true;
   player.pause();document.querySelectorAll('video').forEach(v=>v.pause());
   toggle.setAttribute('aria-busy','true');
   toggle.setAttribute('aria-label','Cancel loading comparison');
   try{
     context??=new (window.AudioContext||window.webkitAudioContext)();
     const ready=context.resume();
     decoded??=Promise.all(buttons.map(async b=>{
       const response=await fetch(b.dataset.mix);
       if(!response.ok)throw Error('Audio unavailable');
       return context.decodeAudioData(await response.arrayBuffer());
     }));
     const [buffers]=await Promise.all([decoded,ready]);
     if(!requested||nodes.length)return;
     note.hidden=true;
     run(buffers);
     window.dispatchEvent(new CustomEvent('studio:compare',{detail:'play'}));
   }catch{
     stop();decoded=null;note.hidden=false;
   }
 }
 toggle.onclick=()=>requested?stop():play();
 buttons.forEach((button,i)=>button.onclick=()=>{
   if(i===selected)return;
   selected=i;
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   nodes.forEach(({volume},j)=>volume.gain.setTargetAtTime(Number(i===j),context.currentTime,.008));
   if(nodes.length)window.dispatchEvent(new CustomEvent('studio:compare',{detail:button.dataset.stage}));
 });
 seek.oninput=()=>{
   const pos=Number(seek.value)/1000*duration;
   const buffers=nodes.map(n=>n.source.buffer);
   if(nodes.length)stop();
   offset=Math.min(pos,duration-.01);
   if(buffers.length){requested=true;run(buffers)}else paint();
 };
 player.addEventListener('play',()=>stop());
 document.addEventListener('play',event=>{if(event.target.tagName==='VIDEO')stop()},true);
 window.addEventListener('pagehide',()=>stop(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 paint();
})();
