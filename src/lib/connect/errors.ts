/** A problem whose message is written for the person using the product. */
export class ConnectError extends Error {
  constructor(
    readonly code: "setup" | "reconnect" | "exchange" | "save" | "refused" | "busy",
    message: string,
  ) {
    super(message);
    this.name = "ConnectError";
  }
}

export const RECONNECT = "This connection has stopped working. Connect again on Project settings.";
