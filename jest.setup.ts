// Icons load their font through expo-asset, which has no assets under Jest.
// Render icons as a plain host element so screen tests only exercise our own components.
// Tests assert English text, whatever the computer's language.
import { setLang } from './src/core/i18n/i18n';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
setLang('en');
