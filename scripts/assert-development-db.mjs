// Development database commands also run outside Next.js. Load local settings
// without overriding the environment provided by CI or Railway.
try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const databaseHost = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL).hostname : "";

if (
  process.env.NODE_ENV === "production" ||
  process.env.RAILWAY_PROJECT_ID ||
  process.env.RAILWAY_ENVIRONMENT_ID ||
  databaseHost.endsWith(".railway.internal") ||
  databaseHost.endsWith(".proxy.rlwy.net")
) {
  throw new Error("Development database commands are disabled in production and on Railway. Use npm run db:deploy.");
}
