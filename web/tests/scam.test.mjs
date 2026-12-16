import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const env = { window: {}, URL, fetch() { throw Error('No network allowed'); } };
for (const name of ['opportunities.js', 'agents/scam.js']) {
  runInNewContext(readFileSync(new URL('../' + name, import.meta.url), 'utf8'), env);
}
const check = (text, ur = false) => JSON.parse(JSON.stringify(env.screenScholarship(text, env.window.opportunities, ur)));

test('Unknown cannot imply safety', () => {
  for (const text of ['', 'Scholarship programme', 'https://WWW.HEC.GOV.PK/', 'https://www.usefp.org/', 'https://www.daad.de/']) {
    const r = check(text);
    assert.equal(r.level, 'unknown', text);
    assert.match(r.advice, /cannot verify/);
    assert.ok(r.hosts.every(h => h.known));
  }
});

test('Lookalike domains and free webmail impersonation trigger high risk', () => {
  for (const text of [
    'https://hec.gov.pk.fake.example/apply',
    'www.unicef.org.evil.test',
    'https://unicef-jobs.example',
    'https://evilhec.gov.pk',
    'HEC scholarship offer! Reply to hecscholarship2026@gmail.com',
  ]) {
    const r = check(text);
    assert.equal(r.level, 'high', text);
    assert.ok(r.providers.length > 0);
  }
});

test('Credential URLs redact userinfo and warn', () => {
  const msg = 'https://www.hec.gov.pk:MYsecret@some.example/myname?password=secret123#otp-654321';
  const r = check(msg);
  assert.deepEqual(r.hosts, [{ host: 'some.example', known: false }]);
  assert.equal(r.level, 'high');
  assert.doesNotMatch(JSON.stringify(r), /MYsecret|myname|secret123|654321|www.hec.gov.pk/);
});

test('Shorteners, external hosts, HTTP, and unrealistic promises need review', () => {
  for (const text of [
    'https://bit.ly/abc',
    'https://apply.example/form',
    'http://www.hec.gov.pk',
    'Congratulations you won a free laptop and scholarship!',
    'Hurry, today only!',
  ]) {
    assert.equal(check(text).level, 'review', text);
  }
});

test('English and Roman Urdu payment requests, guarantees, and OTPs trigger high risk', () => {
  for (const text of [
    'Transfer a processing fee through JazzCash',
    'Your scholarship is guaranteed',
    'Apna OTP share karo',
    'Pehle 1000 rupay EasyPaisa par bhejein',
    'Wazifa pakka hai',
    'Send your bank details by WhatsApp',
  ]) {
    assert.equal(check(text).level, 'high', text);
  }
  const r = check('HEC scholarship pakki hai. Abhi JazzCash par 2000 bhejo! OTP 105222 share karo', true);
  assert.ok(r.providers.includes('hec-need'));
  assert.ok(r.signals.length >= 3);
  assert.match(r.advice, /tasdeeq/);
});

test('Cautionary statements do not trigger false high risk', () => {
  for (const text of [
    'Never share your OTP or password.',
    'No processing fee is required. Selection is not guaranteed.',
    'OTP kisi ko mat batana.',
    'Students receive their stipend by bank transfer.',
  ]) {
    assert.equal(check(text).level, 'unknown', text);
  }
});
