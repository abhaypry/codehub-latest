import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { Quests } from './quests';

it('lets the user claim a finished weekly quest', async () => {
  localStorage.clear();
  localStorage.setItem('codehub_user', JSON.stringify({ id: 1, xp: 0 }));
  const quest = { icon: '🏆', title: 'Q', desc: '', xp: 100, progress: 0, goal: 7, claimed: false };
  const api = {
    getQuests: vi.fn(() => of({ success: true, daily: [{ ...quest, id: 1 }], weekly: { ...quest, id: 99, progress: 7 } })),
    claimQuest: vi.fn(() => of({ success: true, total_xp: 100 }))
  };
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Api, useValue: api }] });
  const fixture = TestBed.createComponent(Quests);
  await fixture.whenStable();

  fixture.nativeElement.querySelector('.weekly-claim').click();
  expect(api.claimQuest).toHaveBeenCalledWith(1, 99, 100);
  expect(fixture.componentInstance.weeklyQuest?.claimed).toBe(true);
  expect(JSON.parse(localStorage.getItem('codehub_user')!).xp).toBe(100);
  fixture.destroy();
});
