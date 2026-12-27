import { pool } from '@expensesd-platform/db';
import { Router } from 'express';

const router: Router = Router();

router.get('/', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.send({ status: 'ok', message: 'Database is healthy' });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(503).send({ status: 'error', message: 'Database is not healthy' });
  } 
});

export default router;
