const { execFileSync } = require('node:child_process');
const path = require('node:path');
// Exercise the real TypeScript cryptographic module without a test-only duplicate.
function execute(source) {
  return JSON.parse(
    execFileSync(process.execPath, ['--import', 'tsx', '-e', source], {
      cwd: path.resolve(__dirname, '..'),
      encoding: 'utf8',
    }),
  );
}
test('AES-GCM seals with unique nonce, round-trips and rejects modification', () => {
  const r = execute(
    "const {seal,unseal}=require('./packages/config/security.ts');const a=seal('0123456789abcdef'),b=seal('0123456789abcdef');let tamper=false;const x=Buffer.from(a,'base64url');x[15]^=1;try{unseal(x.toString('base64url'))}catch{tamper=true}console.log(JSON.stringify({different:a!==b,plain:unseal(a),tamper}));",
  );
  expect(r).toEqual({ different: true, plain: '0123456789abcdef', tamper: true });
});
test('media authorization binds signature, session and expiry', () => {
  const r = execute(
    "const {signMedia,verifyMedia}=require('./packages/config/security.ts');const t=signMedia('a',Date.now()+10000);console.log(JSON.stringify([verifyMedia(t,'a'),verifyMedia(t,'b'),verifyMedia(t+'x','a'),verifyMedia(signMedia('a',Date.now()-1),'a')]));",
  );
  expect(r).toEqual([true, false, false, false]);
});
test('entitlements use start/end/revocation; request does not grant access', () => {
  const r = execute(
    "const {entitlementActive,accessState}=require('./packages/config/security.ts');const e={startsAt:new Date(Date.now()-1000),expiresAt:new Date(Date.now()+1000),revokedAt:null};console.log(JSON.stringify([entitlementActive(e),entitlementActive({...e,revokedAt:new Date()}),entitlementActive({...e,expiresAt:new Date(Date.now()-1)}),entitlementActive({...e,startsAt:new Date(Date.now()+100)}),accessState(null,'APPROVED'),accessState(null,'PENDING')]));",
  );
  expect(r).toEqual([true, false, false, false, 'LOCKED', 'PENDING']);
});
