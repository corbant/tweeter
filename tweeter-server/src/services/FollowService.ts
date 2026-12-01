import { UserSummaryData } from "tweeter-shared";
import { FollowDAO } from "../dao/FollowDAO";
import { UserDAO } from "../dao/UserDAO";
import { getImageUrl } from "../utils/image";
import { ValidationError } from "../errors/ValidationError";

class FollowService {
  private readonly followDao: FollowDAO;
  private readonly userDao: UserDAO;

  constructor(followDao: FollowDAO, userDao: UserDAO) {
    this.followDao = followDao;
    this.userDao = userDao;
  }

  public async loadMoreFollowers(
    userAlias: string,
    limit: number,
    cursor?: string
  ): Promise<[UserSummaryData[], string | null]> {
    const { items: followers, nextCursor } = await this.followDao.getFollowers(
      userAlias,
      limit,
      cursor
    );

    const users = await this.userDao.getUsers(followers);

    return [
      users.map((user) => {
        const imageUrl = getImageUrl(user.imageKey);
        return {
          alias: user.alias,
          firstName: user.firstName,
          lastName: user.lastName,
          imageUrl
        };
      }),
      nextCursor ?? null
    ];
  }
  public async loadMoreFollowees(
    userAlias: string,
    limit: number,
    cursor?: string
  ): Promise<[UserSummaryData[], string | null]> {
    const { items: followees, nextCursor } = await this.followDao.getFollowees(
      userAlias,
      limit,
      cursor
    );

    const users = await this.userDao.getUsers(followees);

    return [
      users.map((user) => {
        const imageUrl = getImageUrl(user.imageKey);
        return {
          alias: user.alias,
          firstName: user.firstName,
          lastName: user.lastName,
          imageUrl
        };
      }),
      nextCursor ?? null
    ];
  }
  public async getIsFollower(userAlias: string, otherUserAlias: string): Promise<boolean> {
    const isFollower = await this.followDao.isFollowing(userAlias, otherUserAlias);
    return isFollower;
  }
  public async follow(userAlias: string, otherUserAlias: string): Promise<void> {
    if (userAlias === otherUserAlias) {
      throw new ValidationError("Cannot follow yourself");
    }

    await this.followDao.follow(userAlias, otherUserAlias);
  }
  public async unfollow(userAlias: string, otherUserAlias: string): Promise<void> {
    if (userAlias === otherUserAlias) {
      throw new ValidationError("Cannot unfollow yourself");
    }

    await this.followDao.unfollow(userAlias, otherUserAlias);
  }
}

export default FollowService;
