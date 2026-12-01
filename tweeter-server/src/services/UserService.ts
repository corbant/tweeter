import { AuthTokenData, UserProfileData } from "tweeter-shared";
import bcrypt from "bcryptjs";
import { createToken } from "../utils/jwt";
import { UserDAO } from "../dao/UserDAO";
import { getImageUrl } from "../utils/image";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";
import { NotFoundError } from "../errors/NotFoundError";
import { ImageService } from "./ImageService";

class UserService {
  private readonly userDao: UserDAO;
  private readonly imageService: ImageService;

  constructor(userDao: UserDAO, imageService: ImageService) {
    this.userDao = userDao;
    this.imageService = imageService;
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

    const permanentImageKey = await this.imageService.finalizeImage(imageKey, alias);

    const user = await this.userDao.createUser({
      firstName,
      lastName,
      alias,
      passwordHash,
      imageKey: permanentImageKey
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
    await new Promise((res) => setTimeout(res, 500));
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
