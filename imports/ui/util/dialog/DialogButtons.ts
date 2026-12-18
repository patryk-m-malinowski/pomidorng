import { Component, EventEmitter, Input, Output } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";

interface ButtonInfo {
  label: string;
  icon: string;
  submit?: boolean;
}

const BUTTON_INFOS: Record<string, ButtonInfo> = {
  ok: { label: "OK", submit: true, icon: "check" },
  cancel: { label: "Cancel", icon: "close" },
  yes: { label: "Yes", submit: true, icon: "check" },
  no: { label: "No", icon: "close" },
  close: { label: "Close", icon: "close" },
};

const BUTTON_IDS = Object.keys(BUTTON_INFOS) as ButtonKind[];

export type ButtonKind = keyof typeof BUTTON_INFOS;

@Component({
  selector: "pomidor-dialog-buttons",
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="pomidor-dialog-buttons">
      @for (btn of BUTTON_IDS; track btn) {
        @if (normalizedShow.includes(btn)) {
          <button
            [attr.data-button-name]="btn"
            [attr.type]="BUTTON_INFOS[btn].submit ? 'submit' : 'button'"
            (click)="onClick(btn)"
          >
            <mat-icon>{{ BUTTON_INFOS[btn].icon }}</mat-icon>
            {{ BUTTON_INFOS[btn].label }}
          </button>
        }
      }
    </div>
  `,
})
export class DialogButtons {
  @Input() public show?: ButtonKind[] | string;
  @Output() public press = new EventEmitter<ButtonKind>();
  @Output() public cancel = new EventEmitter<void>();

  protected readonly BUTTON_INFOS = BUTTON_INFOS;
  protected readonly BUTTON_IDS = BUTTON_IDS;

  protected get normalizedShow(): ButtonKind[] {
    if (!this.show) {
      return ["ok", "cancel"];
    }

    if (typeof this.show === "string") {
      const parsed = this.show
        .split(",")
        .map((part) => part.trim())
        .filter((part): part is ButtonKind => part in BUTTON_INFOS);
      return parsed;
    }

    return this.show.filter((btn): btn is ButtonKind => btn in BUTTON_INFOS);
  }

  protected onClick(btn: ButtonKind): void {
    this.press.emit(btn);
    if (btn === "cancel") {
      this.cancel.emit();
    }
  }
}
