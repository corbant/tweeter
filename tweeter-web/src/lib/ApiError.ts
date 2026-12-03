export class ApiError extends Error {
  public constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly issues?: unknown[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}
