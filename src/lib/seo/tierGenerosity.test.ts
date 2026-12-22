import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTierGenerosity,
  rollupCollectionGenerosity,
  collectionTrialWording,
  formatGenerosityLabel,
  getStudentTierBadge,
} from './tierGenerosity.ts';
import { loadOffersFromDisk } from '../data/nodeLoader.ts';
import { CATALOG_VERIFIED_OFFERS } from './catalogStats.ts';

function offer(overrides: Record<string, unknown> = {}): any {
  const base = {
    classification: {
      pricing_model: 'free_tier' as const,
    },
    access: {
      free_limits: [{ name: 'Requests', value: '60 rpm', period: '' }],
      requirements: {
        card_required: 'not_required' as const,
        payment_method_notes: null,
      },
      restrictions: [],
      validity: {
        type: 'ongoing' as const,
        duration: null,
        end_date: null,
      },
    },
    eligibility: { conditions: null },
    verification: { status: 'verified' as const },
  };
  return { ...base, ...overrides };
}

test('classifyTierGenerosity: Generous requires ongoing + no-card + quota + no blocker', () => {
  const v = classifyTierGenerosity(offer());
  assert.equal(v.label, 'Generous');
  assert.equal(v.card, 'not_required');
  assert.equal(v.hasQuota, true);
  assert.equal(v.blockers.length, 0);
});

test('classifyTierGenerosity: card required => Moderate (permanently free, ongoing)', () => {
  const v = classifyTierGenerosity(
    offer({
      access: {
        ...offer().access,
        requirements: { card_required: 'required', payment_method_notes: null },
      },
    }),
  );
  assert.equal(v.label, 'Moderate');
  assert.ok(v.blockers.includes('credit card required'));
});

test('classifyTierGenerosity: trial period => Limited (documented limit)', () => {
  const v = classifyTierGenerosity(
    offer({
      access: {
        ...offer().access,
        validity: { type: 'trial_period', duration: '14 days', end_date: '2027-01-01' },
      },
    }),
  );
  assert.equal(v.label, 'Limited');
  assert.ok(v.blockers.includes('time-limited trial'));
});

test('classifyTierGenerosity: unknown card rule + ongoing + quota => Moderate', () => {
  const v = classifyTierGenerosity(
    offer({
      access: {
        ...offer().access,
        requirements: { card_required: 'unknown', payment_method_notes: null },
      },
    }),
  );
  assert.equal(v.label, 'Moderate');
  assert.ok(v.blockers.includes('card rule not stated'));
});

test('classifyTierGenerosity: freemium with no limits => Unknown', () => {
  const v = classifyTierGenerosity(
    offer({
      classification: { pricing_model: 'freemium' as const },
      access: { ...offer().access, free_limits: [] },
    }),
  );
  assert.equal(v.label, 'Unknown');
});

test('formatGenerosityLabel maps each tier', () => {
  assert.equal(formatGenerosityLabel('Generous'), 'Generous free tier');
  assert.equal(formatGenerosityLabel('Moderate'), 'Moderate free tier');
  assert.equal(formatGenerosityLabel('Limited'), 'Limited free tier');
  assert.equal(formatGenerosityLabel('Unknown'), 'Free tier');
});

test('rollupCollectionGenerosity counts tiers and cards dynamically', () => {
  const offers = [
    offer(), // Generous, no card
    offer({
      access: { ...offer().access, requirements: { card_required: 'required', payment_method_notes: null } },
    }), // Moderate, card required
    offer({
      access: { ...offer().access, validity: { type: 'trial_period', duration: '14d', end_date: '2027-01-01' } },
    }), // Limited (trial), no card
  ];
  const r = rollupCollectionGenerosity(offers);
  assert.equal(r.total, 3);
  assert.equal(r.generous, 1);
  assert.equal(r.moderate, 1);
  assert.equal(r.limited, 1);
  assert.equal(r.unknown, 0);
  assert.equal(r.noCard, 2);
  assert.equal(r.cardRequired, 1);
  assert.equal(r.cardUnknown, 0);
  assert.equal(r.hasTrial, true);
});

test('collectionTrialWording never claims zero trial bait when trials exist', () => {
  const withTrial = rollupCollectionGenerosity([
    offer(),
    offer({
      access: { ...offer().access, validity: { type: 'trial_period', duration: '14d', end_date: '2027-01-01' } },
    }),
  ]);
  const wording = collectionTrialWording(withTrial);
  assert.ok(wording.includes('time-limited trials'), `Expected trial mention, got: ${wording}`);
  assert.ok(!wording.includes('zero trial bait'), `Should not claim zero trial bait: ${wording}`);

  const noTrial = rollupCollectionGenerosity([offer()]);
  const clean = collectionTrialWording(noTrial);
  assert.ok(clean.includes('all entries are ongoing free tiers'), `Got: ${clean}`);
});

// Phase 5 invariant: tier labels partition the verified catalog exactly, and
// every Generous verdict satisfies the strict structured-field rule.
test('catalog invariant: generosity tiers sum to CATALOG_VERIFIED_OFFERS and Generous is strict', () => {
  const offers = loadOffersFromDisk(process.cwd());
  const verified = offers.filter((o) => o.verification.status === 'verified');
  assert.equal(verified.length, CATALOG_VERIFIED_OFFERS);

  const rollup = rollupCollectionGenerosity(verified);
  const tierSum = rollup.generous + rollup.moderate + rollup.limited + rollup.unknown;
  assert.equal(tierSum, CATALOG_VERIFIED_OFFERS, `tier sum ${tierSum} != verified ${CATALOG_VERIFIED_OFFERS}`);

  for (const o of verified) {
    const verdict = classifyTierGenerosity(o);
    if (verdict.label !== 'Generous') continue;
    assert.equal(verdict.card, 'not_required', `Generous ${o.identity.slug} must need no card`);
    assert.equal(verdict.hasQuota, true, `Generous ${o.identity.slug} must publish a quota`);
    assert.ok(
      verdict.validity === 'ongoing' ||
        (verdict.validity === 'credit_based' && !o.access.end_date),
      `Generous ${o.identity.slug} must be ongoing (or credit_based without end date), got ${verdict.validity}`,
    );
    assert.deepEqual(verdict.blockers, [], `Generous ${o.identity.slug} must have no blockers`);
  }
});

test('getStudentTierBadge: free_credits/student_exclusive/credit-based exclusive => Student Credits', () => {
  assert.equal(getStudentTierBadge(offer({ classification: { pricing_model: 'free_credits' } })), 'Student Credits');
  assert.equal(getStudentTierBadge(offer({ classification: { pricing_model: 'student_exclusive' } })), 'Student Credits');
  assert.equal(
    getStudentTierBadge(
      offer({
        eligibility: { student_access: 'exclusive', conditions: null },
        access: { ...offer().access, validity: { type: 'credit_based', duration: null, end_date: null } },
      }),
    ),
    'Student Credits',
  );
});

test('getStudentTierBadge: free_tier/completely_free/open_source/freemium => Free Plan', () => {
  for (const pricing_model of ['free_tier', 'completely_free', 'open_source', 'freemium'] as const) {
    assert.equal(getStudentTierBadge(offer({ classification: { pricing_model } })), 'Free Plan');
  }
});
