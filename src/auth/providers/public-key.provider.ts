import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';

export const PUBLIC_KEY = 'PUBLIC_KEY';

export const PublicKeyProvider = {
  inject: [Logger],
  provide: PUBLIC_KEY,
  useFactory: (logger: Logger) => {
    const pathToPublicKey = join(__dirname, '..', '..', '..', 'public-key.pem');
    try {
      const publicKey = readFileSync(pathToPublicKey, 'utf-8');
      return (publicKey || '').replace(/\\n/g, '\n');
    } catch (error) {
      logger.error(`Failed to read public key: ${error}`);
    }
  },
};
