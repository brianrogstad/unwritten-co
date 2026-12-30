import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PrivacyComponent } from './privacy.component';

describe('PrivacyComponent', () => {
  function page(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PrivacyComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('names Google Analytics, its cookies, the opt-out add-on and the contact address', () => {
    const el = page();
    const text = el.textContent ?? '';
    expect(text).toContain('G-3K2QPR9VE0');
    expect(text).toContain('_ga_3K2QPR9VE0');
    expect(el.querySelector('a[href="https://tools.google.com/dlpage/gaoptout"]')).not.toBeNull();
    expect(el.querySelector('a[href="mailto:support@theunwrittencompany.com"]')).not.toBeNull();
    expect(el.querySelectorAll('h1').length).toBe(1);
  });

  it('says an error sends its type', () => {
    const text = (page().textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('If something on the site breaks, the type of error is sent too');
  });
});
