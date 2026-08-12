import { describe, it, expect } from 'vitest';
import { isValidTransition } from './order.service';

describe('isValidTransition (order status state machine)', () => {
  it('allows moving one step forward along the main sequence', () => {
    expect(isValidTransition('PENDING', 'PAID')).toBe(true);
    expect(isValidTransition('PAID', 'PROCESSING')).toBe(true);
    expect(isValidTransition('PROCESSING', 'SHIPPED')).toBe(true);
    expect(isValidTransition('SHIPPED', 'DELIVERED')).toBe(true);
  });

  it('rejects skipping steps', () => {
    expect(isValidTransition('PENDING', 'SHIPPED')).toBe(false);
    expect(isValidTransition('PENDING', 'DELIVERED')).toBe(false);
  });

  it('rejects moving backward', () => {
    expect(isValidTransition('PAID', 'PENDING')).toBe(false);
    expect(isValidTransition('DELIVERED', 'SHIPPED')).toBe(false);
  });

  it('rejects a no-op transition to the same status', () => {
    expect(isValidTransition('PAID', 'PAID')).toBe(false);
  });

  it('allows cancelling from any non-terminal, non-delivered state', () => {
    expect(isValidTransition('PENDING', 'CANCELLED')).toBe(true);
    expect(isValidTransition('PAID', 'CANCELLED')).toBe(true);
    expect(isValidTransition('PROCESSING', 'CANCELLED')).toBe(true);
    expect(isValidTransition('SHIPPED', 'CANCELLED')).toBe(true);
  });

  it('rejects cancelling a delivered order', () => {
    expect(isValidTransition('DELIVERED', 'CANCELLED')).toBe(false);
  });

  it('rejects any transition out of a terminal state', () => {
    expect(isValidTransition('CANCELLED', 'PENDING')).toBe(false);
    expect(isValidTransition('CANCELLED', 'PAID')).toBe(false);
    expect(isValidTransition('REFUNDED', 'PAID')).toBe(false);
  });

  it('rejects double-cancelling or double-refunding', () => {
    expect(isValidTransition('CANCELLED', 'CANCELLED')).toBe(false);
    expect(isValidTransition('CANCELLED', 'REFUNDED')).toBe(false);
  });
});
