import { mkdirSync } from "node:fs";
import { app } from "./app.js";
import { env } from "./common/env.js";

mkdirSync(env.UPLOAD_DIR, { recursive: true });

app.listen(env.PORT, (err) => {
  if (err) {
    console.error(`Không mở được cổng ${env.PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`Server chạy tại http://localhost:${env.PORT}`);
});
