import 'reflect-metadata';
import { loadDotEnv, parseEnv } from '@ironpath/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { statsEnvSchema } from './config';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = parseEnv(statsEnvSchema);
  const app = await NestFactory.create(AppModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.STATS_PORT, '0.0.0.0');
  Logger.log(`stats-service listening on :${config.STATS_PORT}/graphql`, 'Bootstrap');
}

void bootstrap();
