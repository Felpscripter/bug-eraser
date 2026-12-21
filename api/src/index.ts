import { createApp } from "./app";
import { shouldUseMemory, type Store } from "./store";
import { MemoryStore } from "./store-memory";
import { MysqlStore } from "./store-mysql";

async function main(): Promise<void> {
  // No DB_HOST (local run / tests) -> in-memory store with the same seed.
  // DB_HOST=db in Docker -> real MySQL, tables created automatically.
  const store: Store = shouldUseMemory()
    ? new MemoryStore()
    : new MysqlStore();

  await store.init();

  const port = Number(process.env.PORT ?? 3333);
  const server = createApp(store).listen(port, () => {
    console.log(
      `Bug Eraser API listening on http://localhost:${port} (store: ${store.kind})`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down...`);
    server.close(() => {
      void store.close().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((error) => {
  console.error("Failed to start Bug Eraser API:", error);
  process.exit(1);
});
