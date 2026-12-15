const tracks=[['night','Night'],['eyes','Eyes On You'],['worth','Worth It']];
const disc=one('.disc'),scrub=one('.cue input'),elapsed=one('#elapsed');
let song=0;
one('.next').onclick=()=>{
 if(active===disc){player.pause();state();active=null}
 song=(song+1)%tracks.length;
 const [key,name]=tracks[song];
 disc.dataset.audio=key;disc.dataset.name=name;one('#track').textContent=name;
 listen(disc)
};
player.ontimeupdate=()=>{
 if(active!==disc)return;
 const time=player.currentTime;
 elapsed.textContent='0:'+String(Math.floor(time)).padStart(2,'0');
 scrub.value=time*100;scrub.style.setProperty('--pos',time/0.3+'%')
};
scrub.oninput=()=>{if(active!==disc)listen(disc);player.currentTime=scrub.value/100};
let ctx;
const clicks=one('.sound');
clicks.onclick=()=>{
 let on=clicks.getAttribute('aria-pressed')==='false';clicks.setAttribute('aria-pressed',on);one('span',clicks).textContent=on?'Clicks on':'Clicks off';
};
document.addEventListener('click',e=>{
 if(!e.target.closest('summary,button,a')||clicks.getAttribute('aria-pressed')==='false'||!window.AudioContext)return;
 ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
 const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
 osc.frequency.value=820;osc.frequency.exponentialRampToValueAtTime(160,t+.045);g.gain.value=.065;g.gain.exponentialRampToValueAtTime(.001,t+.06);osc.connect(g).connect(ctx.destination);osc.start();osc.stop(t+.07)
});
const reels=[
 ['hook-motion','Beat to hook',17.8,[[0,'Beat'],[4.2,'Melody'],[10.8,'Hook']]],
 ['stack-motion','Stack the vocals',24.2,[[0,'Lead'],[5.8,'Harmony'],[11.6,'Ad-libs'],[17.8,'Full stack']]],
 ['mix-motion','Rough to final',16.8,[[0,'Rough mix'],[8.4,'Final mix']]]
];
const params=new URLSearchParams(location.search);
const compact=params.get('layout')==='compact';
const initialReel=Math.max(0,reels.findIndex(([name])=>name===params.get('clip')+'-motion'));
if(compact){
 one('#sessions').remove();
 one('nav a[href="#sessions"]').remove();
 for(const a of all('a[href="project.html"]'))a.search='?layout=compact';

}else{
const rail=one('.reels'),queue=one('.queue'),seek=one('#seek'),play=one('#toggle');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let current=-1,drag=null;
const getVideo=()=>videos[current];
function refresh(){
 const v=getVideo(),t=v.currentTime,len=v.duration||reels[current][2];
 one('#time').textContent=clock(t);one('#duration').textContent=clock(Math.round(len));
 seek.value=Math.round(1000*t/len);seek.style.setProperty('--done',seek.value/10+'%');
 play.classList.toggle('playing',!v.paused);play.setAttribute('aria-label',v.paused?'Play video':'Pause video');
 const idx=reels[current][3].filter(c=>t+.015>=c[0]).length-1;
 all('.cuts button').forEach((b,i)=>b.setAttribute('aria-pressed',i===idx))
}
async function seekVideo(v,time){
 if(!v.readyState || !v.seekable.length || v.seekable.end(v.seekable.length-1)<time){
  if(!v.src.startsWith('blob:')){
   if(v.dataset.loading)return;
   v.dataset.loading='true';
   try{
    const response=await fetch(v.src);
    if(!response.ok)throw Error('Video unavailable');
    const src=URL.createObjectURL(await response.blob());
    if(v!==getVideo()){URL.revokeObjectURL(src);return}
    v.src=src;
   }catch{v.controls=true;v.parentElement.classList.add('native')}
   finally{delete v.dataset.loading}
  }
 }
 if(v!==getVideo())return;
 v.currentTime=time;start(v);refresh()
}
function start(v){
 player.pause();v.play().catch(e=>{if(e.name!=='AbortError'){v.controls=true;v.parentElement.classList.add('native')}})
}
function toggleVideo(){const v=getVideo();if(v.paused)start(v);else v.pause()}
const videos=reels.map(([name,title,len],i)=>{
 const cell=document.createElement('div');cell.className='frame '+name;
 cell.innerHTML='<video playsinline preload="none" aria-label="'+title+'" poster="assets/'+name+'.jpg" src="assets/'+name+'.mp4"></video><button class="play" aria-label="Watch '+title+'"></button>';
 const v=one('video',cell);
 v.onplay=()=>{if(i!==current){v.pause();return}player.pause();cell.classList.add('running');refresh()};
 v.onpause=()=>{cell.classList.remove('running');refresh()};
 v.ontimeupdate=()=>{if(i===current)refresh()};
 v.onended=()=>{v.currentTime=0;refresh()};
 one('button',cell).onclick=()=>{if(!moved)toggleVideo()};
 rail.append(cell);
 const button=document.createElement('button');
 button.innerHTML='<img src="assets/'+name+'.jpg" alt=""><span>'+title+'</span><small>'+clock(Math.round(len))+'</small>';
 button.onclick=()=>i===current?toggleVideo():jump(i,true);
 queue.append(button);return v;
});
function select(index,autoplay=false){
 if(index===current){if(autoplay)start(getVideo());return;}
 if(current>=0)getVideo().pause();
 current=index;
 all('.queue button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 videos.forEach((v,i)=>v.parentElement.inert=i!==index);
 const v=getVideo();if(v.readyState)v.currentTime=0;
 const cuts=one('.cuts');cuts.replaceChildren();
 for(const [at,title] of reels[current][3]){
  const b=document.createElement('button');b.textContent=title;b.onclick=()=>seekVideo(v,at);cuts.append(b)
 }
 refresh();if(autoplay)start(v)
}
function stride(){return videos[1].parentElement.offsetLeft-videos[0].parentElement.offsetLeft}
function jump(i,run=false){
 select(i,run);
 rail.scrollTo({left:i*stride(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
let moved=false,settled;
rail.onscroll=()=>{clearTimeout(settled);settled=setTimeout(()=>{if(!drag&&rail.clientWidth)select(Math.min(2,Math.max(0,Math.round(rail.scrollLeft/stride()))))},190)};
rail.addEventListener('pointerdown',e=>{
 moved=false;
 if(e.pointerType!=='mouse'||e.button!==0)return;
 drag={x:e.clientX,start:rail.scrollLeft}
});
rail.addEventListener('pointermove',e=>{
 if(!drag)return;
 let dx=drag.x-e.clientX;
 if(!moved&&Math.abs(dx)>6){rail.setPointerCapture(e.pointerId);rail.classList.add('dragging');moved=true}
 if(moved)rail.scrollLeft=drag.start+dx
});
function endDrag(){
 if(!drag)return;
 const dx=rail.scrollLeft-drag.start;
 drag=null;rail.classList.remove('dragging');
 if(moved){jump(Math.max(0,Math.min(2,current+(Math.abs(dx)>45?Math.sign(dx):0))));setTimeout(()=>moved=false,50)}
}
rail.onpointerup=rail.onpointercancel=endDrag;
rail.onpointerleave=()=>{if(!moved)drag=null};
rail.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump((current+(e.key==='ArrowLeft'?2:1))%3)}
 if(e.key===' '&&e.target===rail){e.preventDefault();toggleVideo()}
};
play.onclick=toggleVideo;
seek.oninput=()=>{const v=getVideo();if(v.readyState&&v.seekable.length&&v.seekable.end(0)>0)v.currentTime=(v.duration||reels[current][2])*seek.value/1000};
seek.onchange=()=>seekVideo(getVideo(),reels[current][2]*seek.value/1000);
one('.expand').onclick=async()=>{
 const v=getVideo();
 if(document.fullscreenElement)return document.exitFullscreen();
 if(one('.monitor').requestFullscreen){try{await one('.monitor').requestFullscreen();return}catch{}}
 if(v.webkitEnterFullscreen){start(v);v.webkitEnterFullscreen()}else{v.controls=true;v.parentElement.classList.add('native')}
};
player.addEventListener('play',()=>videos.forEach(v=>v.pause()));
window.addEventListener('pagehide',()=>getVideo().pause());
new ResizeObserver(()=>{rail.scrollLeft=current*stride()}).observe(rail);
select(initialReel);
rail.scrollLeft=initialReel*stride();
}
const groups=[
 ['writing','Songwriting','The reference vocal is a guide for your performance and cannot be released. Ask about ghostwriting, credits or buyouts before booking.',[
 ['Custom hook',100,'Lyrics and a reference vocal for your hook or chorus. Two business days.','https://book.stripe.com/eVqeVd3zA4Hp0kraP6fnO00'],
 ['Full songwriting',200,'Verses, hook and a vocal guide for the full song. Three to four business days.','https://buy.stripe.com/28E3cveee1vdgjp5uMfnO01']]],
 ['vocals','Recorded vocals','Confirm credits, splits and release terms with Deric before recording. Send your beat and direction after booking.',[
 ['Feature / verse',150,'A custom verse or hook written and recorded by Deric. Two business days.','https://buy.stripe.com/fZu4gz2vw0r92sz4qIfnO03'],
 ['Full record',275,'A full song written and performed by Deric on your beat. Three to four business days.','https://buy.stripe.com/9B66oH7PQddVc396yQfnO02']]],
 ['mixing','Vocal mixing','For one song up to four minutes. Send a stereo beat and dry vocal WAVs exported from the same starting point.',[
 ['Lead vocal mix',45,'Up to four vocal tracks over a stereo beat. One stereo WAV mix.','https://buy.stripe.com/9B68wPb22c9RebhbTafnO05'],
 ['Stacked vocal mix',80,'Up to nine vocal tracks including doubles and harmonies. One stereo WAV mix.','https://buy.stripe.com/14A3cv3zAgq79V16yQfnO06'],
 ['Mix & master',125,'Up to 15 vocal tracks. Separate stereo mix and mastered WAV files.','https://buy.stripe.com/eVq8wP3zA5Lt9V16yQfnO07']]]
];
const packageKeys={100:'custom-hook',200:'full-songwriting',150:'feature',275:'full-record',45:'lead-mix',80:'stacked-mix',125:'mix-master'};
const dialog=one('dialog');
for(const [id,name,terms,tiers] of groups){
 const d=document.createElement('details');d.id=id;d.innerHTML='<summary>'+name+'<span>from $'+tiers[0][1]+'</span></summary>';
 for(const [title,price,desc,link] of tiers){
 const row=document.createElement('div');row.className='tier';row.innerHTML='<h3>'+title+'</h3><p>'+desc+'</p><button class="pill">Book · $'+price+'</button>';
 one('button',row).onclick=()=>{
 const ask=one('#ask');ask.hidden=false;
 ask.href='project.html?package='+packageKeys[price]+(compact?'&layout=compact':'');
 one('h3',dialog).textContent=title+' · $'+price;one('p',dialog).textContent=desc+' '+terms;one('a',dialog).href=link;dialog.showModal()};
 d.append(row)
 }
 if(compact){
  const [file,caption,length]=reels[groups.findIndex(g=>g[0]===id)];
  const clip=document.createElement('button');
  clip.className='example';
  clip.innerHTML='<span class="still"><img src="assets/'+file+'.jpg" alt=""><i class="play"></i></span><strong>'+caption+'</strong><span>Watch · '+Math.round(length)+'s</span>';
  const viewer=one('#screen'),video=one('video',viewer);
  clip.onclick=()=>{
   player.pause();
   video.src='assets/'+file+'.mp4';video.poster='assets/'+file+'.jpg';
   video.setAttribute('aria-label',caption);one('h3',viewer).textContent=caption;
   viewer.showModal();video.play().catch(()=>{});
  };
  d.insertBefore(clip,one('.tier',d));
  const inquire=document.createElement('a');inquire.className='inquire';
  inquire.href='project.html?layout=compact&need='+(id==='mixing'?'engineering':id);
  inquire.textContent='Ask about '+name.toLowerCase();d.append(inquire)
 }
 one('#packages').append(d)
}
if(compact){
 const screen=one('#screen'),video=one('video',screen);
 screen.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
 screen.onclick=e=>{if(e.target===screen)screen.close()};
 player.onplay=()=>{video.pause();state()};
 one('#packages details').open=true;
}
function reveal(id){let el=document.getElementById(id.slice(1));if(el?.matches('#packages details')){el.open=true;el.scrollIntoView()}}
all('.strip a').forEach(a=>a.onclick=()=>reveal(a.hash));reveal(location.hash);
const samples=[['Part Time','62','C','part-time-mix'],['Wood','79','E','wood'],['Freaky Hoe','66','B♭','freaky-hoe-mix'],['Fuckin My Friend','89','G','fuckin-my-friend'],['Beneficial to Ya','76','B','beneficial-to-ya'],['Bright Like A','81','C','bright-like-a'],['All On Ya','64','A♭','all-on-ya'],['Bright Like A – Blue Hour','68','A','bright-like-a-blue-hour'],['Said It All','72','D','said-it-all-mix']];
samples.forEach(([title,bpm,key,src],i)=>{
 const b=document.createElement('button');b.className='play';b.setAttribute('aria-label','Play '+title);b.dataset.audio=src;b.innerHTML=title+'<small>'+bpm+' BPM · '+key+' minor</small>';all('.samples')[i<3?0:1].append(b)
});
one('.extra').ontoggle=e=>{if(!e.target.open&&e.target.contains(active))player.pause()};
