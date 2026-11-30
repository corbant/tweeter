import { FakeData, AuthTokenData, UserProfileData } from "tweeter-shared";
import bcrypt from "bcryptjs";
import { createToken } from "../auth/jwt";
import { UserDAO } from "../dao/UserDAO";

class UserService {
  private dao: UserDAO;
  constructor(dao: UserDAO) {
    this.dao = dao;
  }
  public async login(alias: string, password: string): Promise<[UserProfileData, AuthTokenData]> {
    return [FakeData.instance.fakeUsers[0].toJSON(), alias];
  }
  public async register(
    firstName: string,
    lastName: string,
    alias: string,
    password: string,
    imageKey: string | undefined
  ): Promise<[UserProfileData, AuthTokenData]> {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = this.dao.createUser(firstName, lastName, alias, passwordHash, imageKey);
    const authToken = await createToken(user.alias);
    return [user, authToken];
  }
  public async logout(): Promise<void> {
    await new Promise((res) => setTimeout(res, 1000));
  }
  public async getUserByAlias(alias: string): Promise<UserProfileData | null> {
    const user = FakeData.instance.findUserByAlias(alias);
    return user ? user.toJSON() : null;
  }
}

export default UserService;
