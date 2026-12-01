import { AuthTokenData, UserProfileData } from "tweeter-shared";
import bcrypt from "bcryptjs";
import { createToken } from "../utils/jwt";
import { UserDAO } from "../dao/UserDAO";
import { getImageUrl } from "../utils/image";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";
import { NotFoundError } from "../errors/NotFoundError";

class UserService {
  private readonly userDao: UserDAO;

  constructor(userDao: UserDAO) {
    this.userDao = userDao;
  }

  public async login(alias: string, password: string): Promise<[UserProfileData, AuthTokenData]> {
    const user = await this.userDao.getUser(alias);
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new InvalidCredentialsError();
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

  public async getUserByAlias(alias: string): Promise<UserProfileData> {
    const user = await this.userDao.getUser(alias);
    if (!user) {
      throw new NotFoundError(`User ${alias}`);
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
