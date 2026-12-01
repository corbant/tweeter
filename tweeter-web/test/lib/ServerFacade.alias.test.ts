import { userAliasParamsSchema } from "tweeter-shared";
import { AuthStorage } from "../../src/lib/AuthStorage";
import { ServerFacade } from "../../src/lib/ServerFacade";

describe("client alias formatting", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    AuthStorage.clearToken();
  });

  it("accepts raw aliases and rejects aliases with a leading at sign", () => {
    expect(userAliasParamsSchema.safeParse({ alias: "alice" }).success).toBe(true);
    expect(userAliasParamsSchema.safeParse({ alias: "@alice" }).success).toBe(false);
  });

  it("sends a raw alias to the server when given a client-formatted alias", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          alias: "alice",
          firstName: "Alice",
          lastName: "Example",
          imageUrl: "https://images.example.com/alice.png",
          followerCount: 0,
          followeeCount: 0
        })
    } as Response);

    const facade = new ServerFacade("https://api.example.com");
    const profile = await facade.getUserProfile("@alice");

    expect(profile.alias).toBe("alice");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/users/alice",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("sends a raw alias in authentication requests", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          authToken: "test-token",
          user: {
            alias: "alice",
            firstName: "Alice",
            lastName: "Example",
            imageUrl: "https://images.example.com/alice.png",
            followerCount: 0,
            followeeCount: 0
          }
        })
    } as Response);

    const facade = new ServerFacade("https://api.example.com");
    await facade.login("@alice", "password");

    const requestBody = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(requestBody.alias).toBe("alice");
  });
});
