import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite')
const pg = new PGlite()
const migration = await readFile(new URL('../database/001_relational.sql', import.meta.url), 'utf8')
const a = 'a'.repeat(32), b = 'b'.repeat(32), h = 'c'.repeat(32)
const o = 'd'.repeat(32), o2 = 'e'.repeat(32)
const items = [
  { id: 'dish-1', name: '番茄炒蛋', quantity: 2, ingredients: [{ name: '鸡蛋', quantity: 2, unit: '个' }, { name: '番茄', quantity: 150, unit: 'g' }] },
  { id: 'custom', name: '自定义菜', quantity: 1, ingredients: [] }
]
async function rpc(action, owner, nickname = null, orderId = null, clientId = null, hash = null, orderItems = null, cursor = '') {
  const result = await pg.query('select public.yangzhi_gateway($1,$2,$3,$4,$5,$6,$7::jsonb,$8) as body',
    [action, owner, nickname, orderId, clientId, hash, orderItems === null ? null : JSON.stringify(orderItems), cursor])
  return result.rows[0].body
}
try {
  await pg.exec('create role anon; create role authenticated; create role service_role BYPASSRLS;')
  await pg.exec(migration)
  await pg.exec(migration) // safe repeat
  await pg.exec('set role service_role')
  assert.equal((await rpc('saveOrder', a, null, o, 'order-a', h, items)).ok, false)
  assert.deepEqual(await rpc('login', a), { ok: true, data: { nickname: '用户AAAAAAAA' } })
  assert.equal((await rpc('saveProfile', a, '重阳')).ok, true)
  assert.equal((await rpc('saveProfile', b, '另一个人')).ok, true)
  assert.equal((await rpc('login', a)).data.nickname, '重阳')
  const c = '9'.repeat(32)
  assert.equal((await rpc('login', c)).data.nickname,'用户99999999')
  assert.equal((await rpc('saveOrder', c, null, '8'.repeat(32), 'default-nickname-order', h, items)).ok,true)
  assert.equal((await rpc('listOrders', c)).data.orders[0].nickname,'用户99999999')
  assert.equal((await rpc('saveOrder', a, null, o, 'order-a', h, items)).ok, true)
  assert.equal((await rpc('saveOrder', a, null, o, 'order-a', h, items)).ok, true)
  assert.equal((await rpc('saveOrder', a, null, o, 'order-a', 'f'.repeat(32), items)).ok, false)
  const page = (await rpc('listOrders', a)).data
  assert.equal(page.orders.length, 1)
  assert.deepEqual(page.orders[0].items, items)
  assert.equal(page.orders[0].nickname, '重阳')
  assert.match(page.orders[0].createdAt, /^\d{4}-\d\d-\d\dT.*Z$/)
  assert.deepEqual((await rpc('listOrders', b)).data.orders, [])
  assert.equal((await rpc('saveOrder', b, null, o2, 'order-a', h, items)).ok, true)
  assert.equal((await rpc('listOrders', b)).data.orders.length, 1)
  const invalid = [{ id: 'bad', name: '坏数据', quantity: 1, ingredients: [{ name: 'x', quantity: -1, unit: 'g' }] }]
  await assert.rejects(() => rpc('saveOrder', a, null, '1'.repeat(32), 'bad', h, invalid))
  assert.equal((await rpc('listOrders', a)).data.orders.length, 1, 'failed ingredient insert rolls transaction back')
  for(let i=0;i<51;i++) {
    assert.equal((await rpc('saveOrder', a, null, (100+i).toString(16).padStart(32,'0'), 'page-'+i, h, items)).ok,true)
  }
  const first = (await rpc('listOrders', a)).data
  const second = (await rpc('listOrders', a, null,null,null,null,null,first.cursor)).data
  assert.equal(first.orders.length,50)
  assert.equal(second.orders.length,2)
  assert.equal(second.cursor,'')
  assert.equal(new Set([...first.orders,...second.orders].map(x=>x.id)).size,52)
  for (const role of ['anon','authenticated']) {
    await pg.exec('reset role; set role '+role)
    await assert.rejects(() => pg.query('select * from public.users'))
    await assert.rejects(() => pg.query('select * from public.orders'))
    await assert.rejects(() => rpc('listOrders', a))
    await assert.rejects(() => rpc('saveProfile', a, '恶意修改'))
  }
  console.log('PASS: relational migration, repeat, login, user isolation, idempotency, rollback, pagination and roles')
} finally { await pg.close() }
