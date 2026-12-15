const one=(q,p=document)=>p.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const hamburger=one(".menu"),nav=one("nav");
function toggle(on){hamburger.setAttribute('aria-expanded',on);nav.classList.toggle("open",on)}
hamburger.onclick=()=>toggle(!nav.classList.contains("open"));
document.addEventListener('click',e=>{if(!hamburger.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);hamburger.focus()}});
const player=new Audio();let active;
function state(){
 const on=!player.paused;
 document.body.classList.toggle('listening',on);
 if(active){active.classList.toggle('playing',on);active.setAttribute('aria-pressed',on);active.setAttribute('aria-label',(on?'Pause ':'Play ')+active.dataset.name)}
}
function listen(b){
 if(active!==b){player.pause();state();active=b;player.src=b.dataset.src||'assets/'+b.dataset.audio+'.mp3';}
 if(!player.paused)return player.pause();
 one('video')?.pause();player.play().catch(e=>{if(e.name!=='AbortError'){state();if(b.isConnected&&!b.dataset.src){const status=document.createElement('a');status.className='line';status.textContent='Open audio in a new tab';status.href=player.src;status.target='_blank';status.rel='noopener';one('.audio-fallback')?.remove();status.classList.add('audio-fallback');b.parentElement.insertAdjacentElement('afterend',status)}}});
}
player.onplay=player.onpause=player.onended=state;
document.addEventListener('click',e=>{const b=e.target.closest('[data-audio]');if(b){b.dataset.name=b.dataset.name||b.getAttribute('aria-label').replace(/^Play /,'');listen(b)}});
window.addEventListener('pagehide',()=>{player.pause();one('video')?.pause()});
