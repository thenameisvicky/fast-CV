import { expect } from 'chai';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { z } from 'zod';
import { responseHandler, validate, writeFailure } from '../../infrastructure/http/responseHandler';
import * as errors from '../../infrastructure/http/types';

const capture = (err: unknown) => {
  const out: { status?: number; body?: any } = {};
  const res: any = {
    status: (s: number) => ((out.status = s), res),
    json: (b: unknown) => ((out.body = b), res),
  };
  writeFailure(res, err);
  return out;
};

describe('error to response mapping', () => {
  const cases: [Error, number, string][] = [
    [new errors.ValidationError('bad'), 400, 'validation_error'],
    [new errors.UnauthorizedError(), 401, 'unauthorized'],
    [new errors.PaymentRequiredError('no_credits', 'x'), 402, 'no_credits'],
    [new errors.ForbiddenError(), 403, 'forbidden'],
    [new errors.NotFoundError(), 404, 'not_found'],
    [new errors.ConflictError('email_taken', 'x'), 409, 'email_taken'],
    [new errors.RateLimitedError(), 429, 'rate_limited'],
    [new errors.UnavailableError('x'), 503, 'managed_unavailable'],
    [new Error('secret detail'), 500, 'internal_error'],
  ];
  for (const [err, status, code] of cases) {
    it(`maps ${err.constructor.name} to ${status}`, () => {
      const out = capture(err);
      expect(out.status).to.equal(status);
      expect(out.body.error.code).to.equal(code);
      expect(JSON.stringify(out.body)).not.to.contain('secret detail');
    });
  }

  it('runs auth, then validator, then controller', async () => {
    const order: string[] = [];
    const app = express();
    app.post(
      '/',
      express.json(),
      responseHandler(
        () => void order.push('auth'),
        (_req, res, payload: { name: string }) => {
          order.push('controller');
          res.json(payload);
        },
        (req) => {
          order.push('validator');
          return validate(z.object({ name: z.string() }), req.body, 'invalid payload');
        },
      ),
    );
    const server = app.listen(0);
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"name":"ok"}',
    });
    server.close();
    expect(await res.json()).to.deep.equal({ name: 'ok' });
    expect(order).to.deep.equal(['auth', 'validator', 'controller']);
  });
});
