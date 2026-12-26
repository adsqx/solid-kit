import { Directive, TemplateRef, ViewContainerRef, afterNextRender, inject } from "@angular/core";

/** What is in a popover, a hover card or a tooltip, built when it opens for the first time: `<ng-template kitContent>…</ng-template>`.
 *  Without it Angular builds the content together with the page. */
@Directive({selector:"ng-template[kitContent]"})
export class PopoverContent {
  constructor() {
    const template=inject(TemplateRef), place=inject(ViewContainerRef);
    // Before the browser shows the panel, so it has its size, and `autofocus` in it is found.
    afterNextRender(()=>(place.element.nativeElement as Node).parentElement?.closest("[popover]")?.addEventListener("beforetoggle",()=>place.createEmbeddedView(template).detectChanges(),{once:true}));
  }
}
