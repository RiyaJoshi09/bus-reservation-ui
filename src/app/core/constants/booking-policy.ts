
export const BOOKING_WINDOW_DAYS = 15;
export const MAX_SEATS_PER_BOOKING = 6;

export const REFUND_TIERS = [
  { when: '7 days or more before departure', refund: '100% refund', cut: 'No deduction' },
  { when: 'Between 48 hours and 7 days before departure', refund: '90% refund', cut: '10% deducted' },
  { when: 'Between 12 and 48 hours before departure', refund: '50% refund', cut: '50% deducted' },
  { when: 'Between 6 and 12 hours before departure', refund: '30% refund', cut: '70% deducted'},
  { when: 'Less than 6 hours before departure', refund: 'No refund', cut: 'Full amount deducted' },
];
