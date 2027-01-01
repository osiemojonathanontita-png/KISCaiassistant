(function(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const canMic=!!SR&&window.isSecureContext;
const $=id=>document.getElementById(id);
const NAME='Ann';                                   // change the assistant's name here
// The name must start the sentence, so talk about a person called Ann is mostly ignored
const WAKE=/^\s*(?:(?:hey|hi|hello|okay|ok)[,\s]+)?(?:ann|anne|anna)\b[,.!?]?\s*/i;
const PLACE={lat:-1.47,lon:36.96,name:'Kitengela'};

// ---------- Assistant page ----------
const nav=document.createElement('div');
nav.className='nav-item';nav.innerHTML='&#127897;&#65039; Assistant';
nav.onclick=()=>showPage('assistant',nav);
document.querySelector('.nav-item').after(nav);

const page=document.createElement('div');
page.id='assistant';page.className='page';
page.innerHTML=`
<div class="grid">
 <div class="glass">
  <div class="card-label">Talk to your assistant</div>
  <div id="chatLog"></div>
  <div class="row">
   <input id="cmd" class="search-input" placeholder="e.g. turn on the library">
   <button class="btn" id="micBtn">&#127908;</button>
   <button class="btn btn-on" id="sendBtn">Send</button>
  </div>
  <div class="row small">
   <label><input type="checkbox" id="speakOn" checked> Speak replies</label>
   <label><input type="checkbox" id="handsFree"> Hands-free: say "${NAME} ..."</label>
  </div>
 </div>
 <div class="glass">
  <div class="card-label">Quick actions</div>
  <div class="row" id="quick" style="margin-top:10px;"></div>
  <div class="card-label" style="margin-top:22px;">Music</div>
  <div id="track">Calm melody (built in)</div>
  <div class="row">
   <button class="btn" data-m="prev">&#9198;</button>
   <button class="btn btn-on" data-m="play">&#9654; Play</button>
   <button class="btn" data-m="pause">&#9208;</button>
   <button class="btn" data-m="next">&#9197;</button>
  </div>
  <div class="small">Volume <input type="range" id="vol" min="0" max="1" step="0.05" value="0.7"></div>
  <div class="small">Add songs from this device:<br><input type="file" id="songs" accept="audio/*" multiple></div>
 </div>
</div>`;
const main=document.querySelector('.main');
main.insertBefore(page,main.querySelector('.footer'));

function addPage(id,icon,label,html,before){
  const n=document.createElement('div');
  n.className='nav-item';n.dataset.page=id;n.innerHTML=icon+' '+label;
  n.onclick=()=>showPage(id,n);
  before.before(n);
  const el=document.createElement('div');el.id=id;el.className='page';el.innerHTML=html;
  main.insertBefore(el,main.querySelector('.footer'));
  return el;
}
nav.dataset.page='assistant';
const first=document.querySelector('.nav-item');first.dataset.page='dashboard';
const logo=document.querySelector('.sidebar-header img');

addPage('home','&#127968;','Home',`
 <div class="homeBox">
  <div id="homeLogo"></div>
  <h1><span>KISC</span> Home Assistant</h1>
  <p class="intro">Hello, I am <b>${NAME}</b>. Say <b>"${NAME}"</b> and then your instruction.</p>
  <div class="searchBar">
   <input id="homeCmd" placeholder="Or type an instruction here" autocomplete="off">
   <button id="homeMic" title="Speak">&#127908;</button>
  </div>
  <div id="micState">Starting the microphone...</div>
  <div class="row center">
   <button class="btn btn-on" id="homeGo">Do it</button>
   <button class="btn" id="homeSurprise">Tell me a story</button>
  </div>
  <div id="homeReply"></div>
 </div>
 <div class="glass weather">
  <div class="card-label">Weather in ${PLACE.name}</div>
  <div id="weatherNow">Loading the forecast...</div>
  <div id="weatherDays"></div>
  <div class="small">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></div>
 </div>
 <h2>How to use this system</h2>
 <div class="guide">
  <div class="glass"><h3>&#127908; Talk to ${NAME}</h3><ol><li>Open this page in Chrome or Edge.</li><li>Allow the microphone when asked. Tap the page once if it does not start.</li><li>Say "${NAME}, turn on the library". No button is needed.</li><li>Keep this page open and the screen on.</li></ol></div>
  <div class="glass"><h3>&#128268; Switch devices</h3><p>"${NAME}, turn off the boys"<br>"${NAME}, all off"<br>"${NAME}, status"</p><p>Or use <b>Building Controls</b> on the left. "All" leaves the water pumps and CCTV alone.</p></div>
  <div class="glass"><h3>&#9200; Schedules</h3><ol><li>Open <b>Lighting &amp; Schedules</b>.</li><li>Set the ON and OFF times and days, then enable.</li><li>In <b>Building Controls</b>, set the mode to AUTOMATIC.</li></ol></div>
  <div class="glass"><h3>&#128214; Stories, music and video</h3><p>"${NAME}, tell me a story about courage"<br>"${NAME}, play music"<br>"${NAME}, play fractions video on YouTube"<br>"${NAME}, stop"</p></div>
  <div class="glass"><h3>&#128241; SMS commands</h3><p>After the GSM module is fitted, the administrator's phone can send <b>ON LIBRARY</b>, <b>OFF ALL</b> or <b>STATUS</b>.</p></div>
  <div class="glass"><h3>&#128736; If something fails</h3><p><b>Connect to Wi-Fi message:</b> check the ESP32 power, its Wi-Fi and its light. Blue means connected.<br><b>Not hearing you:</b> check the microphone permission and internet.<br><b>Electrical fault:</b> call a qualified electrician.</p></div>
 </div>`,first);
if(logo)$('homeLogo').appendChild(logo.cloneNode());
first.classList.remove('active');

const after=nav.nextElementSibling;
addPage('stories','&#128214;','Story Time',`
 <div class="glass">
  <div class="card-label">Pick a story or ask for a new one</div>
  <div class="row" id="storyPicks" style="margin:12px 0;"></div>
  <div class="row">
   <input id="topic" class="search-input" placeholder="A story about...">
   <button class="btn btn-on" id="makeBtn">Create</button>
   <button class="btn" id="readBtn">&#128266; Read again</button>
   <button class="btn" id="quietBtn">Stop</button>
  </div>
  <div id="storyText">Your story will appear here.</div>
 </div>`,after);
addPage('youtube','&#9654;&#65039;','YouTube',`
 <div class="glass">
  <div class="card-label">Search YouTube or paste a video link</div>
  <div class="row" style="margin-top:12px;">
   <input id="ytq" class="search-input" placeholder="e.g. photosynthesis lesson">
   <button class="btn btn-on" id="ytBtn">Search</button>
   <button class="btn" id="ytClose">Stop video</button>
  </div>
  <div id="ytNote" class="small"></div>
  <div id="ytPlayer"></div>
  <div id="ytList"></div>
 </div>`,after);

const toast=document.createElement('div');toast.id='toast';document.body.appendChild(toast);
const originalShowPage=window.showPage;
window.showPage=(id,el)=>{
  originalShowPage(id,el||document.querySelector('[data-page="'+id+'"]'));
  document.body.classList.toggle('athome',id==='home');
  $('toast').style.display='none';
  window.scrollTo(0,0);
  window.dispatchEvent(new Event('resize')); // redraws charts
};
const current=()=>(document.querySelector('.page.active')||{}).id;

const fab=document.createElement('button');
fab.id='fab';fab.innerHTML='&#127908;';fab.title='Talk';
document.body.appendChild(fab);
const banner=document.createElement('div');
banner.id='offline';banner.textContent='Connect the controller to Wi-Fi';
document.body.appendChild(banner);

function add(text,who){
  const d=document.createElement('div');
  d.className='msg '+who;d.textContent=text;
  $('chatLog').appendChild(d);$('chatLog').scrollTop=1e9;
  if(who==='bot')echo(text);
}
let toastTimer;
function echo(text){
  const h=$('homeReply'),b=$('toast');
  if(!h||!b)return;
  h.textContent=text;h.style.display='block';
  clearTimeout(toastTimer);b.style.display='none';
  const on=document.querySelector('.page.active');
  if(on&&!['home','assistant','stories'].includes(on.id)){
    b.textContent=text;b.style.display='block';
    toastTimer=setTimeout(()=>b.style.display='none',9000);
  }
}

// ---------- Is the ESP32 connected? ----------
let online=false;
async function check(){
  try{online=(await fetch('/api/data')).ok;}catch(e){online=false;}
  banner.style.display=online?'none':'block';
  const link=$('linkText');
  link.textContent=online?'Live':'Connect to Wi-Fi';
  link.previousElementSibling.style.background=online?'#3b82f6':'#b91c1c';
}
setInterval(check,5000);check();

// ---------- Speaking ----------
let talking=false,rec=null,awakeUntil=0,blocked=false,retryAt=0;
let reading=0,readTimer=null,line=null;   // "reading" changes whenever a story is stopped
function hush(){reading++;clearTimeout(readTimer);if(window.speechSynthesis)speechSynthesis.cancel();talking=false;}
// Reads a long text one sentence at a time. During the long pauses the mic listens again.
function narrate(text){
  hush();
  if(!$('speakOn').checked||!window.speechSynthesis)return;
  const mine=reading,steps=[];
  text.split('\n').forEach(par=>{
    if(par==='~'){steps.push({wait:15000});return;}
    (par.match(/[^.!?]+[.!?"]*/g)||[]).forEach(t=>steps.push({text:t}));
    steps.push({wait:1200});
  });
  let i=0;
  (function next(){
    if(mine!==reading)return;
    const step=steps[i++];
    if(!step){talking=false;return;}
    if(step.wait){if(step.wait>5000)talking=false;readTimer=setTimeout(next,step.wait);return;}
    talking=true;if(rec)rec.abort();
    line=new SpeechSynthesisUtterance(step.text);line.rate=0.9;line.pitch=1.05;
    const v=chosenVoice();if(v){try{line.voice=v;line.lang=v.lang;}catch(e){}}
    line.onend=line.onerror=()=>{if(mine===reading)next();};
    speechSynthesis.speak(line);
  })();
}
function say(text){
  add(text,'bot');
  if(!$('speakOn').checked||!window.speechSynthesis)return;
  hush();
  // Short pieces: some browsers cut off long speech
  const parts=text.match(/[^.!?\n]+[.!?"]*/g)||[text];
  talking=true;if(rec)rec.abort();
  parts.forEach((s,i)=>{
    const u=new SpeechSynthesisUtterance(s);u.rate=0.96;u.pitch=1.05;
    const v=chosenVoice();if(v){try{u.voice=v;u.lang=v.lang;}catch(e){}}
    if(i===parts.length-1)u.onend=u.onerror=()=>{talking=false;};
    speechSynthesis.speak(u);
  });
}

// ---------- Ann's voice ----------
// Best sounding female voices first. Which ones exist depends on the browser and device.
const FEMALE=[/asilia/i,/(aria|jenny|sonia|libby|natasha|leah|ezinne).*(natural|online)/i,/google uk english female/i,
 /samantha|karen|moira|tessa|serena/i,/\b(zira|hazel|susan|imani)\b/i,/female/i,/google us english/i];
const english=()=>window.speechSynthesis?speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)):[];
function chosenVoice(){
  const all=english();
  let want='';try{want=localStorage.getItem('kisc-voice')||'';}catch(e){}
  const mine=all.find(v=>v.name===want);
  if(mine)return mine;
  for(const re of FEMALE){const v=all.find(v=>re.test(v.name));if(v)return v;}
  return null;
}
const voiceRow=document.createElement('div');
voiceRow.className='row small';
voiceRow.innerHTML='Voice <select id="voice" class="sel"></select><button class="btn" id="testVoice">Test voice</button>';
$('speakOn').closest('.row').after(voiceRow);
function listVoices(){
  const sel=$('voice'),now=chosenVoice();
  sel.innerHTML='';
  english().forEach(v=>sel.add(new Option(v.name+' - '+v.lang,v.name,false,!!now&&v.name===now.name)));
}
if(window.speechSynthesis){listVoices();speechSynthesis.addEventListener('voiceschanged',listVoices);}
$('voice').onchange=e=>{try{localStorage.setItem('kisc-voice',e.target.value);}catch(x){}};
$('testVoice').onclick=()=>say('Hello, I am '+NAME+'. How can I help you today?');

// ---------- Music ----------
const audio=new Audio();
let queue=[],queueAt=0;        // YouTube songs playing one after another
let songs=[],song=0,ac=null,gain=null,melody=null,note=0;
const TUNE=[262,330,392,440,392,330,294,349,440,392,330,294];
const vol=()=>+$('vol').value;
function unlockAudio(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return;
  if(!ac){ac=new C();gain=ac.createGain();gain.connect(ac.destination);}
  ac.resume();
}
document.addEventListener('click',unlockAudio,{once:true});
function stopMusic(){audio.pause();clearInterval(melody);melody=null;}
function playMelody(){
  unlockAudio();if(!ac)return;
  gain.gain.value=vol()*0.25;
  if(melody)return;
  melody=setInterval(()=>{
    const o=ac.createOscillator(),e=ac.createGain(),t=ac.currentTime;
    o.frequency.value=TUNE[note++%TUNE.length];
    e.gain.setValueAtTime(0.001,t);
    e.gain.exponentialRampToValueAtTime(1,t+0.1);
    e.gain.exponentialRampToValueAtTime(0.001,t+1.4);
    o.connect(e);e.connect(gain);o.start(t);o.stop(t+1.5);
  },650);
}
function play(){
  if(frame())closeVideo();
  if(!songs.length){$('track').textContent='Calm melody (built in)';playMelody();return;}
  clearInterval(melody);melody=null;
  if(audio.dataset.i!==String(song)){audio.src=songs[song].url;audio.dataset.i=song;}
  audio.volume=vol();$('track').textContent=songs[song].name;
  audio.play().catch(()=>add('Tap Play to start the music.','bot'));
}
function skip(step){
  if(frame()&&queue.length){queueAt=(queueAt+step+queue.length)%queue.length;playQueue();return;}
 if(songs.length)song=(song+step+songs.length)%songs.length;play();}
audio.onended=()=>skip(1);
$('songs').onchange=e=>{
  songs.forEach(s=>URL.revokeObjectURL(s.url));
  songs=[...e.target.files].map(f=>({name:f.name,url:URL.createObjectURL(f)}));
  song=0;delete audio.dataset.i;
  if(songs.length)play();
};
function setVol(v){$('vol').value=Math.max(0,Math.min(1,v));audio.volume=vol();if(gain)gain.gain.value=vol()*0.25;}
$('vol').oninput=()=>setVol(vol());
page.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>({play:play,pause:stopMusic,next:()=>skip(1),prev:()=>skip(-1)})[b.dataset.m]());

// ---------- Stories ----------
const STORIES={
 courage:"The Smallest Voice. Amani never raised her hand in class. One morning she noticed smoke curling from a socket in the library. Her heart pounded, but she stood up and spoke. The teacher switched off the power just in time. Amani learnt that courage is not the absence of fear. It is speaking while your knees are still shaking.",
 hope:"The Seed in the Dry Season. Wanjiru planted a seed when the soil was cracked and the sky was empty. Each evening she gave it one cup of water. For weeks nothing happened, and her friends laughed. Then one morning a tiny green leaf appeared. It had been growing roots all along. Some of your progress is also hidden, and it still counts.",
 friendship:"Two Lamps. During a long blackout, Neema had a solar lamp and Zawadi had none. Neema shared her light, and Zawadi shared what she knew about fractions. By the end of the night both had more than when they started. A friend does not need to have everything. A friend brings what she has.",
 robots:"The Robot Who Loved Chapati. A school robot was built to count chairs. Then it smelt chapati from the kitchen. It counted one chair, two chairs, three chapati. The cook laughed so much that she gave it an apron. It still cannot eat, but it is the proudest kitchen helper in the county."
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function makeStory(topic){
  const n=pick(['Akinyi','Halima','Chebet','Mwende','Atieno','Naserian']);
  const p=pick(['beside the school water tank','on the road to the market','in a quiet corner of the library','under an old acacia tree']);
  const T=topic.charAt(0).toUpperCase()+topic.slice(1);
  return pick([
    `${n} and the Notebook. One afternoon ${p}, ${n} found a small notebook with one word on the cover: ${T}. The pages were empty. Her grandmother told her to write in it each time she saw ${topic}. At first ${n} saw nothing. Then she began to notice it in a classmate, in a teacher, and one day in herself. By the end of term the notebook was full.`,
    `The Question of ${T}. ${n} was sitting ${p} when her little brother asked her what ${topic} meant. She did not know, so they set out to find someone who did. A farmer gave one answer and a nurse gave another. Walking home, they saw that they had spent the whole day learning together, and that was the best answer they had.`,
    `${n}'s Project. For the science fair, ${n} chose the topic of ${topic}. Her first idea failed. Her second idea failed louder. Sitting ${p}, she nearly gave up, then asked a friend for help. The third idea was not perfect, but it was theirs, and they presented it with pride.`
  ]);
}
function story(t){
  const m=t.match(/story (?:about|on|of) (.+)/);
  if(!m)return STORIES[pick(Object.keys(STORIES))];
  const k=m[1].replace(/[^a-z0-9 ]/g,'').trim().slice(0,40)||'hope';
  return STORIES[k]||makeStory(k);
}

// ---------- Story Time ----------
let lastStory='';
function tell(text){
  stopMusic();pauseVideo();lastStory=text;
  $('storyText').textContent=text.replace(/\n~\n/g,'\n\n* * *\n\n');showPage('stories');
  add(text.split('\n')[0]+' Say "'+NAME+', stop" in a pause, or press Stop.','bot');
  narrate(text);
}
Object.keys(STORIES).forEach(k=>{
  const b=document.createElement('button');b.className='btn';
  b.textContent=k.charAt(0).toUpperCase()+k.slice(1);
  b.onclick=()=>tell(STORIES[k]);$('storyPicks').appendChild(b);
});

// ---------- Stories that fit the mood ----------
const findMood=t=>MOODS.find(m=>m.match.test(t));
const storyOf=k=>(MOODS.find(m=>m.key===k)||{}).story||STORIES[k];
function session(m){
  const more=SESSIONS[m.key].map(storyOf);
  return [m.open,m.story,'~',BREAK,more.join('\n~\nHere is the next one.\n'),'~',m.close].join('\n');
}
function moodTell(m){
  tell(session(m));
  if(m.key!=='happy')playMelody();      // soft music under the story
}
MOODS.forEach(m=>{
  const b=document.createElement('button');b.className='btn';b.textContent=m.label;
  b.onclick=()=>moodTell(m);$('storyPicks').appendChild(b);
});

// ---------- YouTube ----------
const frame=()=>$('ytPlayer').querySelector('iframe');
function pauseVideo(){const f=frame();if(f)f.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}','*');}
function closeVideo(){$('ytPlayer').innerHTML='';queue=[];}
function showVideo(id,next){
  stopMusic();hush();
  $('ytPlayer').innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&enablejsapi=1'+(next&&next.length?'&playlist='+next.join(','):'')+'" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
}
async function youtube(q){
  q=q.trim();showPage('youtube');
  if(!q){$('ytq').focus();return;}
  if(crisis(q)){help();return;}
  const link=q.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
  $('ytList').innerHTML='';
  if(link){showVideo(link[1]);$('ytNote').textContent='';return;}
  $('ytq').value=q;$('ytNote').textContent='Searching...';
  let found=null;
  try{const r=await fetch('/api/youtube?q='+encodeURIComponent(q));if(r.ok)found=await r.json();}catch(e){}
  if(found&&found.length){
    $('ytNote').textContent='';
    found.forEach(v=>{
      const b=document.createElement('button');b.className='video';
      const img=document.createElement('img');img.src='https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg';img.alt='';
      const t=document.createElement('span');t.textContent=v.title;
      b.append(img,t);b.onclick=()=>{showVideo(v.id);window.scrollTo(0,0);};
      $('ytList').appendChild(b);
    });
    showVideo(found[0].id);
    return;
  }
  // No search key on the server: open YouTube itself
  $('ytNote').textContent=found?'No videos found. ':'Search inside this page is not set up yet. ';
  const a=document.createElement('a');a.className='btn btn-on';a.target='_blank';a.rel='noopener';
  a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(q);
  a.textContent='Open results on YouTube';
  $('ytNote').appendChild(a);
}

// ---------- Music from YouTube ----------
const found={};   // remembers searches, to save the daily allowance
function playQueue(){showVideo(queue[queueAt],queue.slice(queueAt+1));}
async function music(q){
  const words=(q||'calm instrumental study')+' music';
  if(!found[words]){
    try{const r=await fetch('/api/youtube?q='+encodeURIComponent(words));if(r.ok)found[words]=await r.json();}catch(e){}
  }
  const list=found[words];
  if(!list||!list.length){
    play();add('YouTube music is not available, so I am playing the built-in melody.','bot');return;
  }
  queue=list.map(v=>v.id);queueAt=0;
  showPage('youtube');$('ytList').innerHTML='';$('ytNote').textContent='Playing: '+words;
  playQueue();add('Playing '+words+'.','bot');
}

// ---------- Safety ----------
const crisis=t=>/suicid|kill(ing)? myself|end (my|it) (life|all)|want to die|don'?t want to (live|be alive)|better off dead|hurt(ing)? myself|self.?harm|cut(ting)? myself|no reason to live|not worth living|tired of (living|life)|can'?t go on|wish i (was|were) dead|disappear forever/i.test(t);
function help(){
  hush();stopMusic();closeVideo();$('ytList').innerHTML='';$('handsFree').checked=false;
  if(current()!=='home')showPage('assistant');
  add('I am really glad you said this, and I want you to be safe. I am only a program, so please tell a teacher, counsellor, parent or another adult you trust right now, and stay with them.\n\nChildline Kenya: 116, free\nKenya Red Cross: 1199, free\nIn immediate danger: 999 or 112','bot');
}

// ---------- Weather ----------
const sky=c=>c===0?['\u2600\ufe0f','Sunny']:c<=2?['\u26c5','Partly cloudy']:c===3?['\u2601\ufe0f','Cloudy']:c<=48?['\ud83c\udf2b\ufe0f','Fog']:c<=67||(c>=80&&c<=82)?['\ud83c\udf27\ufe0f','Rain']:c>=95?['\u26c8\ufe0f','Thunderstorm']:['\u2744\ufe0f','Snow'];
let weather=null;
async function loadWeather(){
  try{
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+PLACE.lat+'&longitude='+PLACE.lon+
      '&current=temperature_2m,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Africa%2FNairobi&forecast_days=6');
    if(!r.ok)throw new Error(r.status);
    weather=await r.json();
    const c=weather.current,d=weather.daily,n=sky(c.weather_code);
    $('weatherNow').innerHTML='<i>'+n[0]+'</i><b>'+Math.round(c.temperature_2m)+'&deg;C</b><span>'+n[1]+'<br>Humidity '+c.relative_humidity_2m+'%</span>';
    $('weatherDays').innerHTML=d.time.map((t,i)=>'<div><b>'+(i?new Date(t+'T12:00').toLocaleDateString('en-GB',{weekday:'short'}):'Today')+'</b><i title="'+sky(d.weather_code[i])[1]+'">'+sky(d.weather_code[i])[0]+'</i>'+
      Math.round(d.temperature_2m_max[i])+'&deg; / '+Math.round(d.temperature_2m_min[i])+'&deg;<small>Rain '+d.precipitation_probability_max[i]+'%</small></div>').join('');
  }catch(e){if(!weather)$('weatherNow').textContent='The forecast is not available right now.';}
}
loadWeather();setInterval(loadWeather,1800000);
function sayWeather(tomorrow){
  if(!weather){say('I do not have the forecast right now.');return;}
  const d=weather.daily,i=tomorrow?1:0;
  say((tomorrow?'Tomorrow':'Today')+' in '+PLACE.name+': '+sky(d.weather_code[i])[1].toLowerCase()+', up to '+Math.round(d.temperature_2m_max[i])+' degrees, with a '+d.precipitation_probability_max[i]+' percent chance of rain.');
}

// ---------- Commands ----------
const ROOMS=[ // CCTV first, so "cctv office" is not also read as the main office
 [7,/cctv( office)?|camera/g],[0,/main( office)?|admin( office)?|\boffice\b/g],[1,/girls?/g],[2,/boys?/g],
 [3,/library/g],[4,/junior( school)?/g],[5,/\bb\.? ?i\.? ?c\b/g],[6,/water( pumps?)?|pumps?/g]];
const zone=i=>currentData.buildings[i].name.toLowerCase();
async function switchMany(ids,on){
  if(!online||!currentData.buildings){say('The controller is offline, so I have not changed anything.');return;}
  try{
    for(const i of ids){
      const r=await fetch('/api/relay?r='+(i+1)+'&s='+(on?1:0));
      if(!r.ok)throw new Error('relay');
    }
  }catch(e){say('I could not reach the controller. Please check its Wi-Fi.');return;}
  say('Turning '+(on?'on ':'off ')+ids.map(zone).join(', ')+'.');
}
async function run(raw){
  raw=raw.replace(WAKE,'');
  const t=raw.toLowerCase().trim();
  if(!t)return;
  add(raw,'me');

  // Safety comes first: no story, music or video here, point to real people
  if(crisis(t)){help();return;}
  if(/weather|forecast|will it rain/.test(t)){showPage('home');sayWeather(/tomorrow/.test(t));return;}
  let m;
  if(/youtube|\bvideos?\b/.test(t)&&!/\b(music|songs?)\b/.test(t)&&!/turn|switch|stop|close/.test(t)){
    youtube(/youtu\.?be.*[\/=]/.test(t)?raw:t.replace(/\b(please|play|search|for|open|show|me|find|watch|on|in|youtube|a|the|videos?|of|about)\b/g,' ').replace(/\s+/g,' '));
    return;
  }
  if((m=t.match(/^(?:please )?(?:open|show|go to|go)\s+(?:me )?(?:the )?(.+)/))){
    const names={home:'home',dashboard:'dashboard',building:'controls',control:'controls',solar:'solar',battery:'solar',power:'power',chart:'charts',schedule:'schedules',usage:'usage',gsm:'gsm',alert:'gsm',network:'network',automation:'automation',system:'system',assistant:'assistant',stor:'stories'};
    const k=Object.keys(names).find(k=>m[1].includes(k));
    if(k){showPage(names[k]);add('Opening '+names[k]+'.','bot');return;}
  }
  if(/^(go )?(back )?home$/.test(t)){showPage('home');return;}
  // A feeling, described in the person's own words, or a story asked for by mood
  const mood=findMood(t);
  if(mood&&/\b(i|i'm|im|me|my|we|our|feel|feeling|story)\b/.test(t)&&!/turn|switch|volume|youtube|video|\bplay\b|weather/.test(t)){
    moodTell(mood);return;
  }
  if(/story/.test(t)&&!/stop/.test(t)){
    if(/story (about|on|of) /.test(t))tell(story(t));
    else moodTell(MOODS.find(m=>m.key==='happy'));
    return;
  }
  if(/\b(be quiet|quiet|stop (talking|reading|the story))\b/.test(t)){hush();add('Okay.','bot');return;}
  if(/(stop|close|pause).*video/.test(t)){closeVideo();add('Video stopped.','bot');return;}
  if(/next (song|track)|^next$|skip/.test(t)){skip(1);return;}
  if(/previous (song|track)/.test(t)){skip(-1);return;}
  if(/louder|volume up/.test(t)){setVol(vol()+0.15);add('Volume up.','bot');return;}
  if(/quieter|volume down|softer/.test(t)){setVol(vol()-0.15);add('Volume down.','bot');return;}
  if(/^(stop|pause)\b.*(music|song)?$/.test(t)){hush();stopMusic();closeVideo();add('Stopped.','bot');return;}
  if(/\b(play|music|song)\b/.test(t)&&!/turn|switch/.test(t)){
    hush();
    const q=t.replace(/\b(please|play|some|me|us|a|the|music|songs?|on|from|youtube)\b/g,' ').replace(/\s+/g,' ').trim();
    if(!q&&songs.length){play();add('Playing your songs.','bot');}else music(q);
    return;
  }

  let rest=t;const ids=[];
  ROOMS.forEach(([i,re])=>{if(rest.match(re)){ids.push(i);rest=rest.replace(re,' ');}});

  if(/status|^(is|are|which|what)\b/.test(t)){
    if(!online||!currentData.buildings){say('The controller is offline, so I do not know the status.');return;}
    const list=ids.length?ids:currentData.buildings.map((b,i)=>i).filter(i=>currentData.buildings[i].state);
    say(list.length?list.map(i=>zone(i)+' is '+(currentData.buildings[i].state?'on':'off')).join(', ')+'.':'Everything is off.');
    return;
  }
  if(/don'?t|do not|\bnot\b/.test(t)){say('Okay, I will not change anything.');return;}
  const on=/\boff\b/.test(t)?false:/\bon\b/.test(t)?true:null;
  if(on!==null&&ids.length){switchMany(ids,on);return;}
  if(on!==null&&/\b(all|everything)\b/.test(t)){switchMany([0,1,2,3,4,5],on);return;} // pumps and CCTV left alone
  if(/\b(hello|hi|jambo|habari)\b/.test(t)){say('Hello, I am '+NAME+'. I can switch zones, give the weather, play music and tell stories.');return;}
  say('Try: turn on the library, all off, play music, tell me a story about courage, or I feel low.');
}

[['All on','all on'],['All off','all off'],['Status','status'],['Tell a story','tell me a story'],['I feel low','i feel low'],['Quiet','stop']].forEach(([label,c])=>{
  const b=document.createElement('button');b.className='btn';b.textContent=label;
  b.onclick=()=>run(c);$('quick').appendChild(b);
});
function sendTyped(){const v=$('cmd').value;$('cmd').value='';run(v);}
$('sendBtn').onclick=sendTyped;
$('cmd').onkeydown=e=>{if(e.key==='Enter')sendTyped();};

// ---------- Microphone and wake word ----------
function state(){
  const t=!canMic?'Voice needs Chrome or Edge. You can still type.':
    blocked?'Tap anywhere to allow the microphone.':
    !rec?($('handsFree').checked?'Starting the microphone...':'Hands-free is off. Press the mic to speak.'):
    Date.now()<awakeUntil?'Listening. Say your instruction.':'Say "'+NAME+'" to begin.';
  $('micState').textContent=t;
  const hot=!!rec&&Date.now()<awakeUntil;
  [fab,$('micBtn'),$('homeMic')].forEach(b=>b.classList.toggle('listening',hot));
}
function heard(text){
  const m=text.match(WAKE);
  if(Date.now()<awakeUntil){awakeUntil=0;run(m?text.slice(m.index+m[0].length)||text:text);return;}
  if(!m)return;                       // ignore talk that does not use the name
  const order=text.slice(m.index+m[0].length).trim();
  if(order)run(order);
  else{awakeUntil=Date.now()+9000;say('Yes?');}
}
function listen(){
  if(!canMic||rec)return;
  rec=new SR();rec.lang='en-KE';rec.continuous=true;
  rec.onresult=e=>{
    for(let i=e.resultIndex;i<e.results.length;i++)
      if(e.results[i].isFinal&&!talking)heard(e.results[i][0].transcript.trim());
  };
  rec.onerror=e=>{
    if(e.error==='not-allowed'||e.error==='service-not-allowed')blocked=true;
    if(e.error==='network'||e.error==='audio-capture')retryAt=Date.now()+15000;
  };
  rec.onend=()=>{rec=null;state();};
  try{rec.start();}catch(e){rec=null;}
  state();
}
function tapMic(){
  if(!canMic){
    ($(current()==='home'?'homeCmd':'cmd')).focus();
    add('This browser does not support voice commands. Try Chrome, or use the microphone on your phone keyboard.','bot');
    return;
  }
  hush();stopMusic();pauseVideo();
  blocked=false;retryAt=0;awakeUntil=Date.now()+9000;
  listen();state();
}
fab.onclick=$('micBtn').onclick=$('homeMic').onclick=tapMic;
function saved(){try{return localStorage.getItem('kisc-handsfree')!=='off';}catch(e){return true;}}
$('handsFree').checked=saved();
$('handsFree').onchange=e=>{
  try{localStorage.setItem('kisc-handsfree',e.target.checked?'on':'off');}catch(x){}
  if(e.target.checked){blocked=false;listen();}else if(rec)rec.abort();
  state();
};
document.addEventListener('click',()=>{if(blocked&&$('handsFree').checked){blocked=false;listen();}});
setInterval(()=>{
  if($('handsFree').checked&&!rec&&!talking&&!blocked&&!document.hidden&&Date.now()>retryAt)listen();
  state();
},1000);
function sendFrom(id){const v=$(id).value;$(id).value='';run(v);}
$('homeGo').onclick=()=>sendFrom('homeCmd');
$('homeCmd').onkeydown=e=>{if(e.key==='Enter')sendFrom('homeCmd');};
$('homeSurprise').onclick=()=>run('tell me a story');
function make(){
  const v=$('topic').value.trim();
  if(crisis(v)){help();return;}
  tell(story('story about '+(v.toLowerCase()||'hope')));
}
$('makeBtn').onclick=make;
$('topic').onkeydown=e=>{if(e.key==='Enter')make();};
$('readBtn').onclick=()=>{if(lastStory)narrate(lastStory);};
$('quietBtn').onclick=hush;
$('ytBtn').onclick=()=>youtube($('ytq').value);
$('ytq').onkeydown=e=>{if(e.key==='Enter')youtube($('ytq').value);};
$('ytClose').onclick=closeVideo;
$('handsFree').onchange=e=>{if(e.target.checked)listen();else if(rec)rec.abort();};
setInterval(()=>{if($('handsFree').checked&&!rec&&!talking&&!document.hidden)listen();},1000);

add('Hello, I am '+NAME+'. Say my name and then an instruction.','bot');
$('homeReply').style.display='none';
showPage('home');
if($('handsFree').checked)listen();
})();
