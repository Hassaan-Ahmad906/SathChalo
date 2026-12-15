import * as Crypto from 'expo-crypto';
import { installPkceCrypto, type PkceCrypto } from './pkceCrypto';

installPkceCrypto(globalThis as unknown as { crypto?: PkceCrypto }, {
  random: Crypto.getRandomValues,
  sha256: (value) => Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, value),
});
