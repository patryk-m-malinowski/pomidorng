import { Component, forwardRef, input, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { MatIcon } from "@angular/material/icon";

/**
 * A labelled checkbox. Works with ngModel / form controls.
 */
@Component({
  selector: "pomidor-check-box",
  standalone: true,
  imports: [MatIcon],
  host: {
    class: "pomidor-checkbox",
  },
  template: `
    <label
      class="pomidor-checkbox__label flex flex-row items-center gap-1"
      [class.pomidor-checkbox__label--checked]="checked()"
      [class.pomidor-checkbox__label--disabled]="disabled()"
      (click)="onLabelClick($event)"
    >
      <div
        class="pomidor-checkbox__toggle"
        [class.pomidor-checkbox__toggle--checked]="checked()"
        [class.pomidor-checkbox__toggle--disabled]="disabled()"
        [attr.aria-checked]="checked()"
        role="checkbox"
        [attr.tabindex]="disabled() ? -1 : 0"
        (click)="onCheckboxClick($event)"
        (keydown.space)="onKeydown($event)"
        (blur)="onTouched()"
      >
        @if (checked()) {
          <mat-icon class="pomidor-checkbox__icon">check</mat-icon>
        }
      </div>
      {{ label() }}
    </label>
  `,
  styles: [
    `
      .pomidor-checkbox__label {
        cursor: pointer;
        user-select: none;
        outline: none;
      }
      .pomidor-checkbox__label--disabled {
        cursor: not-allowed !important;
        opacity: 0.5;
      }

      .pomidor-checkbox__toggle {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        min-width: 20px;
        min-height: 20px;
        background-color: white;
        border: 2px solid #ccc;
        border-radius: 3px;
        cursor: pointer;
        flex-shrink: 0;
        outline: none;

        .pomidor-checkbox__label:hover
          > &:not(.pomidor-checkbox__toggle--disabled),
        &:hover:not(.pomidor-checkbox__toggle--disabled) {
          border-color: #999;
          box-shadow: 0 0 4px rgba(0, 0, 0, 0.1);
        }

        .pomidor-checkbox__label:hover > &.pomidor-checkbox__toggle--disabled,
        &:hover.pomidor-checkbox__toggle--disabled {
          cursor: not-allowed;
        }

        &:focus-visible {
          outline: 2px solid var(--avocado-color-focus);
          outline-offset: 2px;
        }
      }
      .pomidor-checkbox__toggle--checked {
        background-color: var(--avocado-color-button);
        border-color: var(--avocado-color-button);

        &:hover:not(.pomidor-checkbox__toggle--disabled),
        .pomidor-checkbox__label:hover
          > &:not(.pomidor-checkbox__toggle--disabled) {
          background-color: var(--avocado-color-button-background-hover);
          border-color: var(--avocado-color-button-background-hover);
        }
      }

      .pomidor-checkbox__icon {
        color: white;
        font-size: 16px;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckBox),
      multi: true,
    },
  ],
})
export class CheckBox implements ControlValueAccessor {
  public readonly label = input("");
  /** When true the value is shown but cannot be changed by the user. */
  public readonly readOnly = input(false);

  public readonly checked = signal(false);
  public readonly disabled = signal(false);

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  public writeValue(value: boolean | null): void {
    this.checked.set(!!value);
  }

  /**
   * Interface implementation
   */
  public registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  /**
   * Interface implementation
   */
  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  /**
   * Interface implementation
   */
  public setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected onCheckboxClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled() || this.readOnly()) {
      return;
    }
    this.toggle();
  }

  protected onLabelClick(event: MouseEvent): void {
    // Only toggle if click target is the label text, not the checkbox
    // The checkbox click handler stops propagation, so this only fires for label text
    if (this.disabled() || this.readOnly()) {
      event.preventDefault();
      return;
    }
    this.toggle();
  }

  protected onKeydown(event: Event): void {
    if (this.disabled() || this.readOnly()) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    this.toggle();
  }

  private toggle(): void {
    const newValue = !this.checked();
    this.checked.set(newValue);
    this.onChange(newValue);
  }
}
