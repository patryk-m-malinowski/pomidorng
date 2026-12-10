import { ErrorHandler, Injectable } from "@angular/core";

@Injectable({
  providedIn: "root",
})
export class GlobalErrorHandler implements ErrorHandler {
  static listener?: (error: unknown) => void;

  handleError(error: unknown): void {
    console.error("" + error + (error instanceof Error ? error.stack : ""));
    //@ts-ignore
    window.pomidorGlobalError = error;

    GlobalErrorHandler.listener?.(error);
  }
}
