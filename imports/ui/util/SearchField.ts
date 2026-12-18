import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: "pomidor-search-field",
  standalone: true,
  imports: [CommonModule, FormsModule, MatIcon],
  template: `
    <span class="avocado-searchfield relative inline-flex w-full items-stretch">
      <input
        type="text"
        [placeholder]="placeholder"
        [ngModel]="value"
        (ngModelChange)="onValueChanged($event)"
        (keydown.enter)="onEnter($event)"
        class="avocado-searchfield__field w-full flex-1"
      />

      <span
        class="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1 pr-1"
      >
        <button
          type="button"
          aria-label="Search"
          class="avocado-searchfield__btn-search"
          (click)="emitSearch()"
        >
          <mat-icon>search</mat-icon>
        </button>
        <button
          type="button"
          aria-label="Clear search"
          class="avocado-searchfield__btn-clear"
          (click)="emitClear()"
        >
          <mat-icon>close</mat-icon>
        </button>
      </span>
    </span>
  `,
})
export class SearchField {
  @Input() public value = "";
  @Input() public placeholder = "";

  @Output() public valueChange = new EventEmitter<string>();
  @Output() public search = new EventEmitter<string>();
  @Output() public clear = new EventEmitter<void>();

  protected onValueChanged(nextValue: string): void {
    this.value = nextValue;
    this.valueChange.emit(nextValue);
  }

  protected onEnter(event: Event): void {
    event.preventDefault();
    this.emitSearch();
  }

  protected emitSearch(): void {
    this.search.emit(this.value);
  }

  protected emitClear(): void {
    this.value = "";
    this.valueChange.emit("");
    this.clear.emit();
    this.search.emit("");
  }
}
