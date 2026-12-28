import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import {
  runTaprootKernel,
  TAPROOT_ANCHORS,
  TAPROOT_BOUNDARY,
  TAPROOT_ENTITY,
  TAPROOT_LAYERS,
  TAPROOT_NOTATION,
  TAPROOT_STEPS,
  type TaprootStatus,
  type TaprootSurface,
} from '@oceanicos/mini';

/**
 * ΔVRØ Taproot Kernel — the five-step loop as an HTTP surface.
 *
 *   GET  /v1/taproot/kernel   the law: anchors, layers, order, and a live
 *                             self-check of the kernel over five fixtures.
 *   POST /v1/taproot/kernel   run one caller-supplied surface through
 *                             OBSERVE → VERIFY → AUTHORIZE → EXECUTE → REMEMBER.
 *
 * Neither route mutates the ledger, calls a model, or executes anything. The
 * GET's `status` is the self-check's verdict, not a claim that the kernel is
 * true; the POST's `status` is a verdict about the supplied record only.
 */

const sha256Hex = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex');

const FIXTURE_OBSERVED = 'the gate recomputed the digest and met the declared expectation';

function verifiedFixture(): TaprootSurface {
  return {
    claim: 'The taproot kernel attests a record',
    observation: { source: 'taproot-self-check', detail: 'fixture observed in process', epistemic: 'FACT' },
    expectation: FIXTURE_OBSERVED,
    observed: FIXTURE_OBSERVED,
    evidence: { kind: 'digest', digest: sha256Hex(FIXTURE_OBSERVED) },
    authority: { granted: 'READ_ONLY', required: 'READ_ONLY' },
    action: { declared: 'record the fixture' },
    symbols: ['omi'],
  };
}

type SelfCheckCase = {
  id: string;
  expected: TaprootStatus;
  observed: TaprootStatus;
  halt: string | null;
  matches: boolean;
};

export type TaprootSelfCheck = {
  status: 'VERIFIED' | 'DIVERGENT';
  cases: readonly SelfCheckCase[];
};

/** Runs the kernel over fixtures whose verdicts are known, at request time. */
export function runTaprootSelfCheck(): TaprootSelfCheck {
  const fixtures: Array<{ id: string; expected: TaprootStatus; surface: TaprootSurface }> = [
    { id: 'verified-record', expected: 'VERIFIED', surface: verifiedFixture() },
    {
      id: 'digest-mismatch',
      expected: 'DIVERGENT',
      surface: { ...verifiedFixture(), evidence: { kind: 'digest', digest: sha256Hex('a different payload') } },
    },
    {
      id: 'symbol-as-evidence',
      expected: 'DIVERGENT',
      surface: { ...verifiedFixture(), evidence: { kind: 'symbol', digest: sha256Hex(FIXTURE_OBSERVED) } },
    },
    {
      id: 'authority-absent',
      expected: 'NOT_EXECUTED',
      surface: { ...verifiedFixture(), authority: null },
    },
    {
      id: 'no-observation',
      expected: 'UNKNOWN',
      surface: { ...verifiedFixture(), observation: null },
    },
  ];

  const cases = fixtures.map((fixture) => {
    const verdict = runTaprootKernel(fixture.surface);
    return {
      id: fixture.id,
      expected: fixture.expected,
      observed: verdict.status,
      halt: verdict.halt,
      matches: verdict.status === fixture.expected,
    };
  });

  return { status: cases.every((entry) => entry.matches) ? 'VERIFIED' : 'DIVERGENT', cases };
}

function parseObject(body: unknown): Record<string, unknown> | null {
  return body && typeof body === 'object' && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : null;
}

export function registerTaprootRoutes(fastify: FastifyInstance): void {
  const kernelHandler = async () => {
    const selfCheck = runTaprootSelfCheck();
    return {
      success: true,
      notation: TAPROOT_NOTATION,
      entity: TAPROOT_ENTITY,
      status: selfCheck.status,
      order: TAPROOT_STEPS.map((step) => ({ step: step.id, layer: step.layer, anchor: step.anchor })),
      anchors: TAPROOT_ANCHORS,
      layers: TAPROOT_LAYERS,
      verdicts: ['VERIFIED', 'DIVERGENT', 'UNKNOWN', 'NOT_EXECUTED'],
      selfCheck,
      execution: 'NOT_EXECUTED',
      ledgerMutation: false,
      boundary: TAPROOT_BOUNDARY,
      observed_at: new Date().toISOString(),
    };
  };

  const runHandler = async (request: any, reply: any) => {
    const body = parseObject(request.body);
    if (!body) {
      return reply.status(400).send({
        success: false,
        status: 'UNKNOWN',
        error: 'SURFACE_REQUIRED',
        detail: 'POST a surface object: { claim, observation, observed, evidence, authority, action, symbols }.',
      });
    }
    const verdict = runTaprootKernel(body as unknown as TaprootSurface);
    return reply.status(200).send({ success: true, ...verdict, observed_at: new Date().toISOString() });
  };

  for (const path of ['/v1/taproot/kernel', '/api/v1/taproot/kernel', '/taproot/kernel']) {
    fastify.get(path, kernelHandler);
    fastify.post(path, runHandler);
  }
}
