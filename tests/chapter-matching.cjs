const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({URL});
for(const file of ['matching','discovery'])vm.runInContext(fs.readFileSync('extension/'+file+'.js','utf8'),ctx);
const anchor={key:'fogland',chapter:'70'};
for(const [url,expected] of [
['https://comix.li/title/lgkg7-fog-land/12090189-chapter-70',true],
['https://ninkocomics.com/chapter/fog-land-chapter-70/',true],
['https://lagoonscans.com/fog-land-chapter-70/',true],
['https://comix.li/title/lgkg7-fog-land/12090189-chapter-71',false],
['https://lagoonscans.com/fog-land/',false],
['https://comix.li/title/abcde-other-land/123-chapter-70',false]
])assert.equal(ctx.chapterDestination(url,anchor),expected,url);
console.log('Chapter validation regression tests passed');

const next={name:'Another Story',key:'anotherstory',chapter:'12'};
assert.equal(ctx.learnedChapterCandidates(next,[{url:'https://example.org/chapter/fog-land-chapter-70/'}],'example.org')[0],'https://example.org/chapter/another-story-chapter-12/');
assert.equal(ctx.learnedChapterCandidates(next,[],'ninkocomics.com')[0],'https://ninkocomics.com/chapter/another-story-chapter-12/');
assert.equal(ctx.learnedChapterCandidates(next,[],'lagoonscans.com')[0],'https://lagoonscans.com/another-story-chapter-12/');
console.log('Permalink reuse tests passed');
