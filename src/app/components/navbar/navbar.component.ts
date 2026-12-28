import {
  Component,
  ChangeDetectionStrategy,
  signal,
  Input,
  OnInit,
  OnDestroy,
  inject,
  PLATFORM_ID,
  ElementRef,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'dismissMobile()' },
})
export class NavbarComponent implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);

  /** When true, navbar uses light-bg styling from the start (no dark hero behind it) */
  @Input() lightBg = false;

  readonly isScrolled = signal(false);
  readonly mobileOpen = signal(false);
  private readonly burger = viewChild.required<ElementRef<HTMLButtonElement>>('burger');

  private scrollHandler = (): void => {
    this.isScrolled.set(window.scrollY > 48);
  };

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('scroll', this.scrollHandler, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.scrollHandler);
    }
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }

  /** Escape closes the open menu and puts focus back on the button that opened it. */
  dismissMobile(): void {
    if (!this.mobileOpen()) {
      return;
    }
    this.closeMobile();
    this.burger().nativeElement.focus();
  }
}
