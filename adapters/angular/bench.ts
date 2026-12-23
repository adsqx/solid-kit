import { Component, ChangeDetectorRef, ChangeDetectionStrategy, inject, provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  ActionMenu, Calendar, DatePicker, Toaster, toast, Badge, Card, Checkbox, ChatInput, CodeField, Coin, Combobox, DataTable, Dialog, DotMeter, KitButton, LineChart,
  Popover, RingDial, Segments, Select, Sparkline, Stat, Tabs, TabsList, TabsPanel, TabsTrigger, TextField, VirtualList,
  type Column, type Key
} from "./index.js";

type Quote={id:number;symbol:string;price:number};
const rows=Array.from({length:10_000},(_,id)=>({id,symbol:"Market "+id,price:10000-id}));
const points=Array.from({length:50_000},(_,i)=>({time:i*60_000,value:Math.sin(i*.004)*100+Math.cos(i*.05)*5}));
@Component({selector:"kit-bench",changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[ActionMenu,Calendar,DatePicker,Toaster,Badge,Card,Checkbox,ChatInput,CodeField,Coin,Combobox,DataTable,Dialog,DotMeter,KitButton,LineChart,
    Popover,RingDial,Segments,Select,Sparkline,Stat,Tabs,TabsList,TabsPanel,TabsTrigger,TextField,VirtualList],
  template:`<section kitCard title="Market depth" eyebrow="Angular · 10,000 rows" actions>
      <span kitActions kitBadge tone="up">Live</span>
      <kit-stat label="Balance" [value]="counter" unit="USD"/>
      <kit-dot-meter label="Activity" [value]="150"/>
      <kit-coin symbol="BTCUSDT"/><kit-sparkline [values]="series" label="Trend"/>
      <button kitButton look="solid" id="run" (click)="run()">Run benchmark</button>
      <pre id="result">{{result}}</pre>
      <kit-line-chart label="50,000 samples" [points]="points" [base]="0"/>
    </section>
    <kit-data-table label="Quotes" [rows]="rows" [by]="by" [columns]="columns" [(selected)]="selected" height="300px"/>
    <kit-virtual-list [of]="rows" [by]="by" [size]="36" height="200px" label="Markets">
      <ng-template let-row let-index="index"><li>{{index}} · {{row.symbol}}</li></ng-template>
    </kit-virtual-list>
    <kit-tabs defaultValue="one"><kit-tabs-list aria-label="Views">
      <button kitTabsTrigger value="one">One</button><button kitTabsTrigger disabled value="off">Off</button>
      <button kitTabsTrigger value="two">Two</button>
    </kit-tabs-list><kit-tabs-panel value="one">First</kit-tabs-panel><kit-tabs-panel value="two">Second</kit-tabs-panel></kit-tabs>
    <button kitButton id="launch" (click)="open=true">Open dialog</button>
    <kit-dialog title="Settings" [(open)]="open">
      <kit-popover text="Open popover" label="Info">Nested panel</kit-popover>
    </kit-dialog>
    <kit-checkbox [(checked)]="checked">Updates</kit-checkbox>
    <kit-segments label="Currency" [options]="options" [(value)]="picked"/>
    <kit-select label="Choose" [options]="options" [(value)]="picked"/>
    <kit-combobox label="Search" [options]="options" [(value)]="picked"/>
    <kit-text-field label="Name" [(value)]="name" hint="Use your name" error="Required"/>
    <kit-code-field label="Code" [(value)]="code" [length]="4" (complete)="completed=$event"/>
    <kit-chat-input label="Message" [(value)]="message" (send)="sent=$event"/>
    <output id="state">{{picked}}|{{completed}}|{{sent}}|{{checked}}</output>
    <kit-action-menu label="Actions" [items]="actions" (picked)="notify($event.label)"/>
    <kit-toaster/>
    <kit-calendar label="Pick date" lang="pl-PL" [(value)]="date"/>
    <kit-date-picker label="Date" [(value)]="date"/>
    <kit-ring-dial [shares]="shares" label="Allocation">100%</kit-ring-dial>`})
class Dashboard {
  private readonly ref=inject(ChangeDetectorRef);
  counter=0;
  date="2024-02-29";
  actions=[{id:"a",label:"Save"},{id:"b",label:"Undo"}];
  notify=(label:string)=>toast(label,{time:0});
  result="";
  rows=rows;
  points=points;
  series=[2,4,1,7];
  shares=[{label:"Available",value:2,color:"blue"},{label:"Used",value:3,color:"green"}];
  columns:Column<Quote>[]=[{id:"name",head:"Market",cell:q=>q.symbol},{id:"price",head:"Price",cell:q=>q.price,sort:q=>q.price}];
  selected=new Set<Key>();
  by=(q:Quote)=>q.id;
  open=false;
  checked=false;
  name="";
  code="";
  completed="";
  message="";
  sent="";
  options=[{label:"Euro",value:"EUR"},{label:"Yen",value:"JPY",disabled:true},{label:"Złoty",value:"PLN"}];
  picked="EUR";
  run() {
    const measure=(rounds:number,work:()=>void)=>{
      const samples:number[]=[];
      for(let i=0;i<9;i++) {
        const start=performance.now();
        for(let j=0;j<rounds;j++) { work(); this.ref.detectChanges(); }
        if (i>=2) samples.push((performance.now()-start)/rounds);
      }
      return Number(samples.sort((a,b)=>a-b)[3]!.toFixed(4));
    };
    const stat=measure(500,()=>this.counter++);
    const replace=measure(40,()=>{
      const next=this.rows.slice();
      next[0]={...next[0]!,price:next[0]!.price+1};
      this.rows=next;
    });
    const chart=measure(10,()=>{this.points=this.points.slice();});
    this.result=JSON.stringify({statMs:stat,replaceMs:replace,chartMs:chart,rows:this.rows.length,
      tableMounted:document.querySelectorAll(".kit-data tbody tr:not(.kit-table-gap)").length,
      listMounted:document.querySelectorAll("kit-virtual-list li").length},null,2); this.ref.detectChanges();
  }
}
bootstrapApplication(Dashboard,{providers:[provideZonelessChangeDetection()]}).catch(error=>{throw error;});
