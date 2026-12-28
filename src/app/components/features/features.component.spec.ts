import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeaturesComponent } from './features.component';

// jsdom has no IntersectionObserver. The reveal glue itself stays unspecced by design (unwritten-ops
// projects/unwritten-co/specs/unit-tests-spec.md, Scope).
class NoopIntersectionObserver {
  observe(): void {
    /* jsdom stub */
  }
  disconnect(): void {
    /* jsdom stub */
  }
}

describe('FeaturesComponent', () => {
  let fixture: ComponentFixture<FeaturesComponent>;
  let section: HTMLElement;

  beforeEach(async () => {
    vi.stubGlobal('IntersectionObserver', NoopIntersectionObserver);
    fixture = TestBed.createComponent(FeaturesComponent);
    section = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the three service cards: Design & build, Review, Operations', () => {
    const names = Array.from(section.querySelectorAll('article h3')).map((h) =>
      h.textContent?.trim(),
    );
    expect(names).toEqual(['Design & build', 'Review', 'Operations']);
  });

  // Whatever the class holds ships in the public home chunk, rendered or not. It once kept the fleet's
  // nightly routine names, which no template read (site-spec Boundaries: no ops data on this site).
  it('holds no copy the page does not show', () => {
    const held = Object.values(fixture.componentInstance)
      .filter((field): field is unknown[] => Array.isArray(field))
      .flat()
      .flatMap((entry) => (entry && typeof entry === 'object' ? Object.values(entry) : [entry]))
      .filter((value): value is string => typeof value === 'string');
    expect(held.filter((copy) => !section.textContent?.includes(copy))).toEqual([]);
  });
});
