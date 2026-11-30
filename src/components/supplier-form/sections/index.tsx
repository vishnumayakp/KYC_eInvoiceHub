import type { ComponentType } from 'react';
import type { SectionCode } from '../../../types/supplierForm';
import SectionHeader from './SectionHeader';
import SectionA1 from './SectionA1';
import SectionA2 from './SectionA2';
import SectionA3 from './SectionA3';
import SectionB from './SectionB';
import SectionC from './SectionC';
import SectionD from './SectionD';
import SectionE from './SectionE';
import SectionF from './SectionF';
import SectionG from './SectionG';
import SectionH from './SectionH';

export {
  SectionHeader,
  SectionA1,
  SectionA2,
  SectionA3,
  SectionB,
  SectionC,
  SectionD,
  SectionE,
  SectionF,
  SectionG,
  SectionH,
};

/** Section I is internal (admin only) and intentionally has no supplier component. */
export const SECTION_COMPONENTS: Record<SectionCode, ComponentType> = {
  HEADER: SectionHeader,
  A1: SectionA1,
  A2: SectionA2,
  A3: SectionA3,
  B: SectionB,
  C: SectionC,
  D: SectionD,
  E: SectionE,
  F: SectionF,
  G: SectionG,
  H: SectionH,
};
