process.loadEnvFile();

const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
databaseUrl.pathname = "/circle_e2e";

export const adminAccount = { email: "admin@circle.test", password: "e2e-admin-password" };
export const sellerPassword = "e2e-seller-password";

export const testEnv = {
  DATABASE_URL: databaseUrl.href,
  ADMIN_EMAIL: adminAccount.email,
  ADMIN_PASSWORD: adminAccount.password,
  SEED_SELLER_PASSWORD: sellerPassword,
  CRON_SECRET: "e2e-cron-secret",
};
