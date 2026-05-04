import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

import { ActiveSubscriptionGuard } from './active-subscription.guard';
import type { SubscribersService } from '../subscribers.service';

function mockExecutionContext(user: { id: string } | undefined): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as ExecutionContext;
}

describe('ActiveSubscriptionGuard', () => {
  let guard: ActiveSubscriptionGuard;
  let ensureProductAccess: jest.Mock;

  beforeEach(() => {
    ensureProductAccess = jest.fn().mockResolvedValue(undefined);
    guard = new ActiveSubscriptionGuard({
      ensureProductAccess,
    } as unknown as SubscribersService);
  });

  it('allows when subscriber access check passes', async () => {
    await expect(
      guard.canActivate(mockExecutionContext({ id: 'user-1' })),
    ).resolves.toBe(true);
    expect(ensureProductAccess).toHaveBeenCalledWith('user-1');
  });

  it('throws when authenticated user payload is missing', async () => {
    await expect(
      guard.canActivate(mockExecutionContext(undefined)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(ensureProductAccess).not.toHaveBeenCalled();
  });

  it('rethrows ForbiddenException from ensureProductAccess', async () => {
    const rejection = new ForbiddenException('subscription inactive');
    ensureProductAccess.mockRejectedValueOnce(rejection);
    await expect(
      guard.canActivate(mockExecutionContext({ id: 'user-1' })),
    ).rejects.toBe(rejection);
  });
});
