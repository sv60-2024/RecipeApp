import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import * as L from 'leaflet';
import { Subscription, filter } from 'rxjs';
import { RecipeMapService } from '../../core/services/recipe-map.service';
import {
  RecipeOriginDialog,
  RecipeOriginDialogData,
} from '../../shared/components/recipe-origin-dialog/recipe-origin-dialog.component';
import { MapMode, MapRecipe } from '../../shared/models/map-recipe.model';
import { RecipeOrigin } from '../../shared/models/recipe-origin.model';

// Početni pogled: Evropa.
const START_CENTER: L.LatLngExpression = [45, 15];
const START_ZOOM = 4;

@Component({
  selector: 'app-recipe-map',
  standalone: false,
  templateUrl: './map.component.html',
  styleUrl: './map.component.css',
})
export class RecipeMap implements AfterViewInit, OnDestroy {
  private readonly recipeMapService = inject(RecipeMapService);
  private readonly dialog = inject(MatDialog);

  @ViewChild('mapContainer', { static: true })
  private readonly mapContainer!: ElementRef<HTMLDivElement>;

  protected readonly modes: { value: MapMode; label: string }[] = [
    { value: 'origin', label: 'Poreklo recepta' },
    { value: 'author-region', label: 'Region autora' },
  ];

  protected readonly mode = signal<MapMode>('origin');
  protected readonly message = signal<string | null>(null);

  private map?: L.Map;
  private readonly markers = L.layerGroup();
  private loading?: Subscription;

  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer.nativeElement).setView(START_CENTER, START_ZOOM);

    // Podloga sa OpenStreetMap servera; autorstvo mora da se prikaže na mapi.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);

    this.markers.addTo(this.map);
    this.load();
  }

  ngOnDestroy(): void {
    this.loading?.unsubscribe();
    // Leaflet drži svoje osluškivače događaja, pa se mapa uklanja kad se napusti strana.
    this.map?.remove();
  }

  changeMode(mode: MapMode): void {
    this.mode.set(mode);
    this.load();
  }

  private load(): void {
    // Ako je prethodno učitavanje još u toku, njegov odgovor više nije potreban.
    this.loading?.unsubscribe();
    this.loading = this.recipeMapService.getRecipes(this.mode()).subscribe({
      next: (recipes) => this.showRecipes(recipes),
      error: () => {
        this.markers.clearLayers();
        this.message.set('Recepti nisu učitani. Proveri da li backend radi i da li si prijavljen.');
      },
    });
  }

  private showRecipes(recipes: MapRecipe[]): void {
    this.markers.clearLayers();

    const me = currentUsername();
    const places = groupByPlace(recipes);
    for (const place of places) {
      L.marker([place[0].latitude, place[0].longitude], { icon: placeIcon(place.length) })
        .bindPopup(() => popupContent(place, me, (recipe) => this.editOrigin(recipe)))
        .addTo(this.markers);
    }

    if (places.length === 0) {
      this.message.set(
        this.mode() === 'origin'
          ? 'Još nijedan recept nema navedeno poreklo. Autor ga dodaje u režimu „Region autora”, dugmetom „Poreklo” pored svog recepta.'
          : 'Još nijedan autor recepta nema region koji može da se prikaže na mapi.',
      );
      return;
    }

    this.message.set(null);
    // Mapa se pomera i zumira tako da se vide svi markeri.
    const bounds = L.latLngBounds(places.map((place) => [place[0].latitude, place[0].longitude]));
    this.map?.fitBounds(bounds, { padding: [40, 40], maxZoom: 8 });
  }

  // Autor menja poreklo svog recepta; posle čuvanja mapa se ponovo učitava.
  private editOrigin(recipe: MapRecipe): void {
    this.dialog
      .open<RecipeOriginDialog, RecipeOriginDialogData, RecipeOrigin>(RecipeOriginDialog, {
        data: { recipeId: recipe.recipeId, recipeName: recipe.name },
        width: '480px',
      })
      .afterClosed()
      .pipe(filter((origin) => !!origin))
      .subscribe(() => {
        this.map?.closePopup();
        this.load();
      });
  }
}

// Korisničko ime prijavljenog korisnika iz JWT-a (polje "sub"), ili null ako niko nije prijavljen.
function currentUsername(): string | null {
  const token = sessionStorage.getItem('auth_token');
  if (!token) {
    return null;
  }
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub ?? null;
  } catch {
    return null;
  }
}

// Recepti sa istog mesta (npr. više autora iz Novog Sada) dele jedan marker.
function groupByPlace(recipes: MapRecipe[]): MapRecipe[][] {
  const places = new Map<string, MapRecipe[]>();
  for (const recipe of recipes) {
    const key = `${recipe.latitude.toFixed(5)},${recipe.longitude.toFixed(5)}`;
    places.set(key, [...(places.get(key) ?? []), recipe]);
  }
  return [...places.values()];
}

// Zeleni krug sa brojem recepata na tom mestu.
function placeIcon(count: number): L.DivIcon {
  return L.divIcon({
    className: 'recipe-marker',
    html: `<span>${count}</span>`,
    iconSize: [30, 30],
  });
}

// Sadržaj iskačućeg prozora pravi se preko textContent, da tekst iz baze ne može da ubaci HTML.
// Pored svojih recepata autor dobija dugme „Poreklo”.
function popupContent(
  recipes: MapRecipe[],
  me: string | null,
  onEdit: (recipe: MapRecipe) => void,
): HTMLElement {
  const box = document.createElement('div');
  box.className = 'recipe-popup';

  const title = document.createElement('strong');
  title.textContent = recipes[0].location;
  box.append(title);

  const list = document.createElement('ul');
  for (const recipe of recipes) {
    const item = document.createElement('li');
    const rating =
      recipe.averageRating === null ? '' : ` · ★ ${recipe.averageRating} (${recipe.ratingCount})`;
    item.textContent = `${recipe.name} — ${recipe.author}${rating}`;
    if (recipe.author === me) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'origin-button';
      button.textContent = 'Poreklo';
      button.addEventListener('click', () => onEdit(recipe));
      item.append(' ', button);
    }
    list.append(item);
  }
  box.append(list);

  return box;
}
