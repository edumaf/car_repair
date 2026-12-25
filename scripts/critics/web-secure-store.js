// The browser has no keychain: a stand-in for expo-secure-store in the live test build only (build.sh live).
export const getItemAsync = async (k) => localStorage.getItem('sec_' + k);
export const setItemAsync = async (k, v) => localStorage.setItem('sec_' + k, v);
export const deleteItemAsync = async (k) => localStorage.removeItem('sec_' + k);
