#!/usr/bin/env tsx
// @nx-target-name: serve
import { pool } from '@expensesd-platform/db';
import express from 'express';
import HealthRouter from './app';
import { errorHandler } from './middleware/error-handler';
import { authRoutes } from './modules';

const host = process.env.HOST ?? 'localhost';
const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const app = express();

app.use(express.json());

app.use('/health', HealthRouter);
app.use('/auth', authRoutes);

app.get('/', (req, res) => {
  res.send({ message: 'Hello API' });
});

app.use(errorHandler);

const server = app.listen(port, host, async (error?: Error) => {
  if (error) {
    throw error;
  }
  console.log(`[ ready ] http://${host}:${port}`);
  // Set when Nx waits for this server to be ready
  if (process.env.NX_READY_SIGNAL_SOCKET) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(server);
    } catch {
      // @nx/js isn't installed
    }
  }
});

process.on('SIGTERM', () => {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});
