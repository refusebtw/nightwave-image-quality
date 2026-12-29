async function universalScan(target=15,spoiler=false){
 const root=document.querySelector('main')||document.body, found=new Map();
 const excluded=/banner|advertisement|promo|discord|credit|logo|avatar|thumbnail|placeholder|spinner/i;
 function collect(){for(const i of root.querySelectorAll('img')){if(excluded.test([i.alt,i.className,i.getAttribute('src')].join(' ')))continue;const raw=i.getAttribute('data-src')||i.getAttribute('data-original')||i.getAttribute('data-lazy-src')||i.currentSrc||i.getAttribute('src');if(!raw)continue;let url;try{url=new URL(raw,location.href);if(url.protocol!=='https:')continue;}catch{continue}if(excluded.test(url.pathname))continue;const width=i.naturalWidth||0,height=i.naturalHeight||0,rect=i.getBoundingClientRect();if(width&&height&&(width<300||height<400))continue;if(!width&&rect.width<200&&!/chapter|page|panel|reader|manga|comic/i.test([i.alt,i.className,i.parentElement?.className,url.pathname].join(' ')))continue;found.set(url.href,{url:url.href,width:width||null,sharp:null});}}
 collect();
 if(found.size<target){const sc=document.scrollingElement,original=sc.scrollTop;try{for(let j=0;j<4&&found.size<target;j++){sc.scrollTo({top:Math.round((sc.scrollHeight-sc.clientHeight)*j/3),behavior:'instant'});await new Promise(r=>setTimeout(r,250));collect();}}finally{sc.scrollTo({top:original,behavior:'instant'});}}
 return {site:location.hostname,url:location.href,page:document.title,panels:[...found.values()].slice(0,target),target};
}
