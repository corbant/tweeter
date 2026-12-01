export interface User {
  alias: string;
  firstName: string;
  lastName: string;
  imageKey?: string;
}

export interface UserCredentials {
  alias: string;
  passwordHash: string;
}
