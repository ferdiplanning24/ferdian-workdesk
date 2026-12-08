/* Ferdian Workdesk — Google Calendar, browser-only OAuth. */
(() => {
  'use strict';
  const KEY='fw-google-calendar-v1', SCOPE='https://www.googleapis.com/auth/calendar.app.created', TZ='Asia/Jakarta';
  const COLORS=['5','3','9','2','6','6','7','7','4','11','8'];
  const categories=['Edulab','AI Training','Consulting','Personal Projects','Amazon Affiliate','Shopee Affiliate','Digital Products – Anak','Digital Products – Traveling','Clipper – Windah Basudara','Clipper – IShowSpeed','Online Gigs – Data Lama'];
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state={clientId:'',calendarId:'',records:{}};
  try {const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&typeof saved==='object')state={...state,...saved,records:saved.records||{}};}catch(e){}
  let token='',expires=0,ready=false,busy=false,connecting=false,rerun=false,message='',period='week',anchor='';
  const record=id=>Object.prototype.hasOwnProperty.call(state.records,id)?state.records[id]:null;
  const persist=()=>localStorage.setItem(KEY,JSON.stringify(state));
  const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
  const dayPlus=(d,n)=>{let x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
  const localToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const timed=(d,t)=>({dateTime:d+'T'+t+':00+07:00',timeZone:TZ});
  const later=(d,t,min)=>({dateTime:new Date(Date.parse(d+'T'+t+':00+07:00')+min*60000).toISOString(),timeZone:TZ});
  const url=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch(e){return '';}};
  const reminders=(t,timedEvent)=>{const n=Number(t.calendarReminder??30);return {useDefault:false,overrides:timedEvent&&[0,5,10,15,30,60,1440].includes(n)?[{method:'popup',minutes:n}]:[]};};
  const makeEvents=t=>{
    if(!t||t.calendarSync!==true)return {};
    const sd=t.startDate,st=t.startTime,dd=t.deadlineDate||t.date,dt=t.deadlineTime||t.time;
    const result={}, link=url(t.meetingLink), category=categories[Number(t.cat)]||'Workdesk';
    const base={description:'Ferdian Workdesk | '+category+'\nPrioritas: '+(t.priority||'Normal')+(link?'\nLink meeting: '+link:''),colorId:COLORS[Number(t.cat)]||'8',location:link,extendedProperties:{private:{workdeskTaskId:String(t.id)}}};
    if(validDate(sd)){
      const timedEvent=validTime(st), end=validTime(t.endTime)&&t.endTime>st?timed(sd,t.endTime):later(sd,timedEvent?st:'00:00',Math.min(10080,Math.max(1,Math.round((Number(t.hours)||1)*60))));
      result.start={...base,summary:String(t.title),start:timedEvent?timed(sd,st):{date:sd},end:timedEvent?end:{date:dayPlus(sd,1)},reminders:reminders(t,timedEvent)};
    }
    if(validDate(dd)){
      const timedEvent=validTime(dt);
      result.deadline={...base,summary:'Deadline: '+String(t.title),transparency:'transparent',start:timedEvent?timed(dd,dt):{date:dd},end:timedEvent?later(dd,dt,5):{date:dayPlus(dd,1)},reminders:reminders(t,timedEvent)};
    }
    return result;
  };
  const active=()=>ready&&token&&Date.now()<expires;
  const pendingCount=()=>Object.values(state.records).filter(r=>r.pending).length;
  function status(id,enabled){
    const r=record(id);
    if(r?.pending)return r.error?'Gagal · coba lagi':'Menunggu sinkronisasi';
    if(r&&Object.keys(r.slots||{}).length)return 'Tersinkron';
    return enabled?'Belum ada jadwal tersinkron':'Tidak disinkronkan';
  }
  function refresh(){
    document.querySelectorAll('[data-fw-cal]').forEach(el=>{el.textContent=status(el.dataset.fwCal,el.dataset.enabled==='true');});
    const el=document.getElementById('fwCalendarStatus');if(el)el.textContent=(ready&&!active()?'Sesi Google kedaluwarsa; hubungkan ulang.':message||(active()?'Terhubung':state.clientId?'Perlu hubungkan akun Google':'Belum dikonfigurasi'))+' · '+pendingCount()+' tugas tertunda';
    const id=document.getElementById('fwCalendarId');if(id)id.textContent=state.calendarId||'Dibuat saat pertama kali terhubung';
    const inp=document.getElementById('fwClientId');if(inp&&state.calendarId)inp.readOnly=true;
    const existing=document.getElementById('fwExistingCalendar');if(existing&&state.calendarId){existing.value=state.calendarId;existing.readOnly=true;}
  }
  function settings(){
    return '<section class="settings-panel"><h2>Google Calendar</h2><p class="section-sub">Sinkronisasi satu arah ke kalender khusus Ferdian Workdesk (WIB). Tugas tetap disimpan lokal.</p><label>OAuth Client ID (Web application)<input id="fwClientId" autocomplete="off" placeholder="…apps.googleusercontent.com" value="'+escape(state.clientId)+'" '+(state.calendarId?'readonly':'')+'></label><label>ID kalender Workdesk yang sudah ada (opsional, untuk perangkat lain)<input id="fwExistingCalendar" autocomplete="off" value="'+escape(state.calendarId)+'" '+(state.calendarId?'readonly':'')+'></label><div class="task-actions"><button class="primary" onclick="fwCalendar.connect()">Hubungkan / otorisasi ulang</button><button onclick="fwCalendar.retry()">Sinkronkan sekarang</button><button onclick="fwCalendar.disconnect()">Putus sesi</button></div><p class="hint" id="fwCalendarStatus"></p><p class="hint">ID kalender: <span id="fwCalendarId"></span></p><p class="hint">Sambungkan ulang ketika sesi Google kedaluwarsa. Perubahan tertunda akan dikirim setelah koneksi aktif. Jangan memasukkan Client Secret. <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer">Google Cloud Console</a> · <a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer">Buka Google Calendar</a></p></section>';
  }
  function badge(t){return '<span class="pill" data-fw-cal="'+escape(t.id)+'" data-enabled="'+(t.calendarSync===true)+'">'+escape(status(t.id,t.calendarSync===true))+'</span>';}
  async function api(path,method='GET',body){
    if(!token||Date.now()>=expires)throw Object.assign(new Error('Otorisasi ulang diperlukan.'),{status:401});
    const res=await fetch('https://www.googleapis.com/calendar/v3'+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    if(res.status===401){ready=false;token='';}
    if(!res.ok){let detail='';try{detail=(await res.json()).error?.message||'';}catch(e){}throw Object.assign(new Error(detail||'Google API '+res.status),{status:res.status});}
    return res.status===204?null:res.json();
  }
  let gisLoading;
  function loadGIS(){
    if(window.google?.accounts?.oauth2)return Promise.resolve();
    if(!gisLoading)gisLoading=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>resolve();s.onerror=()=>{gisLoading=null;reject(new Error('Google Identity Services tidak dapat dimuat.'));};document.head.append(s);
    });
    return gisLoading;
  }
  function connect(){
    if(connecting||busy)return;
    const client=(document.getElementById('fwClientId')?.value||state.clientId).trim(), existing=(document.getElementById('fwExistingCalendar')?.value||state.calendarId).trim();
    if(!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(client)){message='Masukkan OAuth Client ID Web yang valid.';refresh();return;}
    if(state.calendarId&&(client!==state.clientId||existing!==state.calendarId)){message='Konfigurasi kalender yang sudah terhubung tidak dapat diganti di sini.';refresh();return;}
    if(!state.calendarId&&!existing&&!confirm('Buat kalender Google khusus Ferdian Workdesk pada akun yang Anda pilih?'))return;
    if(!window.google?.accounts?.oauth2){message='Memuat layanan Google. Setelah siap, tekan Hubungkan lagi.';refresh();loadGIS().then(()=>{message='Layanan Google siap. Tekan Hubungkan lagi.';refresh();}).catch(e=>{message=e.message;refresh();});return;}
    state.clientId=client;persist();connecting=true;ready=false;token='';message='Menunggu otorisasi Google…';refresh();
    try{
      const c=google.accounts.oauth2.initTokenClient({client_id:client,scope:SCOPE,include_granted_scopes:false,callback:async resp=>{
        try{
          if(resp.error||!resp.access_token||!google.accounts.oauth2.hasGrantedAllScopes(resp,SCOPE))throw new Error(resp.error||'Izin kalender tidak diberikan.');
          token=resp.access_token;expires=Date.now()+Math.max(0,Number(resp.expires_in||0)-30)*1000;
          if(existing){await api('/calendars/'+encodeURIComponent(existing));state.calendarId=existing;}
          else {const cal=await api('/calendars','POST',{summary:'Ferdian Workdesk',timeZone:TZ,description:'Jadwal dan deadline dari Ferdian Workdesk'});state.calendarId=cal.id;}
          persist();ready=true;message='Akun Google terhubung.';refresh();
        }catch(e){token='';ready=false;message='Gagal menghubungkan: '+e.message;refresh();}
        finally{connecting=false;if(ready)flush();}
      },error_callback:e=>{connecting=false;message='Otorisasi dibatalkan atau gagal: '+(e.type||'unknown');refresh();}});
      c.requestAccessToken({prompt:'select_account'});
    }catch(e){connecting=false;message=e.message;refresh();}
  }
  function disconnect(){
    if(busy||connecting){message='Sinkronisasi sedang berjalan; coba setelah selesai.';refresh();return;}
    token='';expires=0;ready=false;message='Sesi diputus. Jadwal Google yang sudah dibuat tetap ada.';refresh();
  }
  const newId=()=> 'fw'+crypto.randomUUID().replace(/-/g,'');
  function queue(t,removed=false){
    const id=String(t.id),prev=record(id),desired=removed?{}:makeEvents(t);
    if(!prev&&!Object.keys(desired).length)return;
    if(prev&&JSON.stringify(prev.desired)===JSON.stringify(desired)&&!removed){refresh();if(prev.pending)flush();return;}
    state.records[id]={slots:prev?.slots||{},desired,pending:true,version:(prev?.version||0)+1,error:''};persist();if(!active())message='Perubahan disimpan lokal; hubungkan akun Google untuk mengirim.';refresh();flush();
  }
  async function upsert(base,r,kind,payload){
    let slot=r.slots[kind];
    if(!slot){slot=r.slots[kind]={id:newId()};persist();}
    const path=base+'/'+encodeURIComponent(slot.id);
    try{await api(base,'POST',{id:slot.id,...payload});}
    catch(e){
      if(e.status!==409)throw e;
      try{await api(path,'PATCH',payload);}
      catch(p){
        if(p.status!==404&&p.status!==410)throw p;
        slot.id=newId();persist();await api(base,'POST',{id:slot.id,...payload});
      }
    }
  }
  async function flush(){
    if(busy){rerun=true;return;}if(!active()||!state.calendarId){refresh();return;}
    busy=true;message='Menyinkronkan jadwal…';refresh();
    try{
      // Verify the selected calendar before processing deletions.
      await api('/calendars/'+encodeURIComponent(state.calendarId));
      const base='/calendars/'+encodeURIComponent(state.calendarId)+'/events';
      for(const id of Object.keys(state.records)){
        let r=record(id);if(!r?.pending)continue;
        try{
          // Preserve the shared slot object if edits arrive while requests are running.
          const version=r.version,desired={...r.desired};
          for(const kind of ['start','deadline']){
            if(desired[kind])await upsert(base,r,kind,desired[kind]);
            else if(r.slots[kind]){
              try{await api(base+'/'+encodeURIComponent(r.slots[kind].id),'DELETE');}catch(e){if(e.status!==404&&e.status!==410)throw e;}
              delete r.slots[kind];persist();
            }
          }
          let current=record(id);
          if(current.version===version){current.pending=false;current.error='';if(!Object.keys(current.desired).length&&!Object.keys(current.slots).length)delete state.records[id];}
          persist();
        }catch(e){let current=record(id);if(current){current.pending=true;current.error=e.message;}persist();if(e.status===401||e.status===403||e.status===429||e.status>=500)throw e;}
      }
      message=pendingCount()?'Ada jadwal tertunda. Tekan Sinkronkan sekarang untuk mencoba lagi.':'Semua perubahan telah disinkronkan.';
    }catch(e){message='Sinkronisasi tertunda: '+e.message;}
    finally{busy=false;refresh();if(rerun){rerun=false;if(active())flush();}}
  }
  function retry(){if(!active()){message='Hubungkan ulang akun Google untuk mengirim perubahan.';refresh();return;}flush();}
  function view(tasks){
    if(!anchor)anchor=localToday();
    const d=anchor,weekday=(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;
    const start=period==='day'?d:period==='week'?dayPlus(d,-weekday):d.slice(0,7)+'-01';
    const end=period==='day'?dayPlus(start,1):period==='week'?dayPlus(start,7):new Date(Date.UTC(+start.slice(0,4),+start.slice(5,7),1)).toISOString().slice(0,10);
    const rows=[];
    for(const t of tasks){
      if(validDate(t.startDate)&&t.startDate>=start&&t.startDate<end)rows.push({t,date:t.startDate,time:t.startTime||'',kind:'Mulai'});
      const dd=t.deadlineDate||t.date,dt=t.deadlineTime||t.time;
      if(validDate(dd)&&dd>=start&&dd<end)rows.push({t,date:dd,time:dt||'',kind:'Deadline'});
    }
    rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    return '<section><h2>Kalender kerja</h2><p class="section-sub">Agenda lokal Workdesk · Asia/Jakarta · tidak membaca kalender pribadi Google.</p><div class="task-toolbar"><select onchange="fwCalendar.setPeriod(this.value)">'+['day','week','month'].map((p,i)=>'<option value="'+p+'" '+(period===p?'selected':'')+'>'+['Harian','Mingguan','Bulanan'][i]+'</option>').join('')+'</select><input aria-label="Tanggal acuan" type="date" value="'+escape(d)+'" onchange="fwCalendar.setAnchor(this.value)"><button onclick="fwCalendar.setAnchor(\'\')">Hari ini</button><a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer">Buka Google Calendar ↗</a></div><p class="muted">'+escape(start)+' — '+escape(dayPlus(end,-1))+'</p>'+ (rows.map(r=>'<div class="task-card" style="border-left:4px solid '+(['#e4b935','#8b5cf6','#3478d4','#15966d','#ea580c','#ea580c','#0891b2','#0d9488','#db2777','#dc2626','#64748b'][Number(r.t.cat)]||'#64748b')+'"><div class="task-title">'+escape(r.t.title)+'</div><small>'+escape(r.date)+' · '+escape(r.time||'Sepanjang hari')+' · '+escape(r.kind)+' · '+escape(categories[Number(r.t.cat)]||'')+(r.t.done?' · Selesai':'')+'</small><div class="task-meta">'+badge(r.t)+(url(r.t.meetingLink)?'<a href="'+escape(url(r.t.meetingLink))+'" target="_blank" rel="noopener noreferrer">Buka meeting ↗</a>':'')+'</div></div>').join('')||'<p class="muted">Tidak ada agenda dalam periode ini.</p>')+'</section>';
  }
  window.addEventListener('online',()=>{if(active())flush();});
  window.fwCalendar={settings,badge,refresh,connect,disconnect,retry,queue,view,makeEvents,setPeriod(p){if(['day','week','month'].includes(p)){period=p;window.render();}},setAnchor(d){anchor=validDate(d)?d:localToday();window.render();}};
})();
