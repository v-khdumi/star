const assert = require('node:assert/strict');
const { test } = require('node:test');
const { catalogTransaction, lockCatalogCreation } = require('./catalogTransaction');

function fixture() {
  const statements = [];
  const releases = [];
  const client = {
    async query(sql, params) { statements.push([sql, params]); },
    release(error) { releases.push(error); }
  };
  return { pool: { connect: async () => client }, client, statements, releases };
}

test('locks creation before writing and commits on the same connection', async () => {
  const { pool, statements, releases } = fixture();
  const created = { status: 201, body: { success: true } };
  assert.equal(await catalogTransaction(pool, async client => {
    await lockCatalogCreation(client, 'works');
    await client.query('INSERT work and authors');
    return created;
  }), created);
  assert.deepEqual(statements.map(([sql]) => sql), [
    'BEGIN', 'SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))', 'INSERT work and authors', 'COMMIT'
  ]);
  assert.deepEqual(statements[1][1], ['star:catalog:create', 'works']);
  assert.deepEqual(releases, [undefined]);
});

test('rolls back both rejected requests and failed author writes', async () => {
  const error = new Error('author write failed');
  for (const throws of [false, true]) {
    const { pool, statements, releases } = fixture();
    const response = { status: 409, body: { success: false } };
    const write = catalogTransaction(pool, async client => {
      await client.query('INSERT work');
      if (throws) throw error;
      return response;
    });
    if (throws) await assert.rejects(write, error);
    else assert.equal(await write, response);
    assert.deepEqual(statements.map(([sql]) => sql), ['BEGIN', 'INSERT work', 'ROLLBACK']);
    assert.equal(releases.length, 1);
  }
});

test('discards the connection if rollback fails', async () => {
  const { client, pool, releases } = fixture();
  const error = new Error('author write failed');
  const rollbackError = new Error('connection lost');
  client.query = async (sql) => {
    if (sql === 'ROLLBACK') throw rollbackError;
  };
  await assert.rejects(catalogTransaction(pool, async () => { throw error; }),
    aggregate => aggregate instanceof AggregateError &&
      aggregate.errors[0] === error && aggregate.errors[1] === rollbackError);
  assert.deepEqual(releases, [rollbackError]);
});
