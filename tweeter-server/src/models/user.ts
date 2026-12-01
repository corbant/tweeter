export interface User {
  alias: string;
  firstName: string;
  lastName: string;
  imageKey: string;
  followerCount: number;
  followeeCount: number;
}

export interface UserCredentials {
  alias: string;
  passwordHash: string;
}
