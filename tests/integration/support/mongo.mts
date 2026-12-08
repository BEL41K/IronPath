import { MongoMemoryServer } from 'mongodb-memory-server';

/** Same major/minor as the mongo:7.0 image used by Compose and kind. */
const MONGO_VERSION = '7.0.14';

export interface TestMongo {
  env: { MONGO_HOST: string; MONGO_PORT: string; MONGO_ROOT_USER: string; MONGO_ROOT_PASSWORD: string };
  stop(): Promise<void>;
}

/** Starts a throwaway mongod with a root user, so services connect exactly as in production (authSource=admin). */
export async function startMongo(): Promise<TestMongo> {
  const server = await MongoMemoryServer.create({
    binary: { version: MONGO_VERSION },
    auth: { enable: true, customRootName: 'it-root', customRootPwd: 'it-password' },
  });
  const { hostname, port } = new URL(server.getUri());
  return {
    env: {
      MONGO_HOST: hostname,
      MONGO_PORT: port,
      MONGO_ROOT_USER: 'it-root',
      MONGO_ROOT_PASSWORD: 'it-password',
    },
    stop: async () => {
      await server.stop();
    },
  };
}

export const BASE_ENV = { NODE_ENV: 'test', APP_TZ: 'Europe/Moscow' };

/** RabbitMQ settings required by the config schema; the AMQP providers are replaced in the tests. */
export const RABBIT_ENV = {
  RABBITMQ_HOST: 'localhost',
  RABBITMQ_USER: 'unused',
  RABBITMQ_PASSWORD: 'unused',
};
