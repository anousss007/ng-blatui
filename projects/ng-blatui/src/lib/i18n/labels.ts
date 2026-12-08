import {
  computed,
  type EnvironmentProviders,
  inject,
  InjectionToken,
  isSignal,
  makeEnvironmentProviders,
  type Signal,
} from '@angular/core';

/**
 * Every built-in user-facing string ng-blatui renders that is *not* already a
 * component `input()` — mostly `aria-label`s on icon-only controls plus a few
 * visible micro-copy bits. Keys are namespaced by component so the same English
 * word can translate differently per context.
 *
 * Override globally with {@link provideBuiLabels} (e.g. to translate the whole
 * library once at bootstrap), or per instance via the matching component input.
 */
export interface BuiLabels {
  // back-to-top
  backToTop: string;
  // banner
  bannerDismiss: string;
  bannerAnnouncement: string;
  // cookie-consent
  cookieConsent: string;
  // pagination
  pagination: string;
  paginationMore: string;
  // resizable
  resizableHandle: string;
  // spinner
  spinnerLoading: string;
  // top-progress
  topProgressLoading: string;
  // audio-player
  audioPlayerSeek: string;
  audioPlayerPlay: string;
  audioPlayerPause: string;
  audioPlayerMute: string;
  audioPlayerUnmute: string;
  // breadcrumb
  breadcrumb: string;
  breadcrumbMore: string;
  // calendar
  calendarPreviousMonth: string;
  calendarMonth: string;
  calendarYear: string;
  calendarNextMonth: string;
  calendarWeek: string;
  // date-picker
  datePickerPlaceholder: string;
  // date-range-picker
  dateRangePickerPlaceholder: string;
  dateRangePresetToday: string;
  dateRangePresetLast7Days: string;
  dateRangePresetLast30Days: string;
  dateRangePresetThisMonth: string;
  dateRangePresetLastMonth: string;
  // datetime-picker
  datetimePickerPlaceholder: string;
  datetimePickerTime: string;
  // carousel
  carouselPrevious: string;
  carouselNext: string;
  carouselGoToSlide: string;
  // code-block
  codeBlockCopy: string;
  codeBlockCopyShort: string;
  codeBlockCopied: string;
  // color-picker
  colorPickerPick: string;
  colorPickerHex: string;
  // comparison-slider
  comparisonSliderPosition: string;
  // comparison-table
  comparisonTableIncluded: string;
  comparisonTableNotIncluded: string;
  // data-table
  dataTableSearch: string;
  dataTableSearchPlaceholder: string;
  dataTableSelectAll: string;
  dataTableSelectRow: string;
  dataTableColumns: string;
  dataTablePerPage: string;
  dataTableNoResults: string;
  dataTableRowSummary: string;
  dataTableRowsSelected: string;
  dataTablePrevious: string;
  dataTableNext: string;
  dataTablePage: string;
  dataTablePagination: string;
  // dock
  dock: string;
  // file-upload
  fileUploadDropzone: string;
  fileUploadRemove: string;
  // gantt
  ganttEmpty: string;
  // markdown-editor
  markdownEditorWrite: string;
  markdownEditorPreview: string;
  markdownEditorFormatting: string;
  // mini-cart
  miniCartTrigger: string;
  miniCart: string;
  miniCartTitle: string;
  miniCartSubtotal: string;
  // notification-center
  notificationCenter: string;
  notificationCenterUnread: string;
  notificationCenterMarkAllRead: string;
  notificationCenterEmpty: string;
  // number-input
  numberInputDecrease: string;
  numberInputIncrease: string;
  // phone-input
  phoneInputCountry: string;
  phoneInputNumber: string;
  // product-card
  productCardWishlist: string;
  productCardAddToCart: string;
  // prompt-input
  promptInputAttach: string;
  promptInputSend: string;
  // quantity-selector
  quantitySelectorDecrease: string;
  quantitySelectorIncrease: string;
  // repeater
  repeaterRemove: string;
  // rich-text-editor
  richTextEditorFormatting: string;
  // scrollspy
  scrollspy: string;
  // select
  selectPlaceholder: string;
  // sonner
  sonner: string;
  sonnerDismiss: string;
  // tags-input
  tagsInputCreate: string;
  tagsInputRemove: string;
  // theme-customizer
  themeCustomizer: string;
  themeCustomizerOpen: string;
  themeCustomizerClose: string;
  themeCustomizerTagline: string;
  themeCustomizerReset: string;
  themeCustomizerMode: string;
  themeCustomizerBaseColor: string;
  themeCustomizerAccent: string;
  themeCustomizerRadius: string;
  themeCustomizerInputStyle: string;
  themeCustomizerBodyFont: string;
  themeCustomizerHeadingFont: string;
  themeCustomizerShadow: string;
  themeCustomizerSpacing: string;
  themeCustomizerTracking: string;
  // time-field
  timeField: string;
  timeFieldHours: string;
  timeFieldMinutes: string;
  // tool-call
  toolCallArguments: string;
  toolCallResult: string;
  // tree-table
  treeTableToggle: string;
  treeTableCopy: string;
  treeTableCopied: string;
  // video
  videoPlay: string;
}

/** Built-in English defaults — used whenever no input or provider overrides a key. */
export const BUI_DEFAULT_LABELS: BuiLabels = {
  backToTop: 'Back to top',
  bannerDismiss: 'Dismiss',
  bannerAnnouncement: 'Announcement',
  cookieConsent: 'Cookie consent',
  pagination: 'pagination',
  paginationMore: 'More pages',
  resizableHandle: 'Resize panel',
  spinnerLoading: 'Loading',
  topProgressLoading: 'Page loading',
  audioPlayerSeek: 'Seek',
  audioPlayerPlay: 'Play',
  audioPlayerPause: 'Pause',
  audioPlayerMute: 'Mute',
  audioPlayerUnmute: 'Unmute',
  breadcrumb: 'breadcrumb',
  breadcrumbMore: 'More',
  calendarPreviousMonth: 'Previous month',
  calendarMonth: 'Month',
  calendarYear: 'Year',
  calendarNextMonth: 'Next month',
  calendarWeek: 'Week',
  datePickerPlaceholder: 'Pick a date',
  dateRangePickerPlaceholder: 'Pick a date range',
  dateRangePresetToday: 'Today',
  dateRangePresetLast7Days: 'Last 7 days',
  dateRangePresetLast30Days: 'Last 30 days',
  dateRangePresetThisMonth: 'This month',
  dateRangePresetLastMonth: 'Last month',
  datetimePickerPlaceholder: 'Pick date & time',
  datetimePickerTime: 'Time',
  carouselPrevious: 'Previous slide',
  carouselNext: 'Next slide',
  carouselGoToSlide: 'Go to slide',
  codeBlockCopy: 'Copy code',
  codeBlockCopyShort: 'Copy',
  codeBlockCopied: 'Copied',
  colorPickerPick: 'Pick a color',
  colorPickerHex: 'Color hex value',
  comparisonSliderPosition: 'Comparison position',
  comparisonTableIncluded: 'Included',
  comparisonTableNotIncluded: 'Not included',
  dataTableSearch: 'Search',
  dataTableSearchPlaceholder: 'Search...',
  dataTableSelectAll: 'Select all rows',
  dataTableSelectRow: 'Select row',
  dataTableColumns: 'Columns',
  dataTablePerPage: 'Rows per page',
  dataTableNoResults: 'No results.',
  dataTableRowSummary: '{count} row(s)',
  dataTableRowsSelected: '{count} selected',
  dataTablePrevious: 'Previous',
  dataTableNext: 'Next',
  dataTablePage: 'Page {page} of {total}',
  dataTablePagination: 'Pagination',
  dock: 'Dock',
  fileUploadDropzone: 'Click to upload or drag & drop',
  fileUploadRemove: 'Remove file',
  ganttEmpty: 'No tasks.',
  markdownEditorWrite: 'Write',
  markdownEditorPreview: 'Preview',
  markdownEditorFormatting: 'Formatting',
  miniCartTrigger: 'Cart',
  miniCart: 'Shopping cart',
  miniCartTitle: 'Your cart',
  miniCartSubtotal: 'Subtotal',
  notificationCenter: 'Notifications',
  notificationCenterUnread: 'Unread',
  notificationCenterMarkAllRead: 'Mark all read',
  notificationCenterEmpty: 'No notifications',
  numberInputDecrease: 'Decrease',
  numberInputIncrease: 'Increase',
  phoneInputCountry: 'Country code',
  phoneInputNumber: 'Phone number',
  productCardWishlist: 'Add to wishlist',
  productCardAddToCart: 'Add to cart',
  promptInputAttach: 'Attach file',
  promptInputSend: 'Send',
  quantitySelectorDecrease: 'Decrease quantity',
  quantitySelectorIncrease: 'Increase quantity',
  repeaterRemove: 'Remove row',
  richTextEditorFormatting: 'Formatting',
  scrollspy: 'On this page',
  selectPlaceholder: 'Select…',
  sonner: 'Notifications',
  sonnerDismiss: 'Dismiss notification',
  tagsInputCreate: 'Create',
  tagsInputRemove: 'Remove',
  themeCustomizer: 'Theme customizer',
  themeCustomizerOpen: 'Customize',
  themeCustomizerClose: 'Close',
  themeCustomizerTagline: 'Tune it live. Every preset is pure CSS variables.',
  themeCustomizerReset: 'Reset',
  themeCustomizerMode: 'Mode',
  themeCustomizerBaseColor: 'Base color',
  themeCustomizerAccent: 'Accent',
  themeCustomizerRadius: 'Radius',
  themeCustomizerInputStyle: 'Input style',
  themeCustomizerBodyFont: 'Body font',
  themeCustomizerHeadingFont: 'Heading font',
  themeCustomizerShadow: 'Shadow',
  themeCustomizerSpacing: 'Spacing',
  themeCustomizerTracking: 'Tracking',
  timeField: 'Time',
  timeFieldHours: 'hours',
  timeFieldMinutes: 'minutes',
  toolCallArguments: 'Arguments',
  toolCallResult: 'Result',
  treeTableToggle: 'Toggle row',
  treeTableCopy: 'Copy as tree',
  treeTableCopied: 'Copied',
  videoPlay: 'Play video',
};

/**
 * Everything {@link provideBuiLabels} accepts: a plain map, a signal of one, or a factory that
 * runs in an injection context and returns either — which is where a translation library's own
 * service can be injected.
 */
export type BuiLabelsSource =
  | Partial<BuiLabels>
  | Signal<Partial<BuiLabels>>
  | (() => Partial<BuiLabels> | Signal<Partial<BuiLabels>>);

/**
 * App-wide overrides for {@link BuiLabels}. Set it with {@link provideBuiLabels}.
 * Components read it through {@link buiLabel}; anything left unset falls back to
 * {@link BUI_DEFAULT_LABELS}. Holds a signal when the app provided one, so a language
 * switched at runtime reaches every label.
 */
export const BUI_LABELS = new InjectionToken<Partial<BuiLabels> | Signal<Partial<BuiLabels>>>(
  'BUI_LABELS',
);

/**
 * Provide global overrides (typically translations) for ng-blatui's built-in
 * labels. Add to your app config:
 *
 * ```ts
 * providers: [provideBuiLabels({ bannerDismiss: 'Fermer', fileUploadRemove: 'Supprimer le fichier' })]
 * ```
 *
 * Pass only the keys you want to change; the rest keep their English defaults.
 *
 * A **signal** works too, which is what keeps this open to every translation library rather than
 * to one of them — a map read once at bootstrap can never follow a language switched at runtime.
 * A factory is called once, in an injection context, so the library's own service is reachable:
 *
 * ```ts
 * provideBuiLabels(() => {
 *   const transloco = inject(TranslocoService);
 *   const lang = toSignal(transloco.langChanges$, { initialValue: transloco.getActiveLang() });
 *   return computed(() => {
 *     lang(); // re-read whenever the active language changes
 *     return { fileUploadRemove: transloco.translate('ui.remove_file') };
 *   });
 * })
 * ```
 *
 * ng-blatui knows no translation format and loads no catalogue: it takes strings that are
 * already resolved, never keys, so the catalogue stays in the app, in its own library's format.
 */
export function provideBuiLabels(source: BuiLabelsSource): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: BUI_LABELS,
      // A signal is itself a function, so it has to be recognised before the factory case.
      useFactory: (): Partial<BuiLabels> | Signal<Partial<BuiLabels>> =>
        typeof source === 'function' && !isSignal(source) ? source() : source,
    },
  ]);
}

/**
 * Resolve a label, most-specific wins:
 * per-instance input → global {@link provideBuiLabels} override → built-in English.
 *
 * Call from an injection context (a component field initializer):
 *
 * ```ts
 * readonly dismissLabel = input<string>();
 * protected readonly dismissText = buiLabel('bannerDismiss', this.dismissLabel);
 * ```
 *
 * The override is optional — components with no matching per-instance input call it with the
 * key alone:
 *
 * ```ts
 * protected readonly noResultsText = buiLabel('dataTableNoResults');
 * ```
 */
export function buiLabel(
  key: keyof BuiLabels,
  override?: Signal<string | undefined>,
): Signal<string> {
  const provided = inject(BUI_LABELS, { optional: true });
  return computed(() => {
    // Read inside the computed, so a signal of labels is tracked and a language change lands.
    const overrides = provided !== null && isSignal(provided) ? provided() : provided;
    return override?.() ?? overrides?.[key] ?? BUI_DEFAULT_LABELS[key];
  });
}

/**
 * Fill a label template's `{placeholders}` — `buiFormat('Page {page} of {total}', { page: 2,
 * total: 5 })` returns `'Page 2 of 5'`. Unknown placeholders are left as written, so a
 * translation missing a parameter degrades to honest text instead of a label with a hole.
 */
export function buiFormat(template: string, values: Record<string, string | number>): string {
  return template.replaceAll(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}
