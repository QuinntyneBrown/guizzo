import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, viewChild } from '@angular/core';

/** A modal dialog. Focus moves into it and returns to whatever opened it. */
@Component({ selector: 'app-dialog', templateUrl: './dialog.html', styleUrl: './dialog.scss' })
export class Dialog implements AfterViewInit, OnDestroy {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly trigger = document.activeElement as HTMLElement | null;

  ngAfterViewInit() {
    this.element().nativeElement.showModal();
  }

  ngOnDestroy() {
    this.element().nativeElement.close();
    setTimeout(() => this.trigger?.isConnected && this.trigger.focus());
  }

  cancel(event: Event) {
    event.preventDefault();
    this.closed.emit();
  }
}
