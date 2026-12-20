import { MongoMemoryServer } from 'mongodb-memory-server-core';

// Launch a separate mongod process. Never read the persistent URI in tests or demos.
export function temporaryDatabase() {
  return MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] }
  });
}
