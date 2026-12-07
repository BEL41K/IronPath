import 'reflect-metadata';
import { loadDotEnv, parseEnv } from '@ironpath/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { gatewayEnvSchema } from './config';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = parseEnv(gatewayEnvSchema);
  const app = await NestFactory.create(AppModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.GATEWAY_PORT, '0.0.0.0');
  Logger.log(`gateway listening on :${config.GATEWAY_PORT}/graphql`, 'Bootstrap');
}

void bootstrap();
