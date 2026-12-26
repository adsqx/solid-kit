import { Directive, EventEmitter, Input, Output, booleanAttribute, inject } from "@angular/core";
import { hostElement, navigate, uid, renderNow } from "./shared.js";

@Directive({selector:"kit-tabs,[kitTabs]",host:{class:"kit-tabs","[attr.data-orientation]":"orientation"}})
export class Tabs {
  private readonly fresh=renderNow();
  readonly id=uid();
  @Input() value?:string;
  @Input() defaultValue?:string;
  @Input() orientation:"horizontal"|"vertical"="horizontal";
  @Input() activationMode:"automatic"|"manual"="automatic";
  @Input({transform:booleanAttribute}) loop=true;
  @Output() readonly valueChange=new EventEmitter<string>();
  focused?:string;
  get current() { return this.value ?? this.defaultValue; }
  choose(value:string) {
    this.fresh();
    if (this.current===value) return;
    if (this.value===undefined) this.defaultValue=value;
    this.valueChange.emit(value);
  }
  tab(value:string) { return this.id+"-tab-"+encodeURIComponent(value); }
  panel(value:string) { return this.id+"-panel-"+encodeURIComponent(value); }
}
@Directive({selector:"kit-tabs-list,[kitTabsList]",host:{class:"kit-tabs-list",role:"tablist","[attr.aria-orientation]":"tabs.orientation",
  "(keydown)":"key($event)","(focusout)":"leave($event)"}})
export class TabsList {
  readonly tabs=inject(Tabs);
  private readonly host=hostElement();
  key(event:KeyboardEvent) {
    const buttons=Array.from(this.host.querySelectorAll<HTMLButtonElement>('button[role=tab]:enabled'))
      .filter(el=>el.closest("[role=tablist]")===this.host);
    navigate(event,buttons,this.tabs.orientation==="vertical",this.tabs.loop);
  }
  leave(event:FocusEvent) { if (!this.host.contains(event.relatedTarget as Node)) this.tabs.focused=undefined; }
}
@Directive({selector:"button[kitTabsTrigger]",host:{class:"kit-tabs-trigger",type:"button",role:"tab",
  "[id]":"tabs.tab(value)","[attr.aria-controls]":"tabs.panel(value)","[attr.aria-selected]":"tabs.current===value",
  "[tabIndex]":"(tabs.focused ?? tabs.current)===value ? 0 : -1","(focus)":"focus()","(click)":"tabs.choose(value)"}})
export class TabsTrigger {
  readonly tabs=inject(Tabs);
  private readonly host=hostElement<HTMLButtonElement>();
  @Input({required:true}) value!:string;
  ngOnInit() { if (this.tabs.current===undefined && !this.host.disabled) this.tabs.defaultValue=this.value; }
  focus() { this.tabs.focused=this.value; if (this.tabs.activationMode==="automatic") this.tabs.choose(this.value); }
}
@Directive({selector:"kit-tabs-panel,[kitTabsPanel]",host:{class:"kit-tabs-panel",role:"tabpanel",tabindex:"0",
  "[id]":"tabs.panel(value)","[attr.aria-labelledby]":"tabs.tab(value)","[hidden]":"tabs.current!==value"}})
export class TabsPanel {
  readonly tabs=inject(Tabs);
  @Input({required:true}) value!:string;
}
