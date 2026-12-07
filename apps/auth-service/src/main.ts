import 'reflect-metadata';
import { loadDotEnv, parseEnv } from '@ironpath/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { authEnvSchema } from './config';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = parseEnv(authEnvSchema);
  const app = await NestFactory.create(AppModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.AUTH_PORT, '0.0.0.0');
  Logger.log(`auth-service listening on :${config.AUTH_PORT}/graphql`, 'Bootstrap');
}

void bootstrap();
