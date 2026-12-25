import { ChangeDetectorRef, DestroyRef, NgZone, afterNextRender, inject } from "@angular/core";

/** Pure range calculation. Align the start to four rows to coalesce pixel scrolling. */
export function createWindow(count:number, size:number, top=0, height=600, over=4): readonly [number,number] {
  if (!(size>0) || !Number.isFinite(size)) throw new RangeError("Row size must be positive and finite");
  const capacity=(Math.ceil((height || 600)/size/4)+1)*4 + 2*over;
  const from=Math.max(0, Math.floor(top/size)-over);
  const first=Math.min(from-from%4, Math.max(0,count-capacity));
  return [first,Math.min(count,first+capacity)];
}

/** Shared listener lifetime and range cache for lists and tables. */
export function viewport(box:()=>HTMLElement, changed:()=>boolean) {
  const ref=inject(ChangeDetectorRef), destroy=inject(DestroyRef), zone=inject(NgZone);
  let top=0, height=600;
  afterNextRender(() => zone.runOutsideAngular(() => {
    const element=box();
    const update=() => {
      top=element.scrollTop;
      height=element.clientHeight;
      if (changed()) ref.markForCheck();
    };
    element.addEventListener("scroll",update,{passive:true});
    const observer=new ResizeObserver(update);
    observer.observe(element);
    update();
    destroy.onDestroy(() => { observer.disconnect(); element.removeEventListener("scroll",update); });
  }));
  return (count:number,size:number)=>createWindow(count,size,top,height);
}
