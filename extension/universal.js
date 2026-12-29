async function universalScan(target=15,spoiler=false){
 const root=document.querySelector('main')||document.body, found=new Map();
 const excluded=/banner|advertisement|promo|discord|credit|logo|avatar|thumbnail|placeholder|spinner/i;
 function collect(){for(const i of root.querySelectorAll('img')){if(excluded.test([i.alt,i.className,i.getAttribute('src')].join(' ')))continue;const raw=i.getAttribute('data-src')||i.getAttribute('data-original')||i.getAttribute('data-lazy-src')||i.currentSrc||i.getAttribute('src');if(!raw)continue;let url;try{url=new URL(raw,location.href);if(url.protocol!=='https:')continue;}catch{continue}if(excluded.test(url.pathname))continue;const width=i.naturalWidth||0,height=i.naturalHeight||0,rect=i.getBoundingClientRect();if(width&&height&&(width<300||height<400))continue;if(!width&&rect.width<200&&!/chapter|page|panel|reader|manga|comic/i.test([i.alt,i.className,i.parentElement?.className,url.pathname].join(' ')))continue;found.set(url.href,{url:url.href,width:width||null,sharp:null});}}
 for(const i of root.querySelectorAll('img[loading="lazy"]'))i.loading='eager';
 collect();
 if(found.size<target){const sc=document.scrollingElement;const containers=[sc,...Array.from(root.querySelectorAll('*')).filter(e=>e.clientHeight>200&&e.scrollHeight>e.clientHeight+300&&/auto|scroll/.test(getComputedStyle(e).overflowY))].filter(Boolean).slice(0,5);const originals=containers.map(e=>e.scrollTop);try{for(let j=0;j<10&&found.size<target;j++){for(const e of containers)e.scrollTop=Math.round((e.scrollHeight-e.clientHeight)*j/9);for(const i of root.querySelectorAll('img[loading="lazy"]'))i.loading='eager';await new Promise(r=>setTimeout(r,650));collect();}}finally{containers.forEach((e,i)=>e.scrollTop=originals[i]);}}

 return {site:location.hostname,url:location.href,page:document.title,panels:[...found.values()].slice(0,target),target};
}
