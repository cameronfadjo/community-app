import React from 'react';
import { StyleSheet } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

interface AppleSignInButtonProps {
  onPress: () => void;
}

// Matches the medium `Button`
const HEIGHT = 56;

/**
 * "Continue with Apple", drawn by iOS. Apple requires its own button, so
 * only the shape and one of its set colours can be chosen: this is the
 * outlined one, to sit beside the outlined Google button.
 */
export const AppleSignInButton: React.FC<AppleSignInButtonProps> = ({ onPress }) => (
  <AppleAuthentication.AppleAuthenticationButton
    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
    cornerRadius={HEIGHT / 2}
    style={styles.button}
    onPress={onPress}
  />
);

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: HEIGHT,
  },
});
