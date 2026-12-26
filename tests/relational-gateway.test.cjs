'use strict';
const assert = require('node:assert/strict');
const Module = require('node:module');
const { createHash } = require('node:crypto');
const realLoad = Module._load;
const calls = [];
const tcb = {
  SYMBOL_CURRENT_ENV: Symbol('env'),
  parseContext: context => {
    if (!context || typeof context !== 'object') throw Error('invalid context');
    return context;
  },
  init: () => ({ rdb: () => ({ rpc: async (name, params) => {
    calls.push({ name, params });
    if (params.p_action === 'login') return { data: { ok: true, data: { nickname: '用户12' } }, error: null };
    return { data: { ok: true, data: null }, error: null };
  } }) })
};
Module._load = (id, ...args) => id === '@cloudbase/node-sdk' ? tcb : realLoad(id, ...args);
const { main } = require('../cloudfunctions/yangzhiGateway/index.js');
Module._load = realLoad;
const app = 'wxb966d5b1b6f43a01';
const owner = (id) => createHash('sha256').update(JSON.stringify(['owner',app,id])).digest('hex').slice(0,32);
const A = { environment: { WX_APPID: app, WX_OPENID: 'first' } };
const B = { environ: { WX_APPID: app, WX_OPENID: 'second' } };
(async () => {
  assert.equal((await main({ action:'login', OPENID:'evil' },A)).ok,true);
  assert.equal(calls.at(-1).params.p_owner,owner('first'));
  assert.equal((await main({ action:'login' },B)).ok,true);
  assert.equal(calls.at(-1).params.p_owner,owner('second'));
  const n=calls.length;
  assert.equal((await main({ action:'login', OPENID:'first', APPID:app }, {})).ok,false);
  assert.equal((await main({ action:'login' },{environment:{WX_APPID:'other',WX_OPENID:'first'}})).ok,false);
  assert.equal(calls.length,n);
  assert.equal((await main({ action:'saveProfile', nickname:' 小魏 ' },A)).ok,true);
  assert.equal(calls.at(-1).params.p_nickname,'小魏');
  assert.equal((await main({ action:'saveOrder', order:{ id:'abc',items:[{id:'d1',name:'菜',quantity:2}] } },A)).ok,true);
  const call=calls.at(-1);
  assert.equal(call.name,'yangzhi_gateway');
  assert.deepEqual(call.params.p_items,[{id:'d1',name:'菜',quantity:2,ingredients:[]}]);
  assert.equal((await main({ action:'saveOrder', order:{id:'abc',items:[{id:'d1',name:'菜',quantity:0}] } },A)).ok,false);
  assert.equal((await main({ action:'listOrders', cursor:'bad' },A)).ok,false);
  console.log('PASS: RPC contract, context-only identity, app isolation, validation');
})().catch(e=>{console.error(e);process.exitCode=1;});
