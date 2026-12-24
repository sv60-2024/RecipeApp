// Vrste obaveštenja (iste kao na backendu).
export type NotificationType = 'CATEGORY_PROPOSAL_CREATED' | 'CATEGORY_PROPOSAL_DECIDED';

// Obaveštenje kako ga vraća backend. Ime nije "Notification",
// jer browser već ima ugrađen tip sa tim imenom.
export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
  // Stranica na koju vodi klik, npr. "/admin/proposals".
  link: string | null;
  createdAt: string;
  read: boolean;
}
