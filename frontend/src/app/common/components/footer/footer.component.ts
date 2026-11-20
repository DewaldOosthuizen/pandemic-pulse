import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'app-footer',
  template: `
    <footer class="app-footer">
      <p>Copyright &copy; {{ currentYear }} Ostara Nova</p>
    </footer>
  `,
  styles: [
    `
      .app-footer {
        text-align: center;
        padding: 8px;
        font-size: 0.75rem;
        color: var(--ion-color-medium, #666);
      }
    `,
  ],
})
export class FooterComponent {
  readonly currentYear: number = new Date().getFullYear();
}
