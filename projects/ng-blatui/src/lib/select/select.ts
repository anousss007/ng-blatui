import { _IdGenerator } from '@angular/cdk/a11y';
import { type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { buiLabel } from '../i18n/labels';
import { type ClassValue, cn } from '../utils/cn';

/** Listbox placement relative to the trigger, in CDK preference order (first that fits wins). */
const LISTBOX_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/** How many options PageUp / PageDown move the active option by. */
const PAGE_STEP = 5;

/** How long keystrokes may arrive apart and still count as one typeahead query. */
const TYPEAHEAD_RESET_MS = 500;

type SelectValue = string | readonly string[];

// eslint-disable-next-line @typescript-eslint/no-empty-function
const noop = (): void => {};

export interface SelectOption {
  /** Value stored when this option is selected. */
  value: string;
  /** Text shown for this option. */
  label: string;
  /** Whether this option cannot be selected. */
  disabled?: boolean;
  /** Optional leading icon, given as an SVG path `d` string. */
  icon?: string;
  /** Optional group label; consecutive options sharing a group get a header. */
  group?: string;
}

/**
 * An accessible select (combobox + listbox) using the `aria-activedescendant` pattern:
 * focus stays on the trigger while arrows move the active option. Full keyboard support
 * (arrows, Home/End, Enter, Escape) and outside-click close. SSR-safe.
 */
@Component({
  selector: 'bui-select',
  host: {
    'data-slot': 'select',
    '[class]': 'computedClass()',
    // The aliased `aria-label` input consumes a plain `aria-label="…"` written on the host, but
    // Angular still leaves that static attribute on the custom element — an ARIA attribute
    // prohibited on its `generic` role. Binding the attribute to null strips it, so the name
    // lives only on the inner combobox button it is forwarded to.
    '[attr.aria-label]': 'null',
  },
  imports: [OverlayModule],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BuiSelect), multi: true },
  ],
  template: `
    <button
      #trigger
      cdkOverlayOrigin
      #triggerOrigin="cdkOverlayOrigin"
      type="button"
      role="combobox"
      [attr.aria-label]="ariaLabel() || placeholderText()"
      [attr.aria-expanded]="open()"
      aria-haspopup="listbox"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="open() ? listId + '-' + active() : null"
      [attr.data-placeholder]="selectedLabel() ? null : ''"
      [disabled]="disabled()"
      class="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-muted-foreground"
      (click)="toggle()"
      (keydown)="onKeydown($event)"
    >
      <span class="flex min-w-0 items-center gap-2 truncate">
        @if (selectedOption()?.icon; as icon) {
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            class="size-4 shrink-0"
          >
            <path [attr.d]="icon" />
          </svg>
        }
        {{ selectedLabel() || placeholderText() }}
      </span>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        class="size-4 opacity-50"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="triggerOrigin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="listboxPositions"
      [cdkConnectedOverlayWidth]="trigger.offsetWidth"
      [cdkConnectedOverlayViewportMargin]="8"
      (overlayOutsideClick)="onOutsideClick($event)"
    >
      <ul
        [id]="listId"
        role="listbox"
        [attr.aria-multiselectable]="multiple() ? true : null"
        class="z-50 max-h-60 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
      >
        @for (option of options(); track option.value; let i = $index) {
          @if (option.group && option.group !== options()[i - 1]?.group) {
            <li role="presentation" class="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              {{ option.group }}
            </li>
          }
          <li
            [id]="listId + '-' + i"
            role="option"
            [attr.aria-selected]="isSelected(option.value)"
            [attr.aria-disabled]="option.disabled ? true : null"
            class="relative flex cursor-default items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none"
            [class]="i === active() ? 'bg-accent text-accent-foreground' : ''"
            (click)="select(option)"
            (mouseenter)="active.set(i)"
          >
            <span class="flex min-w-0 items-center gap-2 truncate">
              @if (option.icon; as icon) {
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  class="size-4 shrink-0"
                >
                  <path [attr.d]="icon" />
                </svg>
              }
              {{ option.label }}
            </span>
            @if (isSelected(option.value)) {
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                class="size-4"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class BuiSelect implements ControlValueAccessor {
  /** Selected option value (single mode). Two-way bindable with `[(value)]`. */
  readonly value = model('');
  /** Select several options; binds `values` instead of `value`. */
  readonly multiple = input(false);
  /** Selected option values (multiple mode). Two-way bindable with `[(values)]`. */
  readonly values = model<readonly string[]>([]);
  /**
   * Available options to choose from. Every option renders at once, so for lists of many
   * hundreds of entries prefer filtering or paging them upstream until a virtualized listbox
   * ships.
   */
  readonly options = input<readonly SelectOption[]>([]);
  /**
   * Text shown on the trigger when nothing is selected. Falls back to the `selectPlaceholder`
   * label ('Select…' in English) when unset.
   */
  readonly placeholder = input<string>();
  /** Whether the select is disabled. Two-way bindable with `[(disabled)]`. */
  readonly disabled = model(false);
  /**
   * Accessible name for the combobox. Bound from a plain `aria-label="…"` on the host
   * (consumed as an input, so it's applied to the inner combobox button rather than left
   * as a prohibited ARIA attribute on the custom element).
   */
  readonly ariaLabel = input<string>('', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private onChange: (value: SelectValue) => void = noop;
  private onTouched: () => void = noop;

  /**
   * Accumulated printable keystrokes for the ARIA typeahead, with the timer that resets it:
   * keystrokes within {@link TYPEAHEAD_RESET_MS} of each other form one query, so `b` then `a`
   * lands on `Banana` rather than failing `ba` and restarting at `b`.
   */
  private typeaheadQuery = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.typeaheadTimer !== undefined) {
        clearTimeout(this.typeaheadTimer);
      }
    });
  }

  protected readonly listId = inject(_IdGenerator).getId('bui-select-');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly selectedOption = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly selectedLabel = computed(() => {
    if (this.multiple()) {
      const chosen = this.values();
      return this.options()
        .filter((option) => chosen.includes(option.value))
        .map((option) => option.label)
        .join(', ');
    }
    return this.selectedOption()?.label ?? '';
  });
  protected readonly placeholderText = buiLabel('selectPlaceholder', this.placeholder);
  protected readonly listboxPositions = LISTBOX_POSITIONS;
  protected readonly computedClass = computed(() => cn('block', this.userClass()));

  protected isSelected(value: string): boolean {
    return this.multiple() ? this.values().includes(value) : value === this.value();
  }

  protected toggle(): void {
    if (this.open()) {
      this.close();
    } else {
      this.openList();
    }
  }

  protected select(option: SelectOption): void {
    if (option.disabled) {
      return;
    }
    if (this.multiple()) {
      const next = new Set(this.values());
      if (next.has(option.value)) {
        next.delete(option.value);
      } else {
        next.add(option.value);
      }
      this.values.set([...next]);
      this.onChange([...next]);
      return;
    }
    this.value.set(option.value);
    this.onChange(option.value);
    this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    if (!this.open()) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        this.openList();
      }
      return;
    }
    const options = this.options();
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        this.active.set(Math.min(options.length - 1, this.active() + 1));
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        this.active.set(Math.max(0, this.active() - 1));
        break;
      }
      case 'Home': {
        event.preventDefault();
        this.active.set(0);
        break;
      }
      case 'End': {
        event.preventDefault();
        this.active.set(options.length - 1);
        break;
      }
      case 'PageDown': {
        event.preventDefault();
        this.active.set(Math.min(options.length - 1, this.active() + PAGE_STEP));
        break;
      }
      case 'PageUp': {
        event.preventDefault();
        this.active.set(Math.max(0, this.active() - PAGE_STEP));
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        // Mid-typeahead, a space is part of the query ("New York"), not a selection.
        if (event.key === ' ' && this.typeaheadQuery !== '') {
          this.handleTypeahead(event);
          break;
        }
        if (options.length > 0) {
          this.select(options[this.active()]);
        }
        break;
      }
      case 'Escape': {
        event.preventDefault();
        this.close();
        break;
      }
      // Tab moves focus on (no preventDefault) but takes the listbox with it.
      case 'Tab': {
        this.close();
        break;
      }
      default: {
        this.handleTypeahead(event);
        break;
      }
    }
  }

  /**
   * ARIA listbox typeahead: printable keys accumulate for {@link TYPEAHEAD_RESET_MS} and move
   * the active option to the first non-disabled match starting with the query, searching from
   * the option after the active one (from the active one itself once the query has several
   * characters) and wrapping around. Matching is a case-insensitive
   * `startsWith` on the label; unresolvable queries are ignored.
   */
  private handleTypeahead(event: KeyboardEvent): void {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const options = this.options();
    if (options.length === 0) {
      return;
    }
    this.typeaheadQuery += event.key.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadQuery = '';
      this.typeaheadTimer = undefined;
    }, TYPEAHEAD_RESET_MS);

    const query = this.typeaheadQuery;
    // A first keystroke searches from the option after the active one (so repeating a letter
    // cycles through its matches); an accumulated query starts at the active option itself, so
    // `b` then `a` stays on `Banana` instead of skipping ahead to `Bandana`.
    const start = (this.active() + (query.length === 1 ? 1 : 0)) % options.length;
    const rotated = [...options.slice(start), ...options.slice(0, start)];
    const match = rotated.findIndex(
      (option) => !option.disabled && option.label.toLowerCase().startsWith(query),
    );
    if (match !== -1) {
      this.active.set((start + match) % options.length);
    }
  }

  // The listbox is portalled into a CDK overlay (outside the host), so we rely on the overlay's
  // own outside-click signal rather than a document listener. Clicks on the trigger are ignored
  // here so its `toggle()` isn't immediately undone (they'd otherwise both fire and fight).
  protected onOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  private openList(): void {
    // Anchor the active option on the current selection. In multiple mode the value lives in
    // `values`, so `value` stays empty and reopening would otherwise always land on option 0.
    const current = this.multiple() ? this.values()[0] : this.value();
    const index = this.options().findIndex((option) => option.value === current);
    this.active.set(index === -1 ? 0 : index);
    this.open.set(true);
  }

  private close(): void {
    if (this.open()) {
      this.onTouched();
    }
    this.open.set(false);
  }

  writeValue(value: SelectValue | null): void {
    if (this.multiple()) {
      this.values.set(Array.isArray(value) ? [...(value as readonly string[])] : []);
    } else {
      this.value.set(typeof value === 'string' ? value : '');
    }
  }

  registerOnChange(callback: (value: SelectValue) => void): void {
    this.onChange = callback;
  }

  registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
