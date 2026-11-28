import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCoupon } from '../lib/coupons.js';

function createCouponDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  return {
    collection(name) {
      if (name !== 'coupons') throw new Error(`Unexpected collection: ${name}`);
      return {
        where(field, _op, value) {
          return {
            limit() {
              return {
                async get() {
                  const matched = [];
                  for (const [id, data] of store.entries()) {
                    if (data[field] === value) {
                      matched.push({ id, data: () => data, ref: { update: async (u) => store.set(id, { ...data, ...u }) } });
                    }
                  }
                  return { empty: matched.length === 0, docs: matched };
                },
              };
            },
          };
        },
      };
    },
  };
}

test('10% coupon resolves case-insensitively and calculates exact 10% discount', async () => {
  const db = createCouponDb({
    c1: {
      code: 'SAVE10-TEST',
      type: 'organic_retention',
      discount_percent: 10,
      active: true,
      max_uses: 1,
      usage_count: 0,
      expires_at: new Date(Date.now() + 600000),
    },
  });

  const result = await resolveCoupon('  save10-test ', { db, templateId: 'proposal', orderAmountPaise: 19900 });
  assert.equal(result.valid, true);
  assert.equal(result.percent, 10);

  const baseAmount = 19900;
  const amount = Math.max(100, Math.round(baseAmount * (1 - result.percent / 100)));
  const discountAmount = baseAmount - amount;
  assert.equal(amount, 17910);
  assert.equal(discountAmount, 1990);
});

test('Template-scoped coupon rejects mismatched template', async () => {
  const db = createCouponDb({
    c2: {
      code: 'BDAY10',
      discount_percent: 10,
      active: true,
      applicable_template_ids: ['birthday'],
    },
  });

  const denied = await resolveCoupon('BDAY10', { db, templateId: 'proposal', orderAmountPaise: 19900 });
  assert.equal(denied.valid, false);

  const allowed = await resolveCoupon('BDAY10', { db, templateId: 'birthday', orderAmountPaise: 19900 });
  assert.equal(allowed.valid, true);
  assert.equal(allowed.percent, 10);
});
