import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CatalogItem } from '../../shared/models/catalog-item.model';

export type CatalogKind =
  'meal-types' | 'dish-types' | 'diet-types' | 'ingredient-categories' | 'allergens';

// Podaci koje korisnik šalje kad dodaje ili menja stavku (id dodeljuje server).
export type CatalogItemInput = Omit<CatalogItem, 'id'>;

const API_URL = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  // Liste može da čita svaki prijavljen korisnik.
  getAll(kind: CatalogKind): Observable<CatalogItem[]> {
    return this.http.get<CatalogItem[]>(`${API_URL}/catalogs/${kind}`, {
      headers: this.authHeaders(),
    });
  }

  // Izmene idu na /admin putanje, koje backend dozvoljava samo administratoru.
  create(kind: CatalogKind, input: CatalogItemInput): Observable<CatalogItem> {
    return this.http.post<CatalogItem>(`${API_URL}/admin/catalogs/${kind}`, input, {
      headers: this.authHeaders(),
    });
  }

  update(kind: CatalogKind, id: number, input: CatalogItemInput): Observable<CatalogItem> {
    return this.http.put<CatalogItem>(`${API_URL}/admin/catalogs/${kind}/${id}`, input, {
      headers: this.authHeaders(),
    });
  }

  delete(kind: CatalogKind, id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/admin/catalogs/${kind}/${id}`, {
      headers: this.authHeaders(),
    });
  }

  // JWT koji čuva prijava (isti ključ koristi i profil). Bez tokena se šalje zahtev bez zaglavlja.
  private authHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('auth_token');
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
