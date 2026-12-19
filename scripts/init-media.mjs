import nextEnv from "@next/env";
import { initializeMediaStorage } from "../lib/media-storage.ts";

nextEnv.loadEnvConfig(process.cwd(), false);
await initializeMediaStorage();
