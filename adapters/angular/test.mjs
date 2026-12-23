import "@angular/compiler";
import assert from "node:assert/strict";
import {test} from "node:test";
import {createWindow,sortRows,thin,Sparkline,Coin,DotMeter,Progress,normalized,Card,DataTable} from "../../dist/angular/adapters/angular/index.js";

test("the published partial declarations load with the Angular linker/JIT",()=>{
  assert.equal(Card.ɵcmp.standalone,true);
  assert.equal(DataTable.ɵcmp.onPush,true);
});
test("four-row windows coalesce scroll and cover the viewport",()=>{
  for (const n of [0,1,10,99,10_000,1_000_000]) {
    const height=431,size=39;
    for (const top of [0,71,345,n*size/2,Math.max(0,n*size-height)]) {
      const [a,b]=createWindow(n,size,top,height);
      assert.ok(a>=0 && a<=b && b<=n && b-a<=24);
      assert.ok(a<=Math.floor(top/size));
      assert.ok(b>=Math.min(n,Math.ceil((top+height)/size)));
    }
  }
  assert.deepEqual(createWindow(1000,40,161),createWindow(1000,40,291));
  assert.throws(()=>createWindow(100,0),RangeError);
});
test("stable sorting leaves blanks at the end and source rows intact",()=>{
  const rows=[null,2,1,2,NaN,undefined].map((value,id)=>({value,id}));
  let reads=0;
  const cols=[{id:"v",sort:row=>{reads++;return row.value;}}];
  assert.deepEqual(sortRows(rows,cols,{id:"v",down:true}).map(r=>r.id),[1,3,2,0,4,5]);
  assert.equal(reads,rows.length);
  assert.deepEqual(sortRows(rows,cols,{id:"v"}).map(r=>r.id),[2,1,3,0,4,5]);
  assert.equal(sortRows(rows,cols),rows);
});
test("line thinning retains peaks and endpoints in chronological order",()=>{
  const points=Array.from({length:50000},(_,time)=>({time,value:time===976 ? 200 : time===977 ? -250 : 0}));
  const kept=thin(points,450);
  assert.ok(kept.length<=902);
  for(const i of [0,976,977,49999]) assert.ok(kept.includes(points[i]));
  assert.ok(kept.every((p,i)=>!i || p.time>kept[i-1].time));
  const spark=new Sparkline();
  spark.values=[3,3,3];
  assert.doesNotMatch(spark.path,/NaN|Infinity/);
});
test("currency marks, normalized search and numeric boundaries",()=>{
  const coin=new Coin(),meter=new DotMeter(),progress=new Progress();
  coin.symbol="1000PEPEUSDT"; assert.equal(coin.asset,"PEPE");
  coin.symbol="XRPUSDC"; assert.equal(coin.picture,true);
  assert.equal(normalized("ZŁOTY"),"zloty");
  meter.value=101; assert.equal(meter.percent,100);
  meter.value=NaN; assert.equal(meter.percent,null);
  progress.value=-1; assert.equal(progress.percent,0);
});
