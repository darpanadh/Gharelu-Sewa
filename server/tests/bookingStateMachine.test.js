const {
  STATUSES,
  canTransition,
  getAvailableTransitions,
  isTerminal,
} = require('../src/logic/bookingStateMachine');

describe('Booking State Machine', () => {
  // ─────────────────────────────────────────────────────
  // canTransition — Valid transitions
  // ─────────────────────────────────────────────────────
  describe('canTransition — valid transitions', () => {
    const validCases = [
      // REQUESTED
      { from: 'REQUESTED', to: 'PROFESSIONAL_ASSIGNED', role: 'ADMIN' },
      { from: 'REQUESTED', to: 'PROFESSIONAL_ASSIGNED', role: 'SYSTEM' },
      { from: 'REQUESTED', to: 'CANCELLED', role: 'CUSTOMER' },
      { from: 'REQUESTED', to: 'CANCELLED', role: 'ADMIN' },

      // PROFESSIONAL_ASSIGNED
      { from: 'PROFESSIONAL_ASSIGNED', to: 'ACCEPTED', role: 'PROFESSIONAL' },
      { from: 'PROFESSIONAL_ASSIGNED', to: 'DECLINED', role: 'PROFESSIONAL' },
      { from: 'PROFESSIONAL_ASSIGNED', to: 'CANCELLED', role: 'CUSTOMER' },
      { from: 'PROFESSIONAL_ASSIGNED', to: 'CANCELLED', role: 'ADMIN' },

      // ACCEPTED
      { from: 'ACCEPTED', to: 'IN_PROGRESS', role: 'PROFESSIONAL' },
      { from: 'ACCEPTED', to: 'CANCELLED', role: 'CUSTOMER' },
      { from: 'ACCEPTED', to: 'CANCELLED', role: 'ADMIN' },

      // DECLINED
      { from: 'DECLINED', to: 'RE_MATCHING', role: 'ADMIN' },
      { from: 'DECLINED', to: 'RE_MATCHING', role: 'SYSTEM' },
      { from: 'DECLINED', to: 'CANCELLED', role: 'CUSTOMER' },

      // RE_MATCHING
      { from: 'RE_MATCHING', to: 'PROFESSIONAL_ASSIGNED', role: 'ADMIN' },
      { from: 'RE_MATCHING', to: 'PROFESSIONAL_ASSIGNED', role: 'SYSTEM' },
      { from: 'RE_MATCHING', to: 'CANCELLED', role: 'ADMIN' },

      // IN_PROGRESS
      { from: 'IN_PROGRESS', to: 'COMPLETED', role: 'PROFESSIONAL' },
      { from: 'IN_PROGRESS', to: 'CANCELLED', role: 'ADMIN' },

      // COMPLETED
      { from: 'COMPLETED', to: 'PAID', role: 'SYSTEM' },
      { from: 'COMPLETED', to: 'PAID', role: 'ADMIN' },

      // PAID
      { from: 'PAID', to: 'CLOSED', role: 'SYSTEM' },
      { from: 'PAID', to: 'CLOSED', role: 'ADMIN' },
    ];

    test.each(validCases)(
      '$role can transition $from → $to',
      ({ from, to, role }) => {
        const result = canTransition(from, to, role);
        expect(result).toEqual({ valid: true });
      }
    );
  });

  // ─────────────────────────────────────────────────────
  // canTransition — Invalid transitions
  // ─────────────────────────────────────────────────────
  describe('canTransition — invalid transitions', () => {
    test('unknown fromStatus returns invalid', () => {
      const result = canTransition('UNKNOWN', 'REQUESTED', 'ADMIN');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Unknown current status');
    });

    test('unknown toStatus returns invalid', () => {
      const result = canTransition('REQUESTED', 'UNKNOWN', 'ADMIN');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Unknown target status');
    });

    test('CANCELLED is terminal — no transitions allowed', () => {
      const result = canTransition('CANCELLED', 'REQUESTED', 'ADMIN');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('terminal state');
    });

    test('CLOSED is terminal — no transitions allowed', () => {
      const result = canTransition('CLOSED', 'PAID', 'ADMIN');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('terminal state');
    });

    test('cannot skip steps: REQUESTED → IN_PROGRESS', () => {
      const result = canTransition('REQUESTED', 'IN_PROGRESS', 'PROFESSIONAL');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Cannot transition');
    });

    test('cannot go backwards: COMPLETED → IN_PROGRESS', () => {
      const result = canTransition('COMPLETED', 'IN_PROGRESS', 'PROFESSIONAL');
      expect(result.valid).toBe(false);
    });

    test('CUSTOMER cannot assign professional', () => {
      const result = canTransition('REQUESTED', 'PROFESSIONAL_ASSIGNED', 'CUSTOMER');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('not allowed');
    });

    test('PROFESSIONAL cannot cancel IN_PROGRESS booking', () => {
      const result = canTransition('IN_PROGRESS', 'CANCELLED', 'PROFESSIONAL');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('not allowed');
    });

    test('CUSTOMER cannot complete a booking', () => {
      const result = canTransition('IN_PROGRESS', 'COMPLETED', 'CUSTOMER');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('not allowed');
    });

    test('PROFESSIONAL cannot mark as PAID', () => {
      const result = canTransition('COMPLETED', 'PAID', 'PROFESSIONAL');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('not allowed');
    });
  });

  // ─────────────────────────────────────────────────────
  // getAvailableTransitions
  // ─────────────────────────────────────────────────────
  describe('getAvailableTransitions', () => {
    test('CUSTOMER at REQUESTED can only cancel', () => {
      const transitions = getAvailableTransitions('REQUESTED', 'CUSTOMER');
      expect(transitions).toEqual(['CANCELLED']);
    });

    test('ADMIN at REQUESTED can assign or cancel', () => {
      const transitions = getAvailableTransitions('REQUESTED', 'ADMIN');
      expect(transitions).toEqual(expect.arrayContaining(['PROFESSIONAL_ASSIGNED', 'CANCELLED']));
      expect(transitions).toHaveLength(2);
    });

    test('PROFESSIONAL at PROFESSIONAL_ASSIGNED can accept or decline', () => {
      const transitions = getAvailableTransitions('PROFESSIONAL_ASSIGNED', 'PROFESSIONAL');
      expect(transitions).toEqual(expect.arrayContaining(['ACCEPTED', 'DECLINED']));
      expect(transitions).toHaveLength(2);
    });

    test('PROFESSIONAL at IN_PROGRESS can only complete', () => {
      const transitions = getAvailableTransitions('IN_PROGRESS', 'PROFESSIONAL');
      expect(transitions).toEqual(['COMPLETED']);
    });

    test('terminal states return empty array', () => {
      expect(getAvailableTransitions('CANCELLED', 'ADMIN')).toEqual([]);
      expect(getAvailableTransitions('CLOSED', 'ADMIN')).toEqual([]);
    });

    test('unknown status returns empty array', () => {
      expect(getAvailableTransitions('IMAGINARY', 'ADMIN')).toEqual([]);
    });
  });

  // ─────────────────────────────────────────────────────
  // isTerminal
  // ─────────────────────────────────────────────────────
  describe('isTerminal', () => {
    test('CANCELLED is terminal', () => {
      expect(isTerminal('CANCELLED')).toBe(true);
    });

    test('CLOSED is terminal', () => {
      expect(isTerminal('CLOSED')).toBe(true);
    });

    test('REQUESTED is NOT terminal', () => {
      expect(isTerminal('REQUESTED')).toBe(false);
    });

    test('IN_PROGRESS is NOT terminal', () => {
      expect(isTerminal('IN_PROGRESS')).toBe(false);
    });

    test('COMPLETED is NOT terminal', () => {
      expect(isTerminal('COMPLETED')).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────
  // Full lifecycle walkthrough
  // ─────────────────────────────────────────────────────
  describe('full lifecycle — happy path walkthrough', () => {
    test('booking flows from REQUESTED to CLOSED', () => {
      let status = 'REQUESTED';

      // 1. Admin assigns a professional
      let result = canTransition(status, 'PROFESSIONAL_ASSIGNED', 'ADMIN');
      expect(result.valid).toBe(true);
      status = 'PROFESSIONAL_ASSIGNED';

      // 2. Professional accepts
      result = canTransition(status, 'ACCEPTED', 'PROFESSIONAL');
      expect(result.valid).toBe(true);
      status = 'ACCEPTED';

      // 3. Professional starts work
      result = canTransition(status, 'IN_PROGRESS', 'PROFESSIONAL');
      expect(result.valid).toBe(true);
      status = 'IN_PROGRESS';

      // 4. Professional completes work
      result = canTransition(status, 'COMPLETED', 'PROFESSIONAL');
      expect(result.valid).toBe(true);
      status = 'COMPLETED';

      // 5. System confirms payment
      result = canTransition(status, 'PAID', 'SYSTEM');
      expect(result.valid).toBe(true);
      status = 'PAID';

      // 6. System closes booking
      result = canTransition(status, 'CLOSED', 'SYSTEM');
      expect(result.valid).toBe(true);
      status = 'CLOSED';

      expect(isTerminal(status)).toBe(true);
    });

    test('booking flows through decline and re-matching', () => {
      let status = 'REQUESTED';

      // Admin assigns
      status = 'PROFESSIONAL_ASSIGNED';

      // Professional declines
      let result = canTransition(status, 'DECLINED', 'PROFESSIONAL');
      expect(result.valid).toBe(true);
      status = 'DECLINED';

      // System re-matches
      result = canTransition(status, 'RE_MATCHING', 'SYSTEM');
      expect(result.valid).toBe(true);
      status = 'RE_MATCHING';

      // Admin re-assigns
      result = canTransition(status, 'PROFESSIONAL_ASSIGNED', 'ADMIN');
      expect(result.valid).toBe(true);
      status = 'PROFESSIONAL_ASSIGNED';

      // Second professional accepts
      result = canTransition(status, 'ACCEPTED', 'PROFESSIONAL');
      expect(result.valid).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────
  // STATUSES constant completeness
  // ─────────────────────────────────────────────────────
  describe('STATUSES constant', () => {
    test('contains exactly 10 statuses', () => {
      expect(Object.keys(STATUSES)).toHaveLength(10);
    });

    test('every status has a transition table entry', () => {
      const { TRANSITIONS } = require('../src/logic/bookingStateMachine');
      for (const status of Object.values(STATUSES)) {
        expect(TRANSITIONS).toHaveProperty(status);
      }
    });
  });
});
