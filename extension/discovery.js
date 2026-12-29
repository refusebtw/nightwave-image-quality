function directory(data){const groups=new Map(), known=new Map();function add(r,group,scanned){if(!group)return;const key=group.trim().toLowerCase();if(!key||/^\d+$/.test(key)||/^(view more replies|view replies|reply|comments)$/i.test(key))return;const g=groups.get(key)||{name:group,scanned:0,sites:new Set()};if(scanned)g.scanned++;try{const u=new URL(r.url);g.sites.add(u.hostname);if(u.protocol==='https:')known.set(u.href,{...r,group})}catch{}groups.set(key,g)}for(const r of Object.values(data.catalog||{}))add(r,r.group,false);for(const r of Object.values(data.releases||{}))add(r,r.group||data.catalog?.[r.release]?.group,true);for(const h of data.universalHistory||[])for(const r of h.rows||[])add(r,r.group||r.site,!r.error);for(const r of data.scans||[])add(r,r.site,true);return {groups:[...groups.values()].sort((a,b)=>b.scanned-a.scanned),known:[...known.values()]}}
function chapterDestination(url,anchor){try{const u=new URL(url);if(u.hostname==='comix.li'){return sameChapter(anchor,chapterMeta('',url))}if(u.hostname==='mangadex.org')return /^\/chapter\/[a-f0-9-]+\/?$/i.test(u.pathname);const m=chapterMeta('',url);return sameChapter(anchor,m)}catch{return false}}
function knownMatches(anchor,records){return records.filter(r=>{const m=r.series&&r.chapter?chapterMeta('',`https://comix.li/title/${r.series}/${r.release}-chapter-${r.chapter}`):chapterMeta(r.page||'',r.url);return sameChapter(anchor,m)&&chapterDestination(r.url,anchor)})}
async function discoverLinks(url,anchor){const u=new URL(url);if(u.protocol!=='https:')return [];const response=await fetch(u.href,{signal:AbortSignal.timeout(5000),credentials:'omit'});if(!response.ok)return [];const doc=new DOMParser().parseFromString(await response.text(),'text/html');const out=[];for(const a of doc.querySelectorAll('a[href]')){try{const v=new URL(a.getAttribute('href'),response.url);if(v.origin!==u.origin)continue;const meta=chapterMeta(a.textContent,v.href);if(chapterDestination(v.href,anchor))out.push({url:v.href,page:a.textContent.trim()})}catch{}}return out}
async function findReleases(anchor,origin,records){const results=knownMatches(anchor,records);const seeds=new Set();for(const r of records){const m=chapterMeta(r.page||'',r.url);if(m?.key!==anchor.key)continue;const u=new URL(r.url);if(u.hostname==='comix.li'){seeds.add(u.origin+u.pathname.split('/').slice(0,3).join('/'));continue}const parts=u.pathname.split('/').filter(Boolean);if(parts.length>1&&/^(chapter|ch)[-_]/i.test(parts.at(-1)))seeds.add(u.origin+'/'+parts.slice(0,-1).join('/')+'/')}
if(origin){const u=new URL(origin.url);if(u.hostname==='comix.li')seeds.add(u.origin+u.pathname.split('/').slice(0,3).join('/'));}const settled=await Promise.allSettled([...seeds].slice(0,20).map(u=>discoverLinks(u,anchor)));for(const s of settled)if(s.status==='fulfilled')results.push(...s.value);return [...new Map(results.map(r=>[r.url.split('#')[0],r])).values()]}
// Learn candidate sites from group names and previously observed URLs.
function groupSiteCandidates(groups,records){
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={'kaynscan':['kaynscans.com'],'kaynscans':['kaynscans.com'],'lagoonscans':['lagoonscans.com'],'qiscans':['qimanga.com'],'asurascans':['asurascans.com'],'hivetoon':['hivetoon.com']};
 const out=new Map();
 for(const name of groups){const key=norm(name);if(key.length<4||key.length>45||/\./.test(name)||/^(unknown|officialrelease|comix)$/.test(key))continue;
 const hosts=new Set(aliases[key]||[]);
 for(const r of records){if(norm(r.group)!==key)continue;try{const u=new URL(r.url);if(u.protocol==='https:'&&!['comix.li','mangadex.org'].includes(u.hostname))hosts.add(u.hostname)}catch{}}
 hosts.add(key+'.com');if(/scan$/.test(key))hosts.add(key+'s.com');if(/scans$/.test(key))hosts.add(key.slice(0,-1)+'.com');
 for(const host of hosts)if(!out.has(host))out.set(host,name);
 }return out;
}
// Public search endpoints: only accept exact series/chapter matches.
function learnedChapterCandidates(anchor,records,host){
 const slug=anchor.name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 if(!slug)return [];
 const out=new Set();
 for(const r of records){try{const u=new URL(r.url);if(u.hostname!==host||u.protocol!=='https:')continue;const m=chapterMeta('',u.href);if(!m||!chapterDestination(u.href,m))continue;const old=m.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const parts=u.pathname.split('/');const i=parts.findIndex(x=>x===old+'-chapter-'+m.chapter);if(i<0)continue;parts[i]=slug+'-chapter-'+anchor.chapter;out.add(u.origin+parts.join('/'))}catch{}}
 if(host==='lagoonscans.com')out.add('https://'+host+'/'+slug+'-chapter-'+anchor.chapter+'/');
 if(host==='ninkocomics.com')out.add('https://'+host+'/chapter/'+slug+'-chapter-'+anchor.chapter+'/');
 return [...out].slice(0,3);
}
async function searchPublic(anchor,records,report=()=>{},groups=[]){
 const learned=groupSiteCandidates(groups,records); const hosts=new Set([...learned.keys(),'asurascans.com','lagoonscans.com','qimanga.com','hivetoon.com']);
 for(const r of records){try{const u=new URL(r.url);if(u.protocol==='https:'&&!['comix.li','mangadex.org'].includes(u.hostname))hosts.add(u.hostname)}catch{}}
 const key=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(4500),credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);return r};
 const links=async url=>{const r=await get(url);return [...new DOMParser().parseFromString(await r.text(),'text/html').querySelectorAll('a[href]')].map(a=>{try{return {url:new URL(a.getAttribute('href'),r.url).href,page:a.textContent.trim()}}catch{return null}}).filter(Boolean)};
 const results=[], notes=[];const jobs=[...hosts].slice(0,25).map(host=>async()=>{let found=[];try{const base='https://'+host;const list=[];const errors=[];for(const candidate of learnedChapterCandidates(anchor,records,host)){try{const response=await get(candidate);if(chapterDestination(response.url,anchor)){found.push({url:response.url,page:anchor.name+' Chapter '+anchor.chapter});break}}catch(e){errors.push(e.message);if(/HTTP (429|403)/.test(e.message))throw e}}if(!found.length)for(const path of ['/?s=','/series?search=','/manga/?search=']){try{list.push(...await links(base+path+encodeURIComponent(anchor.name)));if(list.some(r=>sameChapter(anchor,chapterMeta(r.page,r.url))||key(r.page)===anchor.key))break;}catch(e){errors.push(e.message);if(/HTTP (429|403)/.test(e.message))throw e}}if(!found.length&&!list.length&&errors.length)throw Error(errors.join(', '));const same=list.filter(r=>{const u=new URL(r.url);return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')===host.replace(/^www\./,'')});found.push(...same.filter(r=>chapterDestination(r.url,anchor)));const series=[...new Set(same.filter(r=>key(r.page)===anchor.key&&!chapterDestination(r.url,anchor)).map(r=>r.url))].slice(0,3);for(const url of series){try{found.push(...await discoverLinks(url,anchor))}catch{}}if(host==='lagoonscans.com'&&!found.length){const slug=anchor.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const candidate=base+'/'+slug+'-chapter-'+anchor.chapter+'/';try{const response=await get(candidate);if(chapterDestination(response.url,anchor))found.push({url:response.url,page:anchor.name+' Chapter '+anchor.chapter})}catch{}}results.push(...found.filter(r=>chapterDestination(r.url,anchor)).map(r=>({...r,group:r.group||learned.get(host)||host})));notes.push((learned.has(host)?learned.get(host)+' → ':'')+host+': '+found.length+' matches'+(!found.length&&errors.length?' ('+errors.join(', ')+')':''))}catch(e){notes.push(host+': '+e.message)}report(notes.join(' · '))});
 jobs.push(async()=>{try{const base='https://api.mangadex.org';const data=await (await get(base+'/manga?limit=10&title='+encodeURIComponent(anchor.name))).json();const manga=data.data.find(m=>[...Object.values(m.attributes.title),...m.attributes.altTitles.flatMap(x=>Object.values(x))].some(x=>key(x)===anchor.key));if(manga){const chapters=await (await get(base+'/chapter?limit=100&manga='+manga.id+'&chapter='+encodeURIComponent(anchor.chapter)+'&translatedLanguage[]=en')).json();for(const c of chapters.data)if(!c.attributes.externalUrl&&Number(c.attributes.chapter)===Number(anchor.chapter))results.push({url:'https://mangadex.org/chapter/'+c.id,page:anchor.name+' Chapter '+anchor.chapter});notes.push('MangaDex: '+chapters.data.length+' listings')}else notes.push('MangaDex: no exact title')}catch(e){notes.push('MangaDex: '+e.message)}report(notes.join(' · '))});
 let next=0;await Promise.all(Array.from({length:3},async()=>{while(next<jobs.length)await jobs[next++]()}));return results;
}

// Render the actual Comix series page, not just its initial HTML.
async function discoverComix(origin,anchor,report){
 const u=new URL(origin.url);if(u.hostname!=='comix.li')return [];
 const series=u.pathname.split('/')[2];const found=new Map();let tab;
 try{
 tab=await chrome.tabs.create({url:u.origin+'/title/'+series,active:false});
 for(let i=0;i<18;i++){
 await new Promise(r=>setTimeout(r,750));
 try{await chrome.tabs.sendMessage(tab.id,{type:'nwDiscover',chapter:anchor.chapter});}catch{}
 const {catalog={}}=await chrome.storage.local.get('catalog');
 for(const r of Object.values(catalog))if(r.series===series&&String(Number(String(r.chapter).replace('-','.')))===anchor.chapter)found.set(r.url,r);
 report('Comix: '+found.size+' releases detected (rendered chapter list)');
 if(i>=5&&found.size>1)break;
 }
 }finally{if(tab)await chrome.tabs.remove(tab.id).catch(()=>{})}
 return [...found.values()];
}
