const vm=require('vm'),fs=require('fs'),assert=require('assert');
const code=fs.readFileSync('engine.js','utf8');
async function test(site,room,scope,only,short=false){
const dy=site==='dy',origin='https://www.'+(dy?'douyu':'huya')+'.com';
let accept,events=[],calls=[],count=short?0:5;
const job={site,room,scope,only,sequenceKey:'mock',giftKey:'mock',approval:'yes',id:'job'};
let context={job,window:{chrome:{webview:{addEventListener:(n,f)=>accept=f,removeEventListener:()=>accept=null,postMessage:m=>events.push(JSON.parse(m))}}},document:{cookie:'acf_uid=111; udb_uid=222; acf_ccn=1'},location:{origin},URL,AbortSignal,setTimeout:f=>setImmediate(f),clearTimeout:clearImmediate,fetch:async(url,opt)=>{
 if(url===origin+'/'+room)return {ok:true,url,text:async()=>'<body data-nick="测试" data-lp="7654321">'};
 let value={error:0};
 if(url.includes('backpack')){assert(url.endsWith('rid='+room));value.data={list:[{id:268,name:'荧光棒',count,batchInfo:{a:1}},{id:10,name:'礼物',count:1}]}}
 else if(url.includes('donate')){
 let p=new URLSearchParams(opt.body);calls.push([p.get('roomId'),+p.get('propId'),+p.get('propCount')]);
 }else if(!url.includes('sign')&&!url.includes('userSign')&&!url.includes('BadgeList'))throw Error(url);
 return {ok:true,status:200,text:async()=>JSON.stringify(value)};
},DOMParser:class {parseFromString(){return {getElementsByClassName:()=>[{lastElementChild:{children:[{getAttribute:n=>n==='data-fans-room'?'333':'0',textContent:'test'}]}}]}}},calls,count};
let src=code.replace('prepare().catch(fail);',`
getBadgeList=async()=>[{pid:333}];getBackpack=async()=>[{giftType:4,count,name:'虎粮'},{giftType:10,count:1,name:'礼物'}];checkIn=async()=>true;
sendGift=async(...args)=>{calls.push(args);return {ok:true}};
prepare().catch(fail);`);
assert(vm.runInNewContext(src,context));const tick=async()=>{for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r))};
await tick();assert.deepEqual(calls,[]);
if(short){assert.equal(events.at(-1).kind,'error');return}
assert.equal(events.at(-1)?.kind,'ready',JSON.stringify(events));accept({data:'wrong'});assert.deepEqual(calls,[]);accept({data:'yes'});await tick();
assert.equal(events.at(-1)?.kind,'done',JSON.stringify(events));
let expected=[],pid=dy?room:7654321,id=dy?268:4;
if(!only)expected.push([dy?'333':333,id,1]);
if(scope!=='off')expected.push([pid,id,only?5:4]);
if(scope==='all')expected.push([pid,10,1]);assert.deepEqual(calls,expected);
console.log(site,room,scope,only,JSON.stringify(calls));
}
(async()=>{for(const site of ['hy','dy']){
const mockRoom=()=>String(require('node:crypto').randomInt(1,10000000));
for(let s of ['basic','all','off']){
 await test(site,mockRoom(),s,false);
 if(s!=='off')await test(site,mockRoom(),s,true);
}
await test(site,mockRoom(),'all',false,true);
}
console.log('PASS')})()
