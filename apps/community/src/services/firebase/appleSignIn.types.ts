/** What came of asking the person to confirm with Apple before their account is deleted */
export type AppleDeleteConfirmation =
  /** Not an account made with Apple, or not on an iPhone */
  | { status: 'not_needed' }
  /** The person confirmed. The code is good once, for five minutes. */
  | { status: 'confirmed'; authorizationCode: string }
  /** The person backed out of Apple's sheet */
  | { status: 'cancelled' }
  /** Apple's sheet failed */
  | { status: 'unavailable' };
