export const evidenceLabels = {
  cnic_front: 'CNIC · front', cnic_back: 'CNIC · back', student_card_front: 'Student card · front',
  student_card_back: 'Student card · back', address_proof: 'Supporting address evidence',
} as const;
export type EvidenceKind = keyof typeof evidenceLabels;
export type EvidencePhoto = { uri: string; width: number; height: number; size: number; blob?: Blob; ownedUris?: string[] };
export type EvidenceMap = Partial<Record<EvidenceKind, EvidencePhoto>>;
export class EvidenceInputError extends Error {}
export const requiredEvidence = (hasBack: boolean): EvidenceKind[] => [
  'cnic_front', 'cnic_back', 'student_card_front', ...(hasBack ? ['student_card_back' as const] : []), 'address_proof',
];
