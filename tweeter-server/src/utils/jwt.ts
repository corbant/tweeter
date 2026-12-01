import { jwtVerify, SignJWT } from "jose";
import { getParameter } from "@aws-lambda-powertools/parameters/ssm";

const issuer = "tweeter-server";
const audience = "tweeter-web";

export const createToken = async (userId: string) => {
  const secret = await getJwtSecret();
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime("1h")
    .sign(secret);
};

export const verifyToken = async (token: string) => {
  const secret = await getJwtSecret();
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ["HS256"],
    issuer,
    audience
  });

  return payload.sub;
};

const getJwtSecret = async () => {
  if (!process.env.JWT_SECRET_PARAM) {
    throw new Error("JWT_SECRET is not configured");
  }
  const param = await getParameter(process.env.JWT_SECRET_PARAM);
  if (!param) {
    throw new Error("Secret is missing");
  }
  const secret = new TextEncoder().encode(param);
  return secret;
};
