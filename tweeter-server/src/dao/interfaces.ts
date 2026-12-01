import type { PagedResult } from "../models/paging";
import type { Status } from "../models/status";
import type { User } from "../models/user";

export type UserSummary = Pick<User, "alias" | "firstName" | "lastName" | "imageKey">;

export interface IUserDAO {
  createUser(user: {
    firstName: string;
    lastName: string;
    alias: string;
    passwordHash: string;
    imageKey: string;
  }): Promise<User>;
  getUser(alias: string): Promise<User | null>;
  getUsers(aliases: string[]): Promise<UserSummary[]>;
}

export interface IFollowDAO {
  follow(follower: string, followee: string): Promise<void>;
  unfollow(follower: string, followee: string): Promise<void>;
  getFollowers(alias: string, limit: number, cursor?: string): Promise<PagedResult<string>>;
  getFollowees(alias: string, limit: number, cursor?: string): Promise<PagedResult<string>>;
  isFollowing(followerAlias: string, followeeAlias: string): Promise<boolean>;
}

export interface IStatusDAO {
  createStatus(status: { alias: string; content: string; timestamp: number }): Promise<Status>;
  getStatuses(alias: string, limit: number, cursor?: string): Promise<PagedResult<Status>>;
  getFeed(alias: string, limit: number, cursor?: string): Promise<PagedResult<Status>>;
  addStatusToFeeds(followers: string[], status: Status): Promise<void>;
}

export interface PresignedUpload {
  url: string;
  fields: Record<string, string>;
}

export interface ImageMetadata {
  contentType?: string;
  size?: number;
}

export interface IImageDAO {
  createPresignedUpload(
    key: string,
    contentType: string,
    maxSize: number
  ): Promise<PresignedUpload>;
  getImageMetadata(key: string): Promise<ImageMetadata>;
  copyImage(sourceKey: string, destinationKey: string): Promise<void>;
  deleteImage(key: string): Promise<void>;
}
