import * as SecureStore from 'expo-secure-store';
export const campusChoiceStore = { get: SecureStore.getItemAsync, set: SecureStore.setItemAsync };
