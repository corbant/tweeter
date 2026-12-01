import { StatusDAO } from "../dao/StatusDAO";
import { UserDAO } from "../dao/UserDAO";

const alias = process.env.SEED_USER_ALIAS?.trim();
if (!alias || alias.startsWith("@")) {
  throw new Error("Set SEED_USER_ALIAS to an existing raw alias without an @ prefix");
}

const statusDao = new StatusDAO();
const count = 12;
const timestamp = Date.now();

const seedStatuses = async () => {
  const user = await new UserDAO().getUser(alias);
  if (!user) {
    throw new Error(`User ${alias} does not exist`);
  }

  for (let index = 0; index < count; index++) {
    await statusDao.createStatus({
      alias,
      content: `Scrolling test status ${index + 1}`,
      timestamp: timestamp + index
    });
  }

  console.log(`Created ${count} scrolling test statuses for ${alias}`);
};

seedStatuses().catch((error: unknown) => {
  console.error("Failed to seed scrolling test statuses:", error);
  process.exitCode = 1;
});
