import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { ClientErrorHandler } from './client-error-handler';

type GtagWindow = Window & { gtag?: (...args: unknown[]) => void };

describe('ClientErrorHandler', () => {
  const win = window as GtagWindow;
  const original = win.gtag;
  let sent: unknown[][];
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sent = [];
    win.gtag = (...args: unknown[]) => sent.push(args);
    logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    win.gtag = original;
    logged.mockRestore();
  });

  function handler(): ErrorHandler {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    return TestBed.inject(ErrorHandler);
  }

  it('is the handler the app runs with', () => {
    expect(handler()).toBeInstanceOf(ClientErrorHandler);
  });

  it("sends the error's type and never its message", () => {
    handler().handleError(new TypeError('secret@example.com is undefined'));
    expect(sent).toEqual([['event', 'exception', { description: 'TypeError', fatal: false }]]);
    expect(logged).toHaveBeenCalled();
  });

  it('reads the reason of a rejected promise, and calls anything else Unknown', () => {
    const h = handler();
    h.handleError({ rejection: new RangeError('x') });
    h.handleError('a plain string');
    expect(sent.map((call) => (call[2] as { description: string }).description)).toEqual([
      'RangeError',
      'Unknown',
    ]);
  });

  it('calls a name that is not an error type Unknown, since code can put anything there', () => {
    const error = new Error('x');
    error.name = 'private@example.com';
    handler().handleError(error);
    expect((sent[0]![2] as { description: string }).description).toBe('Unknown');
  });

  it('does nothing extra when analytics is blocked, and never throws', () => {
    win.gtag = undefined;
    const h = handler();
    expect(() => h.handleError(new Error('x'))).not.toThrow();
    win.gtag = () => {
      throw new Error('blocked');
    };
    expect(() => h.handleError(new Error('x'))).not.toThrow();
  });
});
