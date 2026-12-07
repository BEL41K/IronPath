import { type IntrospectAndCompose, type SupergraphManager } from '@apollo/gateway';
import { Logger } from '@nestjs/common';

type InitializeOptions = Parameters<SupergraphManager['initialize']>[0];
type InitializeResult = Awaited<ReturnType<SupergraphManager['initialize']>>;

/** Readiness flag shared with the health endpoint: true once a supergraph has been composed. */
export class GatewayState {
  composed = false;
}

/** Backoff between composition attempts, ~60 s in total, then the process fails and gets restarted. */
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 15_000, 15_000];

/**
 * Subgraphs may start after the gateway (compose/K8s). IntrospectAndCompose fails on the first
 * unreachable subgraph, so composition is retried with backoff before giving up.
 */
export class RetryingIntrospectAndCompose implements SupergraphManager {
  private readonly logger = new Logger('Supergraph');
  private stopPolling: (() => Promise<void>) | null = null;

  constructor(
    private readonly createDelegate: () => IntrospectAndCompose,
    private readonly state: GatewayState,
  ) {}

  async initialize(options: InitializeOptions): Promise<InitializeResult> {
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await this.createDelegate().initialize(options);
        this.stopPolling = result.cleanup ?? null;
        this.state.composed = true;
        this.logger.log(`Supergraph composed (attempt ${attempt + 1})`);
        return { supergraphSdl: result.supergraphSdl, cleanup: () => this.cleanup() };
      } catch (error) {
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined) throw error;
        this.logger.warn(`Composition failed: ${(error as Error).message}; retrying in ${delay / 1000}s`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  private async cleanup(): Promise<void> {
    this.state.composed = false;
    await this.stopPolling?.();
  }
}
