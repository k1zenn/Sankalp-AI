import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEmail, validateName, validatePassword } from '../src/utils/validators.js';

test('validateEmail handles empty, malformed, and valid addresses', () => {
  assert.equal(validateEmail(''), 'Email is required');
  assert.equal(validateEmail('not-an-email'), 'Please enter a valid email address');
  assert.equal(validateEmail('user@domain'), 'Please enter a valid email address');
  assert.equal(validateEmail('demo@sankalp.app'), null);
});

test('validatePassword enforces length and character classes', () => {
  assert.equal(validatePassword(''), 'Password is required');
  assert.equal(validatePassword('Ab1'), 'Password must be at least 8 characters');
  assert.equal(validatePassword('lowercase1'), 'Password must contain an uppercase letter');
  assert.equal(validatePassword('UPPERCASE1'), 'Password must contain a lowercase letter');
  assert.equal(validatePassword('NoDigitsHere'), 'Password must contain a number');
  assert.equal(validatePassword('ValidPass123'), null);
});

test('validateName accepts empty/short names and rejects over-limit names', () => {
  assert.equal(validateName(''), null);
  assert.equal(validateName('Aarav'), null);
  assert.equal(validateName('a'.repeat(255)), null);
  assert.equal(validateName('a'.repeat(256)), 'Name must be less than 255 characters');
});
