import { friendlyErrorMessage } from "../../src/lib/friendlyErrorMessage";
import { ApiError } from "../../src/lib/ApiError";

describe("friendlyErrorMessage", () => {
  it("displays the server message for API errors regardless of error code", () => {
    expect(
      friendlyErrorMessage(
        new ApiError("INVALID_CREDENTIALS", "Invalid alias or password", 401),
        "Try again"
      )
    ).toBe("Invalid alias or password");
    expect(
      friendlyErrorMessage(new ApiError("CONFLICT", "User already exists", 409), "Try again")
    ).toBe("User already exists");
  });

  it("uses the contextual fallback for non-API errors or empty server messages", () => {
    expect(friendlyErrorMessage(new TypeError("Failed to fetch"), "Try again")).toBe("Try again");
    expect(friendlyErrorMessage(new Error("Unexpected implementation detail"), "Try again")).toBe(
      "Try again"
    );
    expect(friendlyErrorMessage("unknown failure", "Try again")).toBe("Try again");
    expect(friendlyErrorMessage(new ApiError("UNKNOWN", "  ", 500), "Try again")).toBe(
      "Try again"
    );
  });
});
