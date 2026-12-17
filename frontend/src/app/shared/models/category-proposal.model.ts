// Stanje predloga nove kategorije namirnica (isto kao na backendu).
export type ProposalStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'RECLASSIFIED';

// Tekst stanja za prikaz.
export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  PENDING: 'Waiting for a decision',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  RECLASSIFIED: 'Moved to another category',
};

// Predlog kako ga vraća backend.
export interface CategoryProposal {
  id: number;
  ingredientId: number;
  ingredientName: string;
  currentCategory: string | null;
  proposedName: string;
  explanation: string | null;
  proposer: string;
  status: ProposalStatus;
  resultCategory: string | null;
  adminComment: string | null;
  createdAt: string;
  decidedAt: string | null;
}

// Ono što korisnik šalje.
export interface CategoryProposalRequest {
  ingredientId: number;
  proposedName: string;
  explanation: string;
}

// Odluka administratora; koja polja se šalju zavisi od odluke.
export interface ProposalDecision {
  categoryName?: string;
  categoryId?: number;
  comment?: string;
}
