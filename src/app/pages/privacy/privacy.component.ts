import { Component, ChangeDetectionStrategy } from '@angular/core';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';

// Every sentence on this page is a claim about what this site loads and sends. Change it with the
// code: index.html (Google Analytics, Google Fonts), the hero photo (Unsplash), the deploy (Pages).
@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './privacy.component.html',
  // A plain text page, set in the About page's type.
  styleUrl: '../about/about.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyComponent {}
