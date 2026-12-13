import React from 'react';

interface AppleSignInButtonProps {
  onPress: () => void;
}

/**
 * Apple's button only exists on an iPhone, where `AppleSignInButton.ios.tsx`
 * takes the place of this file. Everywhere else there is nothing to show.
 */
export const AppleSignInButton: React.FC<AppleSignInButtonProps> = () => null;
