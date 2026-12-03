import StatusService from "../../src/model/service/StatusService";
import { ServerFacade } from "../../src/lib/ServerFacade";
import { AuthStorage } from "../../src/lib/AuthStorage";

describe("StatusService integration", () => {
  let serverFacade: ServerFacade;
  let username: string;
  let password: string;

  beforeAll(() => {
    const serverUrl = process.env.VITE_SERVER_BASE_URL;
    if (!serverUrl) {
      throw new Error("VITE_SERVER_BASE_URL is not defined in the .env file");
    }

    const testUsername = process.env.TEST_USERNAME;
    const testPassword = process.env.TEST_PASSWORD;
    if (!testUsername || !testPassword) {
      throw new Error("TEST_USERNAME and TEST_PASSWORD must be defined in the .env file");
    }

    username = testUsername;
    password = testPassword;
    serverFacade = new ServerFacade(serverUrl);
  });

  beforeEach(() => {
    AuthStorage.clearToken();
  });

  afterEach(() => {
    AuthStorage.clearToken();
  });

  it("successfully retrieves a user's story page", async () => {
    const user = await serverFacade.login(username, password);

    const statusService = new StatusService(serverFacade);
    const [statuses, nextCursor] = await statusService.getStory(user.alias, 10, null);

    expect(Array.isArray(statuses)).toBe(true);

    for (const status of statuses) {
      expect(status.post).toBeDefined();
      expect(status.user.alias).toBeTruthy();
      expect(status.user.firstName).toBeDefined();
      expect(status.user.lastName).toBeDefined();
      expect(status.timestamp).toBeGreaterThanOrEqual(0);
    }

    expect(nextCursor === null || typeof nextCursor === "string").toBe(true);
  });
});
