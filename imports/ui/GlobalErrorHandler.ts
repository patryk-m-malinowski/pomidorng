import { ErrorHandler, Injectable } from "@angular/core";

@Injectable({
  providedIn: "root",
})
export class GlobalErrorHandler implements ErrorHandler {
  public static listener?: (error: unknown) => void;

  public handleError(error: unknown): void {
    console.error("" + error + (error instanceof Error ? error.stack : ""));
    //@ts-ignore
    window.pomidorGlobalError = error;

    GlobalErrorHandler.listener?.(error);
  }
}
