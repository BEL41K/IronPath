import 'reflect-metadata';
import { loadDotEnv, parseEnv } from '@ironpath/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { catalogEnvSchema } from './config';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = parseEnv(catalogEnvSchema);
  const app = await NestFactory.create(AppModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.CATALOG_PORT, '0.0.0.0');
  Logger.log(`catalog-service listening on :${config.CATALOG_PORT}/graphql`, 'Bootstrap');
}

void bootstrap();
