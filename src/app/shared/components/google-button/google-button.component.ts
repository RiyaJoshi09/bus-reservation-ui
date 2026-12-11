import { Component, ElementRef, NgZone, OnDestroy, OnInit, inject, output, viewChild } from '@angular/core';
import { environment } from '../../../../environments/environment';

declare const google: any;

@Component({
  selector: 'app-google-button',
  template: `<div #host class="d-flex justify-content-center"></div>`,
})
export class GoogleButtonComponent implements OnInit, OnDestroy {
  private zone = inject(NgZone);
  private host = viewChild.required<ElementRef<HTMLElement>>('host');

  /** Emits the Google ID token. */
  signedIn = output<string>();

  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    // Google's script loads asynchronously, so it may not be ready yet. Check, and wait if needed.
    if (this.googleReady()) {
      this.render();
      return;
    }
    this.timer = setInterval(() => {
      if (this.googleReady()) {
        clearInterval(this.timer);
        this.render();
      }
    }, 100);
  }

  ngOnDestroy(): void { clearInterval(this.timer); }

  private googleReady(): boolean {
    return typeof google !== 'undefined' && !!google.accounts?.id;
  }

  private render(): void {
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      // Google calls this outside Angular, so we step back into Angular's zone to update the screen.
      callback: (response: any) => this.zone.run(() => this.signedIn.emit(response.credential)),
    });
    google.accounts.id.renderButton(this.host().nativeElement, {
      theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', width: 320,
    });
  }
}