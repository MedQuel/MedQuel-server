import { FieldValue } from 'firebase-admin/firestore';

import { db } from '../src/config/firebase.js';
import { DEFAULT_ENTITLEMENT_CONFIG } from '../src/services/entitlements/entitlementConfig.js';


async function main(): Promise<void> {
  const ref = db.collection('appConfig').doc('entitlements');
  const existing = await ref.get();

  if (existing.exists) {
    console.log('appConfig/entitlements already exists, leaving it untouched:', existing.data());
    return;
  }

  await ref.set({
    ...DEFAULT_ENTITLEMENT_CONFIG,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  console.log('Created appConfig/entitlements with defaults:', DEFAULT_ENTITLEMENT_CONFIG);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
