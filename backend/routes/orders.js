const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const pool = new Pool();

if (!process.env.PGHOST) {
  console.warn('Postgres env vars not set, orders endpoints will fail until configured.');
}

// Create order: POST /api/orders
// Body example:
// {
//   "user_id": "uuid",
//   "items": [{"product_id":"...", "quantity":2, "price": 12.99}],
//   "total": 25.98
// }
router.post('/', async (req, res) => {
  const client = await pool.connect();
  try {
    const { user_id, items, total } = req.body;
    if (!user_id || !items || !Array.isArray(items)) return res.status(400).json({ error: 'Invalid payload' });

    await client.query('BEGIN');

    const orderRes = await client.query(
      `INSERT INTO orders(user_id, total, created_at) VALUES($1, $2, NOW()) RETURNING id`,
      [user_id, total]
    );
    const orderId = orderRes.rows[0].id;

    const itemPromises = items.map(it => {
      return client.query(
        `INSERT INTO order_items(order_id, product_id, quantity, price) VALUES($1,$2,$3,$4)`,
        [orderId, it.product_id, it.quantity, it.price]
      );
    });
    await Promise.all(itemPromises);

    await client.query('COMMIT');
    res.status(201).json({ order_id: orderId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  } finally {
    client.release();
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const orderId = req.params.id;
    const orderRes = await client.query('SELECT * FROM orders WHERE id=$1', [orderId]);
    if (orderRes.rowCount === 0) return res.status(404).json({ error: 'Order not found' });

    const itemsRes = await client.query('SELECT * FROM order_items WHERE order_id=$1', [orderId]);
    res.json({ order: orderRes.rows[0], items: itemsRes.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch order' });
  } finally {
    client.release();
  }
});

module.exports = router;
