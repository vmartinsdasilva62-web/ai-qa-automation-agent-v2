import { test, expect } from '@playwright/test';
import { totalWithDiscount } from '../../src/discount.mjs';
test('CUSTOM-UNIT-01 | apply ten percent discount', () => {
  expect(totalWithDiscount(100, 10)).toBe(90);
});
