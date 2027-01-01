// routes/data.js
// DELETE /api/data — permanently removes all imported connections
// AND all dependent tables (message_drafts, sent_messages, etc.) via CASCADE.
const router = require('express').Router();
const db = require('../db');

router.delete('/', async (req, res) => {
  try {
    /* 1. Count connections before deleting */
    const c = await db.query('SELECT count(*)::int AS n FROM connections');
    const before = c.rows[0].n;

    /* 2. Discover all tables with a foreign key pointing to connections,
          so we can log exactly what's being cleared. */
    let dependent = [];
    try {
      const fk = await db.query(`
        SELECT DISTINCT tc.table_name
          FROM information_schema.table_constraints tc
          JOIN information_schema.constraint_column_usage ccu
            ON ccu.constraint_name = tc.constraint_name
           AND ccu.table_schema = tc.table_schema
         WHERE tc.constraint_type = 'FOREIGN KEY'
           AND ccu.table_name = 'connections'
           AND tc.table_name <> 'connections'
         ORDER BY tc.table_name
      `);
      dependent = fk.rows.map(r => r.table_name).filter(Boolean);
    } catch (fkErr) {
      console.warn('[data/delete] could not list dependent tables:', fkErr.message);
    }

    /* 3. Truncate connections + every FK-dependent table in a single atomic
          statement. CASCADE handles anything we didn't explicitly list.
          RESTART IDENTITY resets id sequences so the next import starts at 1. */
    const allTables = [...new Set([...dependent, 'connections'])];
    const quoted = allTables.map(t => `"${t.replace(/"/g, '""')}"`).join(', ');
    console.log('[data/delete] truncating:', allTables.join(', '));

    await db.query(`TRUNCATE TABLE ${quoted} RESTART IDENTITY CASCADE`);

    console.log(`[data/delete] deleted ${before} connections and cleared ${dependent.length} dependent table(s): ${dependent.join(', ') || '(none)'}`);
    res.json({
      deleted: before,
      cleared: true,
      tables: allTables,
      deletedDependent: dependent,
    });
  } catch (e) {
    console.error('[DELETE /api/data] error:', e);

    /* Friendly fallback if something exotic still blocks it */
    const isFkError = /foreign key/i.test(e.message || '') || e.code === '0A000';
    res.status(500).json({
      error: e.message || 'Could not delete data.',
      hint: isFkError
        ? 'Run this manually in psql: TRUNCATE TABLE connections RESTART IDENTITY CASCADE;'
        : undefined,
    });
  }
});

module.exports = router;