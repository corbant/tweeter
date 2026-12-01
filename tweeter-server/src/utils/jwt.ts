import { errors, jwtVerify, SignJWT } from "jose";
import { getParameter } from "@aws-lambda-powertools/parameters/ssm";
import { UnauthorizedError } from "../errors/UnauthorizedError";

const issuer = "tweeter-server";
const audience = "tweeter-web";
const JWT_SECRET_CACHE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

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
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer,
      audience
    });

    return payload.sub;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      throw new UnauthorizedError();
    }
    throw error;
  }
};

const getJwtSecret = async () => {
  if (!process.env.JWT_SECRET_PARAM) {
    throw new Error("JWT_SECRET is not configured");
  }
  const param = await getParameter(process.env.JWT_SECRET_PARAM, {
    maxAge: JWT_SECRET_CACHE_MAX_AGE_SECONDS,
    decrypt: true
  });
  if (!param) {
    throw new Error("Secret is missing");
  }
  const secret = new TextEncoder().encode(param);
  return secret;
};
