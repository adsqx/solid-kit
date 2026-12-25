//# button
import { Component } from "@angular/core";
import { KitButton } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [KitButton], template: '<button kitButton (click)="save()">Save</button>' })
export class App { save() { console.log("saved"); } }
//# card
import { Component } from "@angular/core";
import { Card } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [Card], template: '<section kitCard eyebrow="Workspace" title="Design review" hint="Updated just now.">Feedback and next steps.<small kitFooter>2 comments</small></section>' })
export class App {}
//# dialog
import { Component } from "@angular/core";
import { Dialog, KitButton } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [Dialog, KitButton], template: '<button kitButton (click)="open = true">Open</button><kit-dialog title="Workspace" description="Review your changes." closeLabel="Close" [open]="open" (openChange)="open = $event"><p>Body</p></kit-dialog>' })
export class App { open = false; }
//# select
import { Component } from "@angular/core";
import { Select } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [Select], template: '<kit-select label="Workspace" [options]="options" [value]="value" (valueChange)="value = $event"/>' })
export class App { value = "studio"; options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }]; }
//# combobox
import { Component } from "@angular/core";
import { Combobox } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [Combobox], template: '<kit-combobox label="Workspace" [options]="options" [value]="value" (valueChange)="value = $event"/>' })
export class App { value = "studio"; options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }]; }
//# tabs
import { Component } from "@angular/core";
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [Tabs, TabsList, TabsPanel, TabsTrigger], template: '<kit-tabs defaultValue="a"><kit-tabs-list aria-label="Views"><button kitTabsTrigger value="a">Overview</button><button kitTabsTrigger value="b">Activity</button><button kitTabsTrigger value="c">Settings</button></kit-tabs-list><kit-tabs-panel value="a">Overview panel</kit-tabs-panel><kit-tabs-panel value="b">Activity panel</kit-tabs-panel><kit-tabs-panel value="c">Settings panel</kit-tabs-panel></kit-tabs>' })
export class App {}
//# table
import { Component } from "@angular/core";
import { DataTable } from "../../../dist/angular/adapters/angular/index.js";
type Product = { id: string; name: string; price: number };
@Component({ selector: "app-root", imports: [DataTable], template: '<kit-data-table label="Products" [rows]="rows" [by]="key" [columns]="columns" [pageSize]="10" [selected]="selected" (selectedChange)="selected = $event"/>' })
export class App {
  rows: Product[] = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
  key = (row: Product) => row.id; selected = new Set<string | number>();
  columns = [{ id: "name", head: "Name", cell: (row: Product) => row.name, sort: (row: Product) => row.name }, { id: "price", head: "Price", cell: (row: Product) => row.price, sort: (row: Product) => row.price }];
}
//# datepicker
import { Component } from "@angular/core";
import { DatePicker } from "../../../dist/angular/adapters/angular/index.js";
@Component({ selector: "app-root", imports: [DatePicker], template: '<kit-date-picker label="Date" lang="en-GB" [value]="day" (valueChange)="day = $event"/>' })
export class App { day = "2026-03-10"; }
