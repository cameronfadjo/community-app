import React from 'react';
import { StyleSheet, View } from 'react-native';
import { appleSignInAvailable } from '../services/firebase/appleSignIn';
import { googleSignInAvailable } from '../services/firebase/googleSignIn';
import { AppleSignInButton } from './AppleSignInButton';
import { AuthDivider } from './AuthScreen';
import { Button } from './Button';

interface SignInOptionsProps {
  onApple: () => void;
  onGoogle: () => void;
  loading: boolean;
}

/**
 * The Apple and Google buttons, above the email form.
 * Each shows only where it can work: Apple in the iPhone app, Google in a
 * browser and in a phone build that has the Google client IDs. When neither
 * can, nothing is shown and the email form stands alone.
 */
export const SignInOptions: React.FC<SignInOptionsProps> = ({ onApple, onGoogle, loading }) => {
  if (!appleSignInAvailable && !googleSignInAvailable) {
    return null;
  }

  return (
    <>
      <View style={styles.buttons}>
        {appleSignInAvailable && <AppleSignInButton onPress={onApple} />}
        {googleSignInAvailable && (
          <Button
            title="Continue with Google"
            variant="outline"
            onPress={onGoogle}
            loading={loading}
            fullWidth
          />
        )}
      </View>

      <AuthDivider label="or use email" />
    </>
  );
};

const styles = StyleSheet.create({
  buttons: {
    gap: 12,
  },
});
