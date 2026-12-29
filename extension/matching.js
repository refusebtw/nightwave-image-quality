function chapterMeta(title,url){
 let path;try{path=decodeURIComponent(new URL(url).pathname)}catch{return null}
 const comix=/^\/title\/[a-z0-9]+-([^/]+)\/\d+-chapter-([\d.]+)\/?$/i.exec(path);
 if(new URL(url).hostname==='comix.li'&&comix){const name=comix[1].replace(/[-_]+/g,' ');return {name,chapter:String(Number(comix[2])),key:name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}}
 const clean=s=>s.replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
 const pattern=/(?:\bchapter|\bch\.?)[\s_-]*(\d+(?:[.,]\d+)?)(?!\d)/i;
 const tm=pattern.exec(title||''),pm=pattern.exec(path);if(!tm&&!pm)return null;
 let name=tm?title.slice(0,tm.index).replace(/\s*[-–—:|·]+\s*$/,'').trim():'';
 if(!name||/^(read|manga|manhwa)$/i.test(name)){const parts=path.split('/').filter(Boolean);let part=parts.find(x=>pattern.test(x))||'';let before=part.slice(0,part.search(pattern)).replace(/-?\d+[-_]?$/,'');name=clean(before||parts[parts.indexOf(part)-1]||'').replace(/^[a-z0-9]{5}-/i,'');}
 name=name.replace(/^read\s+/i,'').replace(/\s*[-–—:|·]+\s*$/,'').trim();if(!name||/^(chapter|title|manga|series|read)$/i.test(name))return null;
 const chapter=String(Number((tm||pm)[1].replace(',','.')));const key=name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');return key?{name,chapter,key}:null;
}
function sameChapter(a,b){return !!a&&!!b&&a.key===b.key&&a.chapter===b.chapter}
