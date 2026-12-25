import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, EventEmitter, Input, Output, ViewChild, afterNextRender, booleanAttribute, inject } from "@angular/core";
import { Icon, CheckIcon, CloseIcon, CopyIcon, DownIcon, SendIcon } from "./icons.js";
import { KitButton, CardHeader, Fold, Spinner, type CardTone } from "./primitives.js";
import { Checkbox, RadioGroup, TextField, type RadioOption } from "./forms.js";
import { hostElement } from "./shared.js";

@Component({selector:"kit-chat-log",imports:[KitButton,Icon],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-chat-frame"},
  template:`<div #box class="kit-chat" tabindex="0" role="log" [attr.aria-label]="label" (scroll)="look()">
    <div #list class="kit-chat-list"><ng-content/></div>
  </div>
  @if (!end) {<button kitButton look="icon" class="kit-chat-end" [attr.aria-label]="endLabel" (click)="down()"><svg [kitIcon]="icon"/></button>}`})
export class ChatLog {
  @Input({required:true}) label!:string;
  @Input() endLabel="To the newest message";
  readonly icon=DownIcon;
  @ViewChild("box") private box!:ElementRef<HTMLElement>;
  @ViewChild("list") private list!:ElementRef<HTMLElement>;
  end=true;
  private last=0;
  private mark?:Element;
  private place=0;
  private note() {
    const rows=this.list.nativeElement.children;
    this.mark=rows[1] ?? rows[0];
    this.place=this.mark?.getBoundingClientRect().top ?? 0;
  }
  down() {
    const box=this.box.nativeElement;
    this.end=true;
    box.scrollTop=box.scrollHeight;
    this.last=box.scrollTop;
  }
  look() {
    const box=this.box.nativeElement, top=box.scrollTop, distance=box.scrollHeight-top-box.clientHeight;
    if (distance<2 || top>this.last && distance<48) this.end=true;
    else if (top<this.last) this.end=false;
    this.last=top;
    this.note();
  }
  constructor() {
    const destroy=inject(DestroyRef);
    afterNextRender(()=>{
      const box=this.box.nativeElement,list=this.list.nativeElement;
      const resize=new ResizeObserver(()=>{
        if (this.end) { this.down(); return; }
        const mark=this.mark,place=this.place;
        this.note();
        if (mark && mark!==this.mark && list.contains(mark)) {
          box.scrollTop+=mark.getBoundingClientRect().top-place;
          this.last=box.scrollTop; this.note();
        }
      });
      resize.observe(box); resize.observe(list);
      destroy.onDestroy(()=>resize.disconnect());
    });
  }
}
@Component({selector:"kit-bubble,article[kitBubble]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-bubble",role:"article","[attr.data-from]":"from","[attr.aria-busy]":"busy || null"},
  template:`<span class="kit-bubble-lead"><ng-content select="[kitLead]"/></span><div>
    @if (author || time) {<div class="kit-bubble-by">{{author}}<small>{{time}}</small></div>}
    <div class="kit-bubble-card kit-card" [attr.data-tone]="tone ?? (from==='me' ? 'accent' : from==='plain' ? 'ghost' : 'plain')">
      <ng-content/>
    </div>
  </div>`})
export class Bubble {
  @Input() author?:string;
  @Input() time?:string;
  @Input() from:"me"|"them"|"plain"="them";
  @Input() tone?:CardTone;
  @Input({transform:booleanAttribute}) busy=false;
}
@Component({selector:"kit-chat-input",imports:[KitButton,Icon],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-field-box kit-chat-input",role:"group"},
  template:`<div class="kit-chat-above"><ng-content select="[kitAbove]"/></div>
    <textarea #input rows="1" data-grow="" [attr.aria-label]="label" [placeholder]="placeholder ?? label" [value]="value"
      [disabled]="disabled" (input)="valueChange.emit(input.value)" (keydown)="key($event)"></textarea>
    <div class="kit-chat-tools"><ng-content/>
      @if (busy && stop.observed) {
        <button kitButton look="solid" class="kit-chat-send" [attr.aria-label]="stopLabel" (click)="stop.emit()"><i></i></button>
      } @else {
        <button kitButton look="solid" class="kit-chat-send" [attr.aria-label]="sendLabel"
          [disabled]="busy || disabled || !value.trim()" (click)="submit()"><svg [kitIcon]="icon"/></button>
      }
    </div>`})
export class ChatInput {
  readonly icon=SendIcon;
  @Input({required:true}) label!:string;
  @Input() sendLabel="Send";
  @Input() stopLabel="Stop";
  @Input() placeholder?:string;
  @Input() value="";
  @Input({transform:booleanAttribute}) busy=false;
  @Input({transform:booleanAttribute}) disabled=false;
  @Output() readonly valueChange=new EventEmitter<string>();
  @Output() readonly send=new EventEmitter<string>();
  @Output() readonly stop=new EventEmitter<void>();
  key(event:KeyboardEvent) {
    if (event.key!=="Enter" || event.shiftKey || event.isComposing || event.keyCode===229 || event.defaultPrevented) return;
    event.preventDefault(); this.submit();
  }
  submit() {
    const text=this.value.trim();
    if (text && !this.busy && !this.disabled) this.send.emit(text);
  }
}
@Component({selector:"kit-code-block,figure[kitCodeBlock]",imports:[KitButton,Icon],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-code-block"},
  template:`<figcaption><span>{{title}}</span><button kitButton look="icon" [attr.aria-label]="copyLabel" (click)="copy(code)">
    <svg [kitIcon]="icon"/></button></figcaption>
  <pre tabindex="0" [attr.data-lines]="lines || null"><code #code>@if (lines && text != null) {
    @for (line of rows; track $index) {<span>{{line + '\\n'}}</span>}
  } @else {<ng-content/>{{text}}}</code></pre>`})
export class CodeBlock {
  private readonly ref=inject(ChangeDetectorRef);
  private readonly destroy=inject(DestroyRef);
  private timer?:ReturnType<typeof setTimeout>;
  @Input() title?:string;
  @Input() text?:string;
  @Input() copyLabel="Copy";
  @Input({transform:booleanAttribute}) lines=false;
  rows:string[]=[];
  icon=CopyIcon;
  ngOnChanges() { this.rows=this.lines ? this.text?.split("\n") ?? [] : []; }
  ngOnDestroy() { clearTimeout(this.timer); }
  async copy(code:HTMLElement) {
    try { await navigator.clipboard.writeText(this.text ?? code.textContent ?? ""); }
    catch { getSelection()?.selectAllChildren(code); return; }
    if (this.destroy.destroyed) return;
    this.icon=CheckIcon; this.ref.markForCheck();
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>{ this.icon=CopyIcon; this.ref.markForCheck(); },1600);
  }
}
@Component({selector:"kit-attachment",imports:[KitButton,Icon],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-attachment","[style.--at]":"progress == null ? null : progress+'%'","[attr.data-busy]":"progress != null && progress < 100 || null"},
  template:`@if (src) {<img [src]="src" alt="" loading="lazy">} @else {<ng-content/>}
    <span><strong>{{name}}</strong>@if (note) {<small>{{note}}</small>}</span>
    @if (remove.observed) {<button kitButton look="icon" [attr.aria-label]="removeLabel ?? 'Remove '+name"
      (click)="remove.emit()"><svg [kitIcon]="icon"/></button>}`})
export class Attachment {
  readonly icon=CloseIcon;
  @Input({required:true}) name!:string;
  @Input() note?:string;
  @Input() src?:string;
  @Input() progress?:number;
  @Input() removeLabel?:string;
  @Output() readonly remove=new EventEmitter<void>();
}
export type StepState="waiting"|"running"|"done"|"failed";
const traceMark=`<span class="kit-trace-mark" [attr.data-state]="state" role="img" [attr.aria-label]="state">
  @switch (state) {
    @case ("running") {<span kitSpinner></span>}
    @case ("done") {<svg [kitIcon]="check"/>}
    @case ("failed") {<svg [kitIcon]="cross"/>}
    @default {<span class="kit-dot" data-status="offline"></span>}
  }
</span>`;
@Component({selector:"kit-trace",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Fold,Icon,Spinner],
  template:`<details kitFold class="kit-trace" [open]="open">
    <span kitTitle>@if (state) {${traceMark}}{{title}}</span>
    @if (note) {<small kitBadge>{{note}}</small>}<ol><ng-content/></ol>
  </details>`})
export class Trace {
  readonly check=CheckIcon;
  readonly cross=CloseIcon;
  @Input({required:true}) title!:string;
  @Input() note?:string;
  @Input() state?:StepState;
  @Input({transform:booleanAttribute}) open=false;
}
@Component({selector:"li[kitTraceStep]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Fold,CodeBlock,Icon,Spinner],
  host:{class:"kit-step","[attr.aria-busy]":"state==='running' || null"},
  template:`@if (input!=null || output!=null || expandable) {
    <details kitFold [open]="open"><span kitTitle>${traceMark}{{title}}</span><small kitBadge>{{note}}</small>
      @if (input!=null) {<kit-code-block [title]="inputLabel" [text]="input"/>}
      @if (output!=null) {<kit-code-block [title]="outputLabel" [text]="output"/>}<ng-content/>
    </details>
  } @else {<div class="kit-step-line"><span class="kit-title">
    ${traceMark}
    @if (href) {<a [href]="href">{{title}}</a>} @else { {{title}} }
  </span><small>{{note}}</small></div>}`})
export class TraceStep {
  readonly check=CheckIcon;
  readonly cross=CloseIcon;
  @Input({required:true}) title!:string;
  @Input() note?:string;
  @Input() href?:string;
  @Input() input?:string;
  @Input() output?:string;
  @Input() inputLabel="Input";
  @Input() outputLabel="Output";
  @Input() state:StepState="done";
  @Input({transform:booleanAttribute}) open=false;
  @Input({transform:booleanAttribute}) expandable=false;
}

export type Question={id:string;title:string;hint?:string;options?:readonly RadioOption[];many?:boolean;own?:string;optional?:boolean};
export type Answer={chosen:string[];own:string};
@Component({selector:"kit-questionnaire",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,CardHeader,Checkbox,RadioGroup,TextField],
  host:{class:"kit-card","data-tone":"plain",tabindex:"-1",role:"group","[attr.aria-label]":"question?.title"},
  template:`@if (question; as q) {
    <header kitCardHeader [title]="q.title" [hint]="q.hint" actions>
      <small class="kit-hint">{{index+1}} / {{questions.length}}</small>
    </header>
    <div class="kit-questions">
      @if (q.options) {
        @if (q.many) { @for (o of q.options; track o.value) {
          <kit-checkbox [checked]="answer.chosen.includes(o.value)" [hint]="o.hint" [disabled]="o.disabled"
            (checkedChange)="toggle(o.value,$event)">{{o.label}}</kit-checkbox>
        } } @else {
          <kit-radio-group [label]="q.title" [options]="q.options" [value]="answer.chosen[0]" (valueChange)="answer.chosen=[$event]"/>
        }
      }
      @if (q.own) {<kit-text-field [label]="q.own" [(value)]="answer.own"/>}
    </div>
    <footer class="kit-card-foot"><div class="kit-question-foot">
      <button kitButton look="quiet" [disabled]="index===0" (click)="move(index-1)">{{backLabel}}</button>
      <button kitButton look="solid" [disabled]="!answered && !q.optional" (click)="move(index+1)">
        {{q.optional && !answered ? skipLabel : index===questions.length-1 ? doneLabel : nextLabel}}
      </button>
    </div></footer>
  }`})
export class Questionnaire {
  @Input({required:true}) questions:readonly Question[]=[];
  @Input() nextLabel="Next";
  @Input() backLabel="Back";
  @Input() skipLabel="Skip";
  @Input() doneLabel="Done";
  @Output() readonly done=new EventEmitter<Record<string,Answer>>();
  private readonly host=hostElement();
  private answers:Record<string,Answer>=Object.create(null);
  question?:Question;
  answer!:Answer;
  index=0;
  get answered() { return this.answer.chosen.length>0 || !!this.answer.own.trim(); }
  ngOnChanges() {
    this.index=Math.max(0,Math.min(this.index,this.questions.length-1));
    this.question=this.questions[this.index];
    if (this.question) this.answer=this.answers[this.question.id] ??= {chosen:[],own:""};
  }
  toggle(value:string,on:boolean) { this.answer.chosen=on ? [...this.answer.chosen,value] : this.answer.chosen.filter(v=>v!==value); }
  move(index:number) {
    if (index===this.questions.length) { this.done.emit(structuredClone(this.answers)); return; }
    this.index=index;
    this.ngOnChanges();
    this.host.focus({preventScroll:true});
  }
}
