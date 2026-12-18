import { Injectable } from "@angular/core";
import { CommonDialogs } from "./CommonDialogs";

@Injectable({ providedIn: "root" })
export default class CommonDialogsService {
  private host: CommonDialogs | null = null;

  /**
   * Internal use only.
   */
  public registerHost(host: CommonDialogs): void {
    this.host = host;
  }

  /**
   * Internal use only.
   */
  public unregisterHost(host: CommonDialogs): void {
    if (this.host === host) {
      this.host = null;
    }
  }

  public async showConfirmation(
    title: string,
    message: string,
  ): Promise<boolean> {
    return this.host!.showConfirmation(title, message);
  }

  public async showError(title: string, message: string): Promise<void> {
    await this.host!.showError(title, message);
  }

  public async showPrompt(
    title: string,
    message: string,
    defaultValue?: string,
  ): Promise<string | null> {
    return this.host!.showPrompt(title, message, defaultValue);
  }

  public async showInfo(title: string, message: string): Promise<void> {
    await this.host!.showInfo(title, message);
  }
}
