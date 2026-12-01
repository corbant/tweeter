// All classes that should be avaialble to other modules need to exported here. export * does not work when
// uploading to lambda. Instead we have to list each export.

import { imageUploadRequestSchema } from "./model/api/images";

// Domain Classes
export { Follow } from "./model/domain/Follow";
export { PostSegment, Type } from "./model/domain/PostSegment";
export { Status } from "./model/domain/Status";
export { UserProfile } from "./model/domain/UserProfile";
export { UserSummary } from "./model/domain/UserSummary";

// Data
export type { UserSummaryData, UserProfileData } from "./model/api/users";
export type { AuthTokenData } from "./model/api/auth";

// Requests
export { userAliasParamsSchema, type UserAliasParams } from "./model/api/common";
export {
  loginRequestSchema,
  type LoginRequest,
  registerRequestSchema,
  type RegisterRequest
} from "./model/api/auth";
export { createStatusRequestSchema, type CreateStatusRequest } from "./model/api/statuses";
export { imageUploadRequestSchema, type ImageUploadRequest } from "./model/api/images";

// Responses
export { followListResponseSchema, type FollowListResponse } from "./model/api/follows";
export { getIsFollowingResponseSchema, type IsFollowingResponse } from "./model/api/follows";
export { errorResponseSchema, type ErrorResponse } from "./model/api/common";
export { authResponseSchema, type AuthResponse } from "./model/api/auth";
export { userProfileResponseSchema, type UserProfileResponse } from "./model/api/users";
export { statusListResponseSchema, type StatusListResponse } from "./model/api/statuses";
export { imageUploadResponseSchema, type ImageUploadResponse } from "./model/api/images";

// Other
export { FakeData } from "./util/FakeData";
