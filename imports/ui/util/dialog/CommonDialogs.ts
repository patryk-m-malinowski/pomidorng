import {
  AfterViewInit,
  Component,
  OnDestroy,
  ViewChild,
  inject,
} from "@angular/core";
import { CommonDlg } from "./CommonDlg";
import { PromptDlg } from "./PromptDlg";
import CommonDialogsService from "./CommonDialogsService";

@Component({
  selector: "pomidor-common-dialogs",
  standalone: true,
  imports: [CommonDlg, PromptDlg],
  template: `
    <pomidor-common-dlg
      #confirmDlg
      buttons="yes,no"
      icon="help"
    ></pomidor-common-dlg>
    <pomidor-common-dlg
      #errorDlg
      buttons="ok"
      icon="error"
    ></pomidor-common-dlg>
    <pomidor-prompt-dlg #promptDlg></pomidor-prompt-dlg>
    <pomidor-common-dlg #infoDlg buttons="ok" icon="info"></pomidor-common-dlg>
  `,
})
export class CommonDialogs implements AfterViewInit, OnDestroy {
  private readonly dialogsService = inject(CommonDialogsService);

  constructor() {
    if (Meteor.isAppTest) {
      window.pomidorTestApi.commonDialogs = {
        service: this.dialogsService,
      };
    }
  }

  @ViewChild("confirmDlg")
  private confirmDlg?: CommonDlg;

  @ViewChild("errorDlg")
  private errorDlg?: CommonDlg;

  @ViewChild("promptDlg")
  private promptDlg?: PromptDlg;

  @ViewChild("infoDlg")
  private infoDlg?: CommonDlg;

  public ngAfterViewInit(): void {
    this.dialogsService.registerHost(this);
  }

  public ngOnDestroy(): void {
    this.dialogsService.unregisterHost(this);
  }

  public async showConfirmation(
    title: string,
    message: string,
  ): Promise<boolean> {
    const button = await this.confirmDlg!.open(title, message);
    return button === "yes";
  }

  public async showError(title: string, message: string): Promise<void> {
    await this.errorDlg!.open(title, message);
  }

  public async showPrompt(
    title: string,
    message: string,
    defaultValue?: string,
  ): Promise<string | null> {
    return this.promptDlg!.open(title, message, defaultValue) ?? null;
  }

  public async showInfo(title: string, message: string): Promise<void> {
    await this.infoDlg!.open(title, message);
  }
}
