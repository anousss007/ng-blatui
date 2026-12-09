import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';

import { provideBuiLabels } from '../i18n/labels';

import { BuiSelect, type SelectOption } from './select';

const FRUITS: SelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

@Component({
  imports: [BuiSelect],
  template: `<bui-select
    [(value)]="fruit"
    [options]="options"
    placeholder="Pick a fruit"
    aria-label="Fruit"
  />`,
})
class SingleHost {
  readonly fruit = signal('');
  options: readonly SelectOption[] = FRUITS;
}

@Component({
  imports: [BuiSelect],
  template: `<bui-select [(values)]="picked" [options]="options" [multiple]="true" />`,
})
class MultiHost {
  readonly picked = signal<readonly string[]>([]);
  readonly options: SelectOption[] = [
    { value: 'a', label: 'A', group: 'Letters' },
    { value: 'b', label: 'B', group: 'Letters' },
    { value: 'c', label: 'C', group: 'Letters' },
    { value: 'x', label: 'X', disabled: true },
  ];
}

@Component({
  imports: [BuiSelect],
  template: `<bui-select [(value)]="fruit" [options]="options" />`,
})
class PlaceholderHost {
  readonly fruit = signal('');
  readonly options = FRUITS;
}

@Component({
  imports: [BuiSelect, ReactiveFormsModule],
  template: `<bui-select [formControl]="control" [options]="options" />`,
})
class FormHost {
  readonly control = new FormControl('banana');
  readonly options = FRUITS;
}

function triggerOf(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
    '[role="combobox"]',
  )!;
}

function press(fixture: ComponentFixture<unknown>, key: string): void {
  triggerOf(fixture).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  fixture.detectChanges();
}

function openListbox(fixture: ComponentFixture<unknown>): HTMLElement[] {
  triggerOf(fixture).click();
  fixture.detectChanges();
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

/** The active option, resolved through the trigger's `aria-activedescendant` id reference. */
function activeOption(fixture: ComponentFixture<unknown>): HTMLElement | null {
  const id = triggerOf(fixture).getAttribute('aria-activedescendant');
  return id === null ? null : document.querySelector<HTMLElement>(`#${id}`);
}

describe('BuiSelect', () => {
  it('opens a listbox and selects an option', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();
    const trigger = triggerOf(fixture);

    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.getAttribute('aria-controls')).not.toBeNull();
    expect(trigger.textContent).toContain('Pick a fruit');

    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    // The listbox is portalled into the CDK overlay (attached to the document), not the host.
    const options = document.querySelectorAll<HTMLElement>('[role="option"]');
    expect(options).toHaveLength(3);
    // Nothing is selected yet: every option is unselected and the first one is active.
    expect(options[0].getAttribute('aria-selected')).toBe('false');
    expect(activeOption(fixture)?.textContent).toContain('Apple');

    options[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.fruit()).toBe('cherry');
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it('consumes a plain aria-label from the host instead of leaving it on the custom element', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();
    expect(triggerOf(fixture).getAttribute('aria-label')).toBe('Fruit');
    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('bui-select')!
        .getAttribute('aria-label'),
    ).toBeNull();
  });

  it('localizes the placeholder through the label catalogue', () => {
    TestBed.configureTestingModule({
      providers: [provideBuiLabels({ selectPlaceholder: 'Choisir…' })],
    });
    const fixture = TestBed.createComponent(PlaceholderHost);
    fixture.detectChanges();
    expect(triggerOf(fixture).textContent).toContain('Choisir…');
  });

  it('marks and anchors the selected option when opened', () => {
    const fixture = TestBed.createComponent(FormHost); // 'banana' preset
    fixture.detectChanges();
    const options = openListbox(fixture);

    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(options[0].getAttribute('aria-selected')).toBe('false');
    expect(activeOption(fixture)?.textContent).toContain('Banana');
    fixture.destroy();
  });

  it('opens from the keyboard and moves the active option with the arrows', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();

    press(fixture, 'ArrowDown'); // opens with the first option active
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('true');
    expect(activeOption(fixture)?.textContent).toContain('Apple');

    press(fixture, 'ArrowDown');
    expect(activeOption(fixture)?.textContent).toContain('Banana');
    press(fixture, 'ArrowUp');
    expect(activeOption(fixture)?.textContent).toContain('Apple');
    // ArrowUp clamps at the top instead of walking off the list.
    press(fixture, 'ArrowUp');
    expect(activeOption(fixture)?.textContent).toContain('Apple');
    fixture.destroy();
  });

  it('jumps to the ends with Home and End, and steps pages with PageUp and PageDown', () => {
    const fixture = TestBed.createComponent(MultiHost);
    fixture.detectChanges();
    openListbox(fixture);

    press(fixture, 'End');
    expect(activeOption(fixture)?.textContent).toContain('X');
    press(fixture, 'Home');
    expect(activeOption(fixture)?.textContent).toContain('A');
    press(fixture, 'PageDown'); // 4 options: a full page clamps at the end
    expect(activeOption(fixture)?.textContent).toContain('X');
    press(fixture, 'PageUp');
    expect(activeOption(fixture)?.textContent).toContain('A');
    fixture.destroy();
  });

  it('selects with Enter and with Space, closing only on a single pick', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();
    openListbox(fixture);

    press(fixture, 'End');
    press(fixture, 'Enter');
    expect(fixture.componentInstance.fruit()).toBe('cherry');
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');

    press(fixture, 'ArrowDown'); // reopen
    press(fixture, 'Home');
    press(fixture, ' ');
    expect(fixture.componentInstance.fruit()).toBe('apple');
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');
  });

  it('closes with Escape and marks the form control touched', () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
    press(fixture, 'ArrowDown');
    expect(fixture.componentInstance.control.touched).toBe(false);

    press(fixture, 'Escape');
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('closes on an outside click and lets focus move on with Tab', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();
    openListbox(fixture);
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('true');

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');

    openListbox(fixture);
    press(fixture, 'Tab');
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');
  });

  it('does not select a disabled option', () => {
    const fixture = TestBed.createComponent(MultiHost);
    fixture.detectChanges();
    const options = openListbox(fixture);

    options[3].click(); // X, disabled
    fixture.detectChanges();
    expect(fixture.componentInstance.picked()).toEqual([]);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    press(fixture, 'End'); // active lands on the disabled option, Enter is a no-op there
    press(fixture, 'Enter');
    expect(fixture.componentInstance.picked()).toEqual([]);
    fixture.destroy();
  });

  it('toggles membership in multiple mode and stays open', () => {
    const fixture = TestBed.createComponent(MultiHost);
    fixture.detectChanges();
    const options = openListbox(fixture);
    expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe(
      'true',
    );

    options[0].click();
    fixture.detectChanges();
    options[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.picked()).toEqual(['a', 'b']);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    options[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.picked()).toEqual(['b']);
    fixture.destroy();
  });

  it('anchors the active option on the first selection when a multi-select reopens', () => {
    const fixture = TestBed.createComponent(MultiHost);
    fixture.detectChanges();
    const options = openListbox(fixture);

    options[1].click(); // B
    fixture.detectChanges();
    press(fixture, 'Escape');
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('false');

    openListbox(fixture);
    // Regression: reopening used to anchor on option 0, because the anchor read `value`,
    // which stays empty in multiple mode.
    expect(activeOption(fixture)?.textContent).toContain('B');
    fixture.destroy();
  });

  it('jumps to options as they are typed', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.detectChanges();
    openListbox(fixture); // active: Apple

    press(fixture, 'c');
    expect(activeOption(fixture)?.textContent).toContain('Cherry');
    // The next keystroke within the window accumulates: 'ch' matches nothing after Cherry.
    press(fixture, 'h');
    expect(activeOption(fixture)?.textContent).toContain('Cherry');
    fixture.destroy();
  });

  it('keeps a multi-character typeahead query on the option it already matches', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.componentInstance.options = [
      { value: 'banana', label: 'Banana' },
      { value: 'bandana', label: 'Bandana' },
      { value: 'cherry', label: 'Cherry' },
    ];
    fixture.detectChanges();
    openListbox(fixture); // active: Banana

    press(fixture, 'b'); // a single letter cycles: Bandana
    expect(activeOption(fixture)?.textContent).toContain('Bandana');
    press(fixture, 'a'); // 'ba' still matches Bandana — stay put
    expect(activeOption(fixture)?.textContent).toContain('Bandana');
    fixture.destroy();
  });

  it('treats a space typed mid-query as part of the typeahead, not a selection', () => {
    const fixture = TestBed.createComponent(SingleHost);
    fixture.componentInstance.options = [
      { value: 'newark', label: 'Newark' },
      { value: 'new-york', label: 'New York' },
    ];
    fixture.detectChanges();
    openListbox(fixture);

    for (const key of ['n', 'e', 'w', ' ', 'y']) {
      press(fixture, key);
    }
    expect(triggerOf(fixture).getAttribute('aria-expanded')).toBe('true');
    expect(activeOption(fixture)?.textContent).toContain('New York');
    fixture.destroy();
  });

  it('restarts the typeahead query after the reset window', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.detectChanges();
      openListbox(fixture);

      press(fixture, 'b');
      expect(activeOption(fixture)?.textContent).toContain('Banana');
      // A query left to expire, a fresh keystroke matches from scratch instead of reading 'bc'.
      vi.advanceTimersByTime(500);
      press(fixture, 'c');
      expect(activeOption(fixture)?.textContent).toContain('Cherry');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('round-trips a form control: preset value, updates and disabled state', () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
    expect(triggerOf(fixture).textContent).toContain('Banana');

    const options = openListbox(fixture);
    options[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe('cherry');

    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    expect(triggerOf(fixture).disabled).toBe(true);

    fixture.componentInstance.control.enable();
    fixture.detectChanges();
    expect(triggerOf(fixture).disabled).toBe(false);
  });
});
