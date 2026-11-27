import { db } from "@/server/db";
import { resetDemo } from "./seed";

resetDemo().finally(() => db.$client.end());
