import { EBA } from '../engine/types';
import ebaData from '../../../data/ebas/dit-vphs-ama-2022-2026.json';

/** All available EBAs bundled at build time. */
const EBAS: EBA[] = [ebaData as EBA];

/** Get all available EBAs. */
export function getAllEBAs(): EBA[] {
  return EBAS;
}

/** Get an EBA by its ID. */
export function getEBAById(id: string): EBA | undefined {
  return EBAS.find(eba => eba.id === id);
}

/** Get classifications for an EBA. */
export function getClassifications(ebaId: string) {
  const eba = getEBAById(ebaId);
  return eba?.classifications || [];
}
