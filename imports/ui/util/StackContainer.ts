import {
  AfterContentChecked,
  Component,
  ContentChildren,
  HostBinding,
  Input,
  QueryList,
  signal,
} from "@angular/core";

@Component({
  selector: "pomidor-stack-page",
  standalone: true,
  template: "<ng-content></ng-content>",
})
export class StackPage {
  @Input() public id = "";

  public readonly visible = signal(false);

  @HostBinding("style.gridArea") private readonly gridArea = "1 / 1";

  @HostBinding("style.opacity")
  protected get opacity(): string {
    return this.visible() ? "1" : "0";
  }

  @HostBinding("style.pointerEvents")
  protected get pointerEvents(): string {
    return this.visible() ? "auto" : "none";
  }

  @HostBinding("style.zIndex")
  protected get zIndex(): string {
    return this.visible() ? "1" : "0";
  }

  @HostBinding("attr.aria-hidden")
  protected get ariaHidden(): string | null {
    return this.visible() ? null : "true";
  }
}

@Component({
  selector: "pomidor-stack-container",
  standalone: true,
  template: `
    <div style="display: grid;">
      <ng-content></ng-content>
    </div>
  `,
})
export class StackContainer implements AfterContentChecked {
  @Input() private selection: string | null = null;

  @ContentChildren(StackPage)
  private pages!: QueryList<StackPage>;

  public ngAfterContentChecked(): void {
    this.pages.forEach((page) => {
      page.visible.set(page.id === this.selection);
    });
  }
}
