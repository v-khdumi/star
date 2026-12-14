async function catalogTransaction(pool, write) {
  const client = await pool.connect();
  let releaseError;
  try {
    await client.query('BEGIN');
    const result = await write(client);
    await client.query(result.body.success ? 'COMMIT' : 'ROLLBACK');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      releaseError = rollbackError;
      throw new AggregateError([error, rollbackError], 'Catalog write and rollback failed');
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

// Keep duplicate detection and MAX-based reference allocation in the same lock.
function lockCatalogCreation(client, catalog) {
  return client.query('SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))', ['star:catalog:create', catalog]);
}

module.exports = { catalogTransaction, lockCatalogCreation };
