export const Keys = {
  user: (alias: string) => ({
    PK: `USER#${alias}`,
    SK: "PROFILE"
  }),

  status: (alias: string, timestamp: number) => ({
    PK: `USER#${alias}`,
    SK: `STATUS#${timestamp}`
  }),

  following: (follower: string, followee: string) => ({
    PK: `USER#${follower}`,
    SK: `FOLLOWING#${followee}`
  }),

  follower: (followee: string, follower: string) => ({
    PK: `USER#${followee}`,
    SK: `FOLLOWER#${follower}`
  }),

  feed: (owner: string, timestamp: number, author: string) => ({
    PK: `USER#${owner}`,
    SK: `FEED#${timestamp}#${author}`
  })
} as const;

export const PartitionKeyPrefix = "USER#";

export const SortKeyPrefixes = {
  status: "STATUS#",
  following: "FOLLOWING#",
  follower: "FOLLOWER#",
  feed: "FEED#"
} as const;

export const SortKeyParsers = {
  feed: (sk: string) => {
    const match = /^FEED#(\d+)#([^#]+)$/.exec(sk);

    if (!match) {
      throw new Error("Invalid feed sort key");
    }

    return {
      timestamp: Number(match[1]),
      author: match[2]
    };
  },

  status: (sk: string) => {
    const match = /^STATUS#(\d+)$/.exec(sk);

    if (!match) {
      throw new Error("Invalid status sort key");
    }

    return {
      timestamp: Number(match[1])
    };
  }
} as const;
