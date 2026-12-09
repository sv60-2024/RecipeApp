import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import * as L from 'leaflet';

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
  @ViewChild('mapContainer', { static: true })
  private readonly mapContainer!: ElementRef<HTMLDivElement>;

  private map?: L.Map;

  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer.nativeElement).setView(START_CENTER, START_ZOOM);

    // Podloga sa OpenStreetMap servera; autorstvo mora da se prikaže na mapi.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);
  }

  ngOnDestroy(): void {
    // Leaflet drži svoje osluškivače događaja, pa se mapa uklanja kad se napusti strana.
    this.map?.remove();
  }
}
