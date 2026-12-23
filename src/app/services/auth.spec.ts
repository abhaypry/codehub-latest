import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from './auth';

describe('Auth', () => {
  let auth: Auth;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: { navigate: vi.fn() } }] });
    auth = TestBed.inject(Auth);
  });

  it('never drops hearts below zero', () => {
    auth.setUser({ id: 1, hearts: 1 });
    auth.decrementHearts();
    auth.decrementHearts();
    expect(auth.getHearts()).toBe(0);
  });

  it('refills hearts to five', () => {
    auth.setUser({ id: 1, hearts: 0 });
    auth.refillHearts();
    expect(auth.getHearts()).toBe(5);
  });

  it('clears an old token when a new login has none', () => {
    auth.startSession({ id: 1 }, 'old');
    auth.startSession({ id: 2 });
    expect(auth.getToken()).toBeNull();
  });

  it('removes the user and token on logout', () => {
    auth.startSession({ id: 1 }, 'abc');
    auth.logout();
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
  });
});
