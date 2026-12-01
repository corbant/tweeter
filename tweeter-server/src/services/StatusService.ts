import { StatusData } from "tweeter-shared/dist/model/api/statuses";
import { StatusDAO } from "../dao/StatusDAO";
import { UserDAO } from "../dao/UserDAO";
import { getImageUrl } from "../utils/image";
import { NotFoundError } from "../errors/NotFoundError";

class StatusService {
  private readonly statusDao: StatusDAO;
  private readonly userDao: UserDAO;

  constructor(statusDao: StatusDAO, userDao: UserDAO) {
    this.statusDao = statusDao;
    this.userDao = userDao;
  }

  public async getFeed(
    userAlias: string,
    limit: number,
    cursor?: string
  ): Promise<[StatusData[], string | null]> {
    const { items, nextCursor } = await this.statusDao.getFeed(userAlias, limit, cursor);
    const users = await this.userDao.getUsers(items.map((item) => item.author));
    return [
      items.map((item) => {
        const user = users.find((user) => user.alias === item.author);
        if (!user) {
          throw new Error(
            `User ${item.author} not found for feed item at timestamp ${item.timestamp}`
          );
        }
        return {
          author: {
            alias: user.alias,
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: getImageUrl(user.imageKey)
          },
          content: item.content,
          timestamp: item.timestamp
        };
      }),
      nextCursor ?? null
    ];
  }

  public async getStory(
    userAlias: string,
    limit: number,
    cursor?: string
  ): Promise<[StatusData[], string | null]> {
    const { items, nextCursor } = await this.statusDao.getStatuses(userAlias, limit, cursor);
    const user = await this.userDao.getUser(userAlias);
    if (!user) {
      throw new NotFoundError(`User ${userAlias}`);
    }
    return [
      items.map((item) => ({
        author: {
          alias: user.alias,
          firstName: user.firstName,
          lastName: user.lastName,
          imageUrl: getImageUrl(user.imageKey)
        },
        content: item.content,
        timestamp: item.timestamp
      })),
      nextCursor ?? null
    ];
  }

  public async postStatus(userAlias: string, content: string): Promise<void> {
    await this.statusDao.createStatus({
      alias: userAlias,
      content,
      timestamp: Date.now()
    });
  }
}

export default StatusService;
