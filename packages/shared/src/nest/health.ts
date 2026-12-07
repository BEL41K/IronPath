import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Inject,
  Module,
  type DynamicModule,
} from '@nestjs/common';

/** Provider token: a function telling whether the service can serve traffic (e.g. DB connected). */
export const READINESS_CHECK = Symbol('READINESS_CHECK');
export type ReadinessCheck = () => boolean | Promise<boolean>;

@Controller('health')
export class HealthController {
  constructor(@Inject(READINESS_CHECK) private readonly isReady: ReadinessCheck) {}

  /** Readiness probe. */
  @Get()
  async ready(): Promise<{ status: 'ok' }> {
    if (!(await this.isReady())) {
      throw new HttpException({ status: 'not-ready' }, HttpStatus.SERVICE_UNAVAILABLE);
    }
    return { status: 'ok' };
  }

  /** Liveness probe: the process responds. */
  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}

@Module({})
export class HealthModule {
  /** `inject` lists providers passed to `check` (e.g. the Mongoose connection token). */
  static register(options: {
    imports?: DynamicModule['imports'];
    inject?: (string | symbol)[];
    check: (...deps: never[]) => ReadinessCheck;
  }): DynamicModule {
    return {
      module: HealthModule,
      imports: options.imports ?? [],
      controllers: [HealthController],
      providers: [{ provide: READINESS_CHECK, useFactory: options.check, inject: options.inject ?? [] }],
    };
  }
}
