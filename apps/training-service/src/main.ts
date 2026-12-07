import 'reflect-metadata';
import { loadDotEnv, parseEnv } from '@ironpath/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { trainingEnvSchema } from './config';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = parseEnv(trainingEnvSchema);
  const app = await NestFactory.create(AppModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.TRAINING_PORT, '0.0.0.0');
  Logger.log(`training-service listening on :${config.TRAINING_PORT}/graphql`, 'Bootstrap');
}

void bootstrap();
