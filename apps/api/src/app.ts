import { pool } from '@expensesd-platform/db';
import { Router } from 'express';

const router: Router = Router();

router.get('/', async (req, res) => {
  await pool.query('SELECT 1', (err) => {
    if (err) {
      console.error('Database health check failed:', err.message);
      res
        .status(503)
        .send({
          status: 'error',
          message: 'Unexpected error during health check',
        });
    } else {
      res.send({ status: 'ok', message: 'Database is healthy' });
    }
  });
});

export default router;
