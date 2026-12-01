import { ClientCommunicator } from "../../src/lib/ClientCommunicator";
import { AuthStorage } from "../../src/lib/AuthStorage";

describe("ClientCommunicator error responses", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    AuthStorage.clearToken();
  });

  it("uses the backend message field when a request fails", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      text: async () =>
        JSON.stringify({
          code: "INVALID_REQUEST",
          message: "The request is invalid",
          issues: [{ code: "invalid_type", message: "Expected string" }]
        })
    } as Response);

    const communicator = new ClientCommunicator("https://api.example.com");

    await expect(communicator.doRequest(undefined, "/test", "GET")).rejects.toThrow(
      "The request is invalid"
    );
  });

  it("falls back to the HTTP status when the body isn't a canonical error response", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch");
    const communicator = new ClientCommunicator("https://api.example.com");

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: "Not Found",
      text: async () => JSON.stringify({ detail: "Not a canonical error" })
    } as Response);
    await expect(communicator.doRequest(undefined, "/test", "GET")).rejects.toThrow(
      "Request failed with status 404 Not Found"
    );

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
      text: async () => ""
    } as Response);
    await expect(communicator.doRequest(undefined, "/test", "GET")).rejects.toThrow(
      "Request failed with status 503 Service Unavailable"
    );
  });
});
