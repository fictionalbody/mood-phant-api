export const PASSWORD_CONFIG = {
  saltRounds: process.env.BCRYPT_SALT_ROUNDS
    ? +process.env.BCRYPT_SALT_ROUNDS
    : 5,
};
