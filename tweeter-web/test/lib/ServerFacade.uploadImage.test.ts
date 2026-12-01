import { AuthStorage } from "../../src/lib/AuthStorage";
import { ServerFacade } from "../../src/lib/ServerFacade";

describe("ServerFacade image upload", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    AuthStorage.clearToken();
  });

  it("requests a presigned post and uploads the file without API headers", async () => {
    const uploadUrl = "https://images.example.com/";
    const imageKey = "temp/profile-images/image.png";
    const file = new File(["image data"], "profile.png", { type: "image/png" });
    const apiResponse = {
      ok: true,
      text: async () =>
        JSON.stringify({
          uploadUrl,
          fields: {
            key: imageKey,
            "Content-Type": "image/png",
            policy: "signed-policy"
          },
          imageKey
        })
    } as Response;
    const s3Response = { ok: true, status: 204 } as Response;
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(apiResponse)
      .mockResolvedValueOnce(s3Response);

    const facade = new ServerFacade("https://api.example.com");
    const result = await facade.uploadImage(file);

    expect(result).toBe(imageKey);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [apiUrl, apiOptions] = fetchMock.mock.calls[0];
    expect(apiUrl).toBe("https://api.example.com/images/upload");
    expect(JSON.parse(apiOptions?.body as string)).toEqual({
      contentType: "image/png",
      fileSize: file.size
    });

    const [s3Url, s3Options] = fetchMock.mock.calls[1];
    expect(s3Url).toBe(uploadUrl);
    expect(s3Options?.headers).toBeUndefined();
    const formData = s3Options?.body as FormData;
    expect(formData.get("key")).toBe(imageKey);
    expect(formData.get("Content-Type")).toBe("image/png");
    expect((formData.get("file") as File).name).toBe(file.name);
  });
});
