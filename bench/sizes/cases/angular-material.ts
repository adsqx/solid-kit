//# button
import { Component } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
@Component({ selector: "app-root", imports: [MatButtonModule], template: '<button matButton (click)="save()">Save</button>' })
export class App { save() { console.log("saved"); } }
//# card
import { Component } from "@angular/core";
import { MatCardModule } from "@angular/material/card";
@Component({ selector: "app-root", imports: [MatCardModule], template: '<mat-card><mat-card-header><mat-card-subtitle>Workspace</mat-card-subtitle><mat-card-title>Design review</mat-card-title><mat-card-subtitle>Updated just now.</mat-card-subtitle></mat-card-header><mat-card-content>Feedback and next steps.</mat-card-content><mat-card-footer>2 comments</mat-card-footer></mat-card>' })
export class App {}
//# dialog
import { Component, inject, TemplateRef } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
@Component({ selector: "app-root", imports: [MatButtonModule, MatDialogModule], template: '<button matButton (click)="open(panel)">Open</button><ng-template #panel><h2 mat-dialog-title>Workspace</h2><mat-dialog-content><p>Review your changes.</p><p>Body</p></mat-dialog-content><mat-dialog-actions><button matButton mat-dialog-close>Close</button></mat-dialog-actions></ng-template>' })
export class App { private dialog = inject(MatDialog); open(panel: TemplateRef<unknown>) { this.dialog.open(panel); } }
//# select
import { Component } from "@angular/core";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSelectModule } from "@angular/material/select";
@Component({ selector: "app-root", imports: [MatFormFieldModule, MatSelectModule], template: '<mat-form-field><mat-label>Workspace</mat-label><mat-select [value]="value" (selectionChange)="value = $event.value"><mat-option value="studio">Studio</mat-option><mat-option value="labs">Labs</mat-option><mat-option value="archive">Archive</mat-option></mat-select></mat-form-field>' })
export class App { value = "studio"; }
//# combobox
import { Component } from "@angular/core";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
@Component({ selector: "app-root", imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule], template: '<mat-form-field><mat-label>Workspace</mat-label><input matInput [matAutocomplete]="list" [value]="value" (input)="value = box.value" #box><mat-autocomplete #list="matAutocomplete" (optionSelected)="value = $event.option.value">@for (option of options; track option) {@if (option.toLowerCase().includes(value.toLowerCase())) {<mat-option [value]="option">{{ option }}</mat-option>}}</mat-autocomplete></mat-form-field>' })
export class App { value = "Studio"; options = ["Studio", "Labs", "Archive"]; }
//# tabs
import { Component } from "@angular/core";
import { MatTabsModule } from "@angular/material/tabs";
@Component({ selector: "app-root", imports: [MatTabsModule], template: '<mat-tab-group><mat-tab label="Overview">Overview panel</mat-tab><mat-tab label="Activity">Activity panel</mat-tab><mat-tab label="Settings">Settings panel</mat-tab></mat-tab-group>' })
export class App {}
//# table
import { AfterViewInit, Component, ViewChild } from "@angular/core";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatPaginator, MatPaginatorModule } from "@angular/material/paginator";
import { MatSort, MatSortModule } from "@angular/material/sort";
import { MatTableDataSource, MatTableModule } from "@angular/material/table";
type Product = { id: string; name: string; price: number };
@Component({ selector: "app-root", imports: [MatCheckboxModule, MatPaginatorModule, MatSortModule, MatTableModule], template: '<table mat-table [dataSource]="source" matSort aria-label="Products"><ng-container matColumnDef="pick"><th mat-header-cell *matHeaderCellDef><mat-checkbox aria-label="Select all" [checked]="selected.size === source.data.length" (change)="all($event.checked)"/></th><td mat-cell *matCellDef="let row"><mat-checkbox [attr.aria-label]="row.name" [checked]="selected.has(row.id)" (change)="toggle(row.id)"/></td></ng-container><ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef mat-sort-header>Name</th><td mat-cell *matCellDef="let row">{{ row.name }}</td></ng-container><ng-container matColumnDef="price"><th mat-header-cell *matHeaderCellDef mat-sort-header>Price</th><td mat-cell *matCellDef="let row">{{ row.price }}</td></ng-container><tr mat-header-row *matHeaderRowDef="columns"></tr><tr mat-row *matRowDef="let row; columns: columns"></tr></table><mat-paginator [pageSize]="10"/>' })
export class App implements AfterViewInit {
  columns = ["pick", "name", "price"]; selected = new Set<string>();
  source = new MatTableDataSource<Product>([{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }]);
  @ViewChild(MatSort) sort!: MatSort; @ViewChild(MatPaginator) pages!: MatPaginator;
  ngAfterViewInit() { this.source.sort = this.sort; this.source.paginator = this.pages; }
  toggle(id: string) { this.selected.has(id) ? this.selected.delete(id) : this.selected.add(id); }
  all(on: boolean) { this.selected = new Set(on ? this.source.data.map(row => row.id) : []); }
}
//# datepicker
import { Component } from "@angular/core";
import { provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
@Component({ selector: "app-root", providers: [provideNativeDateAdapter()], imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule], template: '<mat-form-field><mat-label>Date</mat-label><input matInput [matDatepicker]="picker" [value]="day"><mat-datepicker-toggle matIconSuffix [for]="picker"/><mat-datepicker #picker/></mat-form-field>' })
export class App { day = new Date(2026, 2, 10); }
