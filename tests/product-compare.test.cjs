const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const filename = require('node:path').join(__dirname, '../src/pages/compare/comparison.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const { rankProducts } = mod.exports;
const { createHandler } = require('../cloudfunctions/yangzhiProductCompare/handler.js');
const p = (id, price, quantity, unit, group = '酸奶') => ({ id, name:id, group, price, quantity, unit, evidence:'', notes:'' });
const tie = rankProducts([p('A','8','800','g'), p('B','10','1','kg')]);
assert.deepEqual(tie.groups[0].winnerIds,['A','B']);
assert.equal(tie.groups[0].products[0].unitPrice,1);
const result = rankProducts([p('A','8','800','g'),p('B','11','1','kg'),p('C','9','1','L'),p('D','10','4','个'),p('E','','400','g'),p('F','9','400','g','面包')]);
assert.deepEqual(result.groups[0].winnerIds,['A']);
assert.equal(result.groups.length,4);
assert.deepEqual(result.incomplete,['E']);
const env = {PRODUCT_AI_ENABLED:'true',PRODUCT_AI_APPID:'test-app',PRODUCT_AI_URL:'https://example.com/v1/chat/completions',PRODUCT_AI_MODEL:'vision',PRODUCT_AI_API_KEY:'test-secret',PRODUCT_AI_TOKEN_PARAM:'max_completion_tokens'};
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4aAAAAAASUVORK5CYII=';
let calls=0;
const identity = {getWXContext:()=>({APPID:'test-app',OPENID:'test-user'})};
const transport = async ({url, key, body}) => {
  calls++;
  assert.equal(url.hostname,'example.com');
  assert.equal(key,'test-secret');
  assert.equal(body.model,'vision');
  assert.equal(body.max_completion_tokens,2400);
  assert.equal(body.messages[1].content[1].image_url.url,'data:image/png;base64,'+png);
  return {choices:[{message:{content:JSON.stringify({products:[{name:'酸奶',group:'酸奶',currency:'CNY',price:8,quantity:800,unit:'g',evidence:'测试',notes:'',extra:'do not return'},{name:'B',currency:'unknown',price:10}]})}}]};
};
(async()=>{
  const event={action:'analyze',images:[png]};
  const good=await createHandler(identity,env,transport)(event);
  assert.equal(good.ok,true);
  assert.equal(good.data[0].price,8);
  assert.equal(good.data[0].extra,undefined);
  assert.equal(good.data[1].price,null);
  const rejects = [
    [identity,{...env,PRODUCT_AI_ENABLED:'false'},event],
    [identity,{...env,PRODUCT_AI_URL:'http://example.com'},event],
    [identity,{...env,PRODUCT_AI_TOKEN_PARAM:'bad'},event],
    [{getWXContext:()=>({APPID:'other',OPENID:'x'})},env,event],
    [{getWXContext:()=>({APPID:'test-app'})},env,event],
    [identity,env,{...event,images:[]}],
    [identity,env,{...event,images:[png,png,png,png,png]}],
    [identity,env,{...event,images:['bad']}],
    [identity,env,{...event,images:['A'.repeat(160004)]}]
  ];
  for(const [id,cfg,ev] of rejects) assert.equal((await createHandler(id,cfg,transport)(ev)).ok,false);
  assert.equal(calls,1);
  assert.equal((await createHandler(identity,env,async()=>({choices:[{message:{content:'invalid'}}]}))(event)).ok,false);
  console.log('PASS: ranking, units, gateway payload, validation, disabled/untrusted callers, invalid responses; no live call');
})().catch(error=>{console.error(error);process.exitCode=1;});
