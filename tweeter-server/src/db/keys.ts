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

export const KeyPrefixes = {
  status: "STATUS#",
  following: "FOLLOWING#",
  follower: "FOLLOWER#",
  feed: "FEED#"
} as const;
