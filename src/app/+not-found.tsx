import { Redirect } from 'expo-router';

/** A link the app doesn't know (old or mistyped): the garage, instead of Expo's own English error page. */
export default function NotFound() {
  return <Redirect href="/" />;
}
