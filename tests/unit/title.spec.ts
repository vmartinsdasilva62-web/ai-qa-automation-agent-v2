import { test, expect } from '@playwright/test';
import { normalizeTitle } from '../../src/demo/tasks.mjs';

test('UNIT-01 | trims whitespace', () => { expect(normalizeTitle('  Review API  ')).toBe('Review API'); });
test('UNIT-02 | accepts minimum length', () => { expect(normalizeTitle('abc')).toBe('abc'); });
test('UNIT-03 | accepts maximum length', () => { expect(normalizeTitle('a'.repeat(80))).toHaveLength(80); });
test('UNIT-04 | rejects empty input', () => { expect(() => normalizeTitle('   ')).toThrow('3 to 80'); });
test('UNIT-05 | rejects title below minimum', () => { expect(() => normalizeTitle('ab')).toThrow('3 to 80'); });
test('UNIT-06 | rejects title above maximum', () => { expect(() => normalizeTitle('a'.repeat(81))).toThrow('3 to 80'); });
test('UNIT-07 | rejects invalid type', () => { expect(() => normalizeTitle(123)).toThrow('must be a string'); });
