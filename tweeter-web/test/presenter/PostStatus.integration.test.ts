import { anything, instance, mock, verify, when } from "@typestrong/ts-mockito";
import { AuthStorage } from "../../src/lib/AuthStorage";
import { ServerFacade } from "../../src/lib/ServerFacade";
import { type PostStatusView, PostStatusPresenter } from "../../src/presenter/PostStatusPresenter";

describe("PostStatusPresenter integration", () => {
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

  it("posts a status, reports success, and appends it to the user's story", async () => {
    const user = await serverFacade.login(username, password);
    const statusText = `Automated integration status ${Date.now()}`;

    const mockedView = mock<PostStatusView>();
    when(mockedView.displayInfoMessage(anything(), anything())).thenReturn("toast-id");
    const presenter = new PostStatusPresenter(instance(mockedView), serverFacade);

    await presenter.submitPost(statusText);

    verify(mockedView.displayInfoMessage("Status posted!", 2000)).once();

    const [statuses] = await serverFacade.loadStory(user.alias, 10, null);
    const postedStatus = statuses.find((status) => status.post === statusText);

    expect(postedStatus).toBeDefined();
    if (!postedStatus) {
      throw new Error("Posted status was not found in the user's story");
    }

    expect(postedStatus).toMatchObject({
      post: statusText,
      user: {
        alias: user.alias,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl: user.imageUrl
      },
      timestamp: expect.any(Number)
    });
    expect(postedStatus.timestamp).toBeGreaterThan(0);
  });
});
