import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, filter, of, switchMap } from 'rxjs';
import { CatalogItemInput, CatalogService } from '../../../core/services/catalog.service';
import {
  ConfirmDialog,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CatalogItem } from '../../../shared/models/catalog-item.model';
import { AdminCatalog } from '../admin-catalogs';
import {
  CatalogItemDialog,
  CatalogItemDialogData,
} from '../catalog-item-dialog/catalog-item-dialog.component';

@Component({
  selector: 'app-catalog-page',
  standalone: false,
  templateUrl: './catalog-page.component.html',
  styleUrl: './catalog-page.component.css',
})
export class CatalogPage implements OnInit {
  private readonly catalogService = inject(CatalogService);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Ruta u admin-routing.module.ts kaže koji katalog ova strana prikazuje.
  protected readonly catalog: AdminCatalog = this.route.snapshot.data['catalog'];

  // Poruka iznad tabele kad učitavanje ili čuvanje ne uspe.
  protected readonly errorMessage = signal<string | null>(null);

  // Svaki put kad reload$ emituje, lista se ponovo učitava sa backenda.
  private readonly reload$ = new BehaviorSubject<void>(undefined);
  protected readonly items$ = this.reload$.pipe(
    switchMap(() =>
      this.catalogService.getAll(this.catalog.kind).pipe(
        catchError(() => {
          this.errorMessage.set(
            'Lista nije učitana. Proveri da li backend radi i da li si prijavljen.',
          );
          return of([]);
        }),
      ),
    ),
  );

  ngOnInit(): void {
    // IKS-22C: kategorija iz predloga. Predlozi (IKS-23) otvaraju ovu stranu kao
    // /admin/ingredient-categories?proposal=<naziv>, pa se forma otvara sa tim nazivom.
    const proposal = this.route.snapshot.queryParamMap.get('proposal');
    if (proposal && this.catalog.kind === 'ingredient-categories') {
      // Predlog se koristi samo jednom: uklanja se iz adrese, pa se forma otvara.
      this.router
        .navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true })
        .then(() => this.addFromProposal(proposal));
    }
  }

  add(): void {
    this.save(
      this.openForm(`Nova stavka: ${this.catalog.label}`).pipe(
        switchMap((input) => this.catalogService.create(this.catalog.kind, input)),
      ),
    );
  }

  edit(item: CatalogItem): void {
    this.save(
      this.openForm(`Izmena: ${item.name}`, item).pipe(
        switchMap((input) => this.catalogService.update(this.catalog.kind, item.id, input)),
      ),
    );
  }

  remove(item: CatalogItem): void {
    this.save(
      this.dialog
        .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
          data: {
            title: 'Brisanje',
            message: `Da li sigurno želiš da obrišeš „${item.name}”?`,
            confirmText: 'Obriši',
          },
        })
        .afterClosed()
        .pipe(
          filter((confirmed) => confirmed === true),
          switchMap(() => this.catalogService.delete(this.catalog.kind, item.id)),
        ),
    );
  }

  private addFromProposal(name: string): void {
    this.save(
      this.openForm('Nova kategorija iz predloga', undefined, name).pipe(
        switchMap((input) => this.catalogService.create(this.catalog.kind, input)),
      ),
    );
  }

  // Pokreće izmenu: ako uspe, briše staru poruku i ponovo učitava listu; ako ne uspe, prikazuje grešku.
  private save(action$: Observable<unknown>): void {
    action$.subscribe({
      next: () => {
        this.errorMessage.set(null);
        this.reload$.next();
      },
      error: (error: unknown) => this.errorMessage.set(this.describeError(error)),
    });
  }

  // Pretvara HTTP status sa backenda u poruku za administratora.
  private describeError(error: unknown): string {
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    if (status === 409) {
      return 'Nije sačuvano: stavka sa tim nazivom već postoji ili se stavka koristi u drugim podacima.';
    }
    if (status === 401 || status === 403) {
      return 'Nije sačuvano: za ovu izmenu moraš biti prijavljen kao administrator.';
    }
    return 'Nije sačuvano. Proveri da li backend radi i pokušaj ponovo.';
  }

  // Otvara formu i vraća unete podatke. Ako korisnik otkaže, dijalog vraća prazan
  // rezultat ('' ili undefined), pa filter ne propušta ništa dalje.
  private openForm(
    title: string,
    item?: CatalogItem,
    initialName?: string,
  ): Observable<CatalogItemInput> {
    // Postojeći nazivi se uzimaju sa backenda, da bi forma prijavila duplikat.
    return this.catalogService.getAll(this.catalog.kind).pipe(
      switchMap((items) =>
        this.dialog
          .open<CatalogItemDialog, CatalogItemDialogData, CatalogItemInput>(CatalogItemDialog, {
            data: {
              title,
              item,
              initialName,
              withDescription: this.catalog.columns.some((column) => column.key === 'description'),
              existingNames: items.map((existing) => existing.name),
            },
          })
          .afterClosed(),
      ),
      filter((input): input is CatalogItemInput => !!input),
    );
  }
}
