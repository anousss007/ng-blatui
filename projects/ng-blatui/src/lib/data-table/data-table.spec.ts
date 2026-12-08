import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { provideBuiLabels } from '../i18n/labels';

import { BuiDataTable, BuiDataTableToolbar, type DataTableColumn } from './data-table';

@Component({
  imports: [BuiDataTable],
  template: `<bui-data-table [columns]="columns" [rows]="rows" [pageSize]="5" />`,
})
class TestHost {
  readonly columns: DataTableColumn[] = [
    { key: 'name', label: 'Name' },
    { key: 'role', label: 'Role' },
  ];
  readonly rows = Array.from({ length: 8 }, (_, index) => ({
    name: `Person ${index}`,
    role: 'Member',
  }));
}

@Component({
  imports: [BuiDataTable, BuiDataTableToolbar],
  template: `
    <bui-data-table
      [columns]="columns"
      [rows]="rows"
      [searchable]="false"
      [selectable]="false"
      [toggleableColumns]="true"
      [perPageOptions]="[2, 5]"
      [pageSize]="5"
    >
      <button buiDataTableToolbar type="button">Export</button>
    </bui-data-table>
  `,
})
class ToolbarHost {
  readonly columns: DataTableColumn[] = [
    { key: 'name', label: 'Name', hideable: false },
    { key: 'role', label: 'Role' },
  ];
  readonly rows = Array.from({ length: 8 }, (_, index) => ({
    name: `Person ${index}`,
    role: 'Member',
  }));
}

@Component({
  imports: [BuiDataTable],
  template: `<bui-data-table [columns]="columns" [rows]="[]" [searchable]="false" />`,
})
class BareHost {
  readonly columns: DataTableColumn[] = [{ key: 'name', label: 'Name' }];
}

describe('BuiDataTable', () => {
  it('paginates and searches rows', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('tbody tr')).toHaveLength(5); // page size

    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Person 3';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(root.textContent).toContain('Person 3');
  });

  it('leaves the toolbar row out when nothing wants to be in it', () => {
    const fixture = TestBed.createComponent(BareHost);
    fixture.detectChanges();
    // jsdom carries no Tailwind, so the class is the assertion here; the e2e layout suite is
    // where the row's computed display is checked in a real browser.
    const toolbar = (fixture.nativeElement as HTMLElement).querySelector('div')!;
    expect(toolbar.className).toBe('hidden');
  });

  it('shows the toolbar for projected content and the built-in controls', () => {
    const fixture = TestBed.createComponent(ToolbarHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const toolbar = root.querySelector<HTMLElement>(
      '[data-slot="data-table-toolbar"]',
    )!.parentElement!;
    expect(toolbar.className).not.toContain('hidden');
    expect(toolbar.textContent).toContain('Export');
    expect(toolbar.querySelector('select')).not.toBeNull();
  });

  it('re-pages the rows when the page size changes', () => {
    const fixture = TestBed.createComponent(ToolbarHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('tbody tr')).toHaveLength(5);

    const perPage = root.querySelector<HTMLSelectElement>('select')!;
    perPage.value = '2';
    perPage.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('stops rendering a column the menu hides, and keeps a non-hideable one', () => {
    const fixture = TestBed.createComponent(ToolbarHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('thead th')).toHaveLength(2);

    const trigger = root.querySelector<HTMLButtonElement>('[aria-haspopup="true"]')!;
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    // Only the hideable column is on offer: `hideable: false` keeps Name out of the menu.
    const menu = document.querySelector<HTMLElement>('[role="group"]')!;
    const boxes = menu.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(boxes).toHaveLength(1);
    expect(menu.textContent).toContain('Role');

    boxes[0].click();
    fixture.detectChanges();
    expect(root.querySelectorAll('thead th')).toHaveLength(1);
    // The cell is not rendered, not merely hidden.
    expect(root.querySelector('tbody tr')?.textContent).not.toContain('Member');

    fixture.destroy();
  });

  it('sorts a column and exposes the state through aria-sort', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const headers = root.querySelectorAll('thead th');
    const nameButton = headers[1].querySelector('button')!;
    expect(nameButton).not.toBeNull();
    expect(headers[1].getAttribute('aria-sort')).toBeNull();

    nameButton.click();
    fixture.detectChanges();
    expect(headers[1].getAttribute('aria-sort')).toBe('ascending');
    expect(root.querySelector('tbody tr')?.textContent).toContain('Person 0');

    nameButton.click();
    fixture.detectChanges();
    expect(headers[1].getAttribute('aria-sort')).toBe('descending');
    expect(root.querySelector('tbody tr')?.textContent).toContain('Person 7');
    // The other sortable header carries no sort state.
    expect(headers[2].getAttribute('aria-sort')).toBeNull();
    // The arrow glyph is decoration; aria-sort carries the state to assistive tech.
    expect(nameButton.querySelector('span[aria-hidden="true"]')).not.toBeNull();
  });

  it('resets to the first page when a new query narrows the results', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const next = root.querySelectorAll('nav button')[1] as HTMLButtonElement;
    next.click();
    fixture.detectChanges();
    expect(root.querySelector('tbody tr')?.textContent).toContain('Person 5');
    expect(root.querySelector('nav')!.textContent).toContain('Page 2 of 2');

    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Person 3';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelector('tbody tr')?.textContent).toContain('Person 3');
    expect(root.querySelector('nav')!.textContent).toContain('Page 1 of 1');
  });

  it('tracks row selection in the summary and on the rows', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('8 row(s)');

    const firstRow = root.querySelector('tbody tr')!;
    const checkbox = firstRow.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    checkbox.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('8 row(s), 1 selected');
    expect(firstRow.getAttribute('aria-selected')).toBe('true');

    const selectAll = root.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
    expect(selectAll.indeterminate).toBe(true);
    selectAll.click();
    fixture.detectChanges();
    expect(selectAll.indeterminate).toBe(false);
    // Select-all picks every filtered row, not only the ones on the page.
    expect(root.textContent).toContain('8 row(s), 8 selected');
  });

  it('localizes the built-in copy through the label catalogue', () => {
    TestBed.configureTestingModule({
      providers: [
        provideBuiLabels({
          dataTableSearchPlaceholder: 'Filtrer…',
          dataTableRowSummary: '{count} ligne(s)',
          dataTableRowsSelected: '{count} sélectionnée(s)',
          dataTablePrevious: 'Précédent',
          dataTableNext: 'Suivant',
          dataTablePage: 'Page {page} sur {total}',
          dataTablePagination: 'Pagination',
        }),
      ],
    });
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector<HTMLInputElement>('input[type="search"]')!.placeholder).toBe(
      'Filtrer…',
    );
    expect(root.textContent).toContain('8 ligne(s)');

    const nav = root.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Pagination');
    const buttons = nav.querySelectorAll('button');
    expect(buttons[0].textContent.trim()).toBe('Précédent');
    expect(buttons[0].disabled).toBe(true); // page 1
    expect(buttons[1].textContent.trim()).toBe('Suivant');
    expect(nav.textContent).toContain('Page 1 sur 2');

    buttons[1].click();
    fixture.detectChanges();
    expect(nav.textContent).toContain('Page 2 sur 2');
    expect(root.querySelectorAll('tbody tr')).toHaveLength(3); // 8 rows at 5 per page
    expect(buttons[1].disabled).toBe(true);
  });

  it('localizes the empty state', () => {
    TestBed.configureTestingModule({
      providers: [provideBuiLabels({ dataTableNoResults: 'Aucun résultat.' })],
    });
    const fixture = TestBed.createComponent(BareHost);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Aucun résultat.');
  });
});
