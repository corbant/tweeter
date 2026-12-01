export interface User {
  alias: string;
  firstName: string;
  lastName: string;
  imageKey: string;
  followerCount: number;
  followeeCount: number;
  passwordHash: string;
}
