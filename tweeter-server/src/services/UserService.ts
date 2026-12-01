import { FakeData, AuthTokenData, UserProfileData } from "tweeter-shared";
import bcrypt from "bcryptjs";
import { createToken } from "../utils/jwt";
import { UserDAO } from "../dao/UserDAO";
import { getImageUrl } from "../utils/image";

class UserService {
  private readonly userDao: UserDAO;

  constructor(userDao: UserDAO) {
    this.userDao = userDao;
  }

  public async login(alias: string, password: string): Promise<[UserProfileData, AuthTokenData]> {
    const user = await this.userDao.getUser(alias);
    if (!user) {
      throw new Error(`User ${alias} doesn't exist`);
    }

    const passwordCorrect = await bcrypt.compare(password, user.passwordHash);
    if (!passwordCorrect) {
      throw new Error(`Password incorrect`);
    }
    const authToken = await createToken(user.alias);
    const imageUrl = getImageUrl(user.imageKey);
    return [
      {
        alias: user.alias,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl,
        followerCount: user.followerCount,
        followeeCount: user.followeeCount
      },
      authToken
    ];
  }

  public async register(
    firstName: string,
    lastName: string,
    alias: string,
    password: string,
    imageKey: string
  ): Promise<[UserProfileData, AuthTokenData]> {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.userDao.createUser({
      firstName,
      lastName,
      alias,
      passwordHash,
      imageKey
    });
    const authToken = await createToken(user.alias);
    const imageUrl = getImageUrl(user.imageKey);
    return [
      {
        alias: user.alias,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl,
        followerCount: user.followerCount,
        followeeCount: user.followeeCount
      },
      authToken
    ];
  }

  public async logout(): Promise<void> {
    await new Promise((res) => setTimeout(res, 1000));
  }

  public async getUserByAlias(alias: string): Promise<UserProfileData | null> {
    const user = await this.userDao.getUser(alias);
    if (!user) {
      return null;
    }
    const imageUrl = getImageUrl(user.imageKey);
    return {
      alias: user.alias,
      firstName: user.firstName,
      lastName: user.lastName,
      imageUrl,
      followerCount: user.followerCount,
      followeeCount: user.followeeCount
    };
  }
}

export default UserService;
