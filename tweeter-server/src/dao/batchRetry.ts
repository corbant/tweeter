const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 50;
const MAX_RETRY_DELAY_MS = 1000;

export async function retryUnprocessed<TRequest, TResponse>(
  initialRequest: TRequest,
  send: (request: TRequest) => Promise<TResponse>,
  getUnprocessed: (response: TResponse, request: TRequest) => TRequest | undefined,
  operation: string
): Promise<void> {
  let request = initialRequest;

  for (let retry = 0; ; retry++) {
    const response = await send(request);
    const unprocessed = getUnprocessed(response, request);

    if (unprocessed === undefined) {
      return;
    }

    if (retry >= MAX_RETRIES) {
      throw new Error(`${operation} still has unprocessed items after ${MAX_RETRIES} retries`);
    }

    const delay = Math.min(INITIAL_RETRY_DELAY_MS * 2 ** retry, MAX_RETRY_DELAY_MS);
    await new Promise((resolve) => setTimeout(resolve, delay));
    request = unprocessed;
  }
}
