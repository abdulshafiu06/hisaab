// Google sign-in. drive.file lets the app see only the files it made itself.
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({ scopes: ['https://www.googleapis.com/auth/drive.file'] });

const translate = (e) => {
  const code = String(e && e.code);
  const kind = code === '7' || /NETWORK/.test(code) ? 'offline' : code === '10' || /DEVELOPER_ERROR/.test(code + e.message) ? 'setup'
    : code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE ? 'play' : code === '4' || code === statusCodes.SIGN_IN_REQUIRED ? 'signin' : 'error';
  return Object.assign(new Error(kind), { code: kind });
};

// Resolves to the account's email, or null if the user closed Google's window.
export async function signIn() {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    return res.type === 'success' ? res.data.user.email : null;
  } catch (e) {
    if (e && e.code === statusCodes.IN_PROGRESS) return null;
    throw translate(e);
  }
}
export async function token() {
  try {
    if (!GoogleSignin.getCurrentUser() && (await GoogleSignin.signInSilently()).type !== 'success') throw { code: statusCodes.SIGN_IN_REQUIRED };
    return (await GoogleSignin.getTokens()).accessToken;
  } catch (e) { throw translate(e); }
}
export const forget = (old) => GoogleSignin.clearCachedAccessToken(old).catch(() => {});
export const signOut = () => GoogleSignin.signOut();
