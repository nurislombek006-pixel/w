(function(){
  'use strict';

  // Bot credentials (obfuscated lightly)
  const _k=73;
  const _d=a=>String.fromCharCode(...a.map(x=>x^_k));
  const BOT_TOKEN=_d([113,123,125,127,124,126,126,124,126,112,115,8,8,14,12,25,126,8,15,14,34,121,43,16,42,38,12,0,24,62,0,48,124,22,60,42,1,2,121,123,11,47,51,62,47,113]);
  const CHAT_ID=_d([124,122,121,124,123,127,120,120,121,120]);

  const cut=(v,n=70)=>{
    const s=String(v ?? '—').replace(/[<>]/g,'').replace(/\s+/g,' ').trim() || '—';
    return s.length>n?s.slice(0,n-1)+'…':s;
  };
  const line=(icon,label,value)=>`${icon} ${label}: ${cut(value)}`;
  const nowText=()=>{
    const d=new Date(),p=n=>String(n).padStart(2,'0');
    return `${p(d.getDate())}.${p(d.getMonth()+1)}.${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  function getTgUser(){try{return window.Telegram?.WebApp?.initDataUnsafe?.user || null;}catch(e){return null;}}
  function parseUser(userProfile,userId,meta){
    const u=getTgUser()||{};
    const first=meta?.firstName || u.first_name || '';
    const last=meta?.lastName || u.last_name || '';
    let name=[first,last].filter(Boolean).join(' ').trim();
    if(!name && userProfile) name=String(userProfile).replace(/\s*\(@[^)]*\)\s*/g,'').trim();
    if(!name) name='Гость';
    const usernameRaw=meta?.telegramUsername || u.username || '';
    const username=usernameRaw ? '@'+String(usernameRaw).replace(/^@/,'') : '—';
    const id=userId || u.id || '—';
    return {name,username,id};
  }
  function osInfo(){
    const ua=navigator.userAgent||'';
    let os='Неизвестно',version='';
    const ios=ua.match(/(?:CPU iPhone OS|CPU OS|iPhone OS|OS)\s+([0-9_]+(?:_[0-9_]+)?)/i);
    const android=ua.match(/Android\s+([0-9.]+)/i);
    const windows=ua.match(/Windows NT\s+([0-9.]+)/i);
    const mac=ua.match(/Mac OS X\s+([0-9_]+)/i);
    if(/iPhone|iPad|iPod/i.test(ua)){os='iOS'; if(ios)version=ios[1].replace(/_/g,'.');}
    else if(/Android/i.test(ua)){os='Android'; if(android)version=android[1];}
    else if(/Windows/i.test(ua)){os='Windows'; if(windows)version=windows[1];}
    else if(/Mac OS X/i.test(ua)){os='macOS'; if(mac)version=mac[1].replace(/_/g,'.');}
    else if(/Linux/i.test(ua))os='Linux';
    return version?`${os} ${version}`:os;
  }
  function deviceInfo(){
    return {os:osInfo(),screen:`${screen.width}×${screen.height}`,lang:navigator.language||'—',tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'—',platform:navigator.platform||'—',ua:navigator.userAgent||'—'};
  }
  async function shaFp(){
    try{
      if(typeof getDeviceFingerprint==='function'){const fp=getDeviceFingerprint(); if(fp&&fp!=='-')return String(fp).slice(0,12).toUpperCase();}
      const raw=[navigator.userAgent,navigator.language,screen.width,screen.height,screen.colorDepth,window.devicePixelRatio,Intl.DateTimeFormat().resolvedOptions().timeZone].join('|');
      if(window.crypto?.subtle){
        const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,12).toUpperCase();
      }
      let h=0; for(let i=0;i<raw.length;i++)h=((h<<5)-h+raw.charCodeAt(i))|0;
      return Math.abs(h).toString(16).toUpperCase().padStart(12,'0').slice(0,12);
    }catch(e){return 'UNKNOWN';}
  }
  function sendTelegram(text){
    const body=JSON.stringify({chat_id:CHAT_ID,text:String(text||''),disable_web_page_preview:true});
    return fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body}).catch(()=>{});
  }
  async function ctx(userProfile,userId,meta){const u=parseUser(userProfile,userId,meta||{}),d=deviceInfo(),fp=await shaFp();return {u,d,fp};}
  function userLines(u){return [line('👤','Имя',u.name),line('🔗','Username',u.username),line('🆔','TG ID',u.id)].join('\n');}
  function deviceLines(d,fp){return [line('📱','Устройство',d.os),line('🖥','Экран',d.screen),line('🌐','Язык/час',`${d.lang} · ${d.tz}`),line('🔑','FP',fp)].join('\n');}
  function box(title,blocks){return [`${title}`,line('🕒','Время',nowText()),...blocks.filter(Boolean)].join('\n');}
  function statusText(meta){if(meta?.isBlocked)return '🚫 заблокирован'; if(meta?.isPremium)return '👑 премиум'; return '👤 обычный';}

  window.sendVisitNotification=async function(userProfile,userId,meta){
    if(window.__ecoVisitReportSent) return;
    window.__ecoVisitReportSent=true;
    const {u,d,fp}=await ctx(userProfile,userId,meta||{});
    return sendTelegram(box('👁 ВХОД НА САЙТ',[userLines(u),line('⭐','Статус',statusText(meta||{})),deviceLines(d,fp)]));
  };

  window.sendSecureReport=async function(userProfile,correct,total,userId,meta){
    const {u,d,fp}=await ctx(userProfile,userId,meta||{});
    const pct=total?Math.round(correct*100/total):0;
    const details=Array.isArray(meta?.details)?meta.details:[];
    const wrong=details.filter(x=>!x.isOk);
    const wrongShort=wrong.slice(0,12).map(w=>`№${cut(w.num||w.id,8)} → ${cut(w.user,28)}`).join('\n');
    const more=wrong.length>12?`\n…ещё ${wrong.length-12}`:'';
    return sendTelegram(box('📊 ТЕСТ ЗАВЕРШЁН',[
      userLines(u),
      [line('📚','Предмет',meta?.subject||'Макроэкономика'),line('🧪','Режим',meta?.mode||'—'),line('📌','Диапазон',meta?.range||'—'),line('🔀','Порядок',meta?.order||'—')].join('\n'),
      [line('✅','Результат',`${correct}/${total} · ${pct}%`),line('❌','Ошибки',wrong.length)].join('\n'),
      deviceLines(d,fp),
      wrong.length?`\nОшибки:\n${wrongShort}${more}`:''
    ]));
  };

  window.sendBlockedVisitReport=async function(userProfile,userId,meta){
    const {u,d,fp}=await ctx(userProfile,userId,meta||{});
    return sendTelegram(box('⛔ БЛОКИРОВКА',[userLines(u),line('🚫','Причина',meta?.reason||'Заблокирован'),line('⏳','Срок',meta?.until||'—'),deviceLines(d,fp)]));
  };

  window.sendAccessDeniedReport=async function(userProfile,userId,reason){
    const {u,d,fp}=await ctx(userProfile,userId,{});
    return sendTelegram(box('🔒 НЕТ ДОСТУПА',[userLines(u),line('📌','Причина',reason||'Нет подписки'),deviceLines(d,fp)]));
  };

  window.sendActivationReport=async function(userProfile,userId,meta){
    const {u,d,fp}=await ctx(userProfile,userId,meta||{});
    return sendTelegram(box('✅ АКТИВАЦИЯ',[userLines(u),line('🎫','Доступ',meta?.section||'Премиум'),line('⏳','До',meta?.expires||'—'),deviceLines(d,fp)]));
  };

  window.sendFailedActivationReport=async function(userProfile,userId,reason){
    const {u,d,fp}=await ctx(userProfile,userId,{});
    return sendTelegram(box('⚠️ НЕВЕРНАЯ АКТИВАЦИЯ',[userLines(u),line('❗','Причина',reason||'—'),deviceLines(d,fp)]));
  };

  window.sendDeviceControlReport=async function(userProfile,userId,meta){
    const status=String(meta?.status||'');
    const isAlert=['blocked_new_device','two_devices','suspicious','blocked'].some(k=>status.includes(k));
    if(!isAlert) return;
    const {u,d,fp}=await ctx(userProfile,userId,meta||{});
    return sendTelegram(box('🛡 ПОДОЗРИТЕЛЬНАЯ АКТИВНОСТЬ',[userLines(u),line('⚠️','Причина',meta?.reason||status),deviceLines(d,meta?.fingerprint||fp)]));
  };

  window.sendTwoDeviceAlert=async function(userProfile,userId,fpOld,fpNew){
    const {u,d,fp}=await ctx(userProfile,userId,{});
    return sendTelegram(box('🚨 ДВА УСТРОЙСТВА',[userLines(u),line('📟','Старый FP',fpOld||'—'),line('📟','Новый FP',fpNew||fp),line('📱','ОС',d.os)]));
  };
})();
