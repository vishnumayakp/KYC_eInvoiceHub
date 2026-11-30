import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AssessmentIcon from '@mui/icons-material/Assessment';
import BusinessIcon from '@mui/icons-material/Business';
import DescriptionIcon from '@mui/icons-material/Description';
import GavelIcon from '@mui/icons-material/Gavel';
import GroupsIcon from '@mui/icons-material/Groups';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ShieldIcon from '@mui/icons-material/Shield';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import type { SectionCode } from '../types/supplierForm';

export interface FormSectionDefinition {
  code: SectionCode;
  /** Short label used in chips ("Header", "A1", ...). */
  label: string;
  title: string;
  description: string;
  icon: SvgIconComponent;
}

/** Ordered list of supplier-visible sections. Section I is internal and never listed. */
export const FORM_SECTIONS: readonly FormSectionDefinition[] = [
  { code: 'HEADER', label: 'Header', title: 'Initial Information', description: 'Supplier name, recipient customer and your vendor reference.', icon: InfoOutlinedIcon },
  { code: 'A1', label: 'A1', title: 'Supplier Legal Information', description: 'Legal name, licence, tax registration and company contacts.', icon: BusinessIcon },
  { code: 'A2', label: 'A2', title: 'Registered and Business Address', description: 'Registered address and actual place of business.', icon: LocationOnIcon },
  { code: 'A3', label: 'A3', title: 'UAE e-Invoicing Information', description: 'TRN, Peppol participant and e-invoicing readiness.', icon: ReceiptLongIcon },
  { code: 'B', label: 'B', title: 'Authorised Representatives', description: 'Company head, sales, purchasing and accounts contacts.', icon: GroupsIcon },
  { code: 'C', label: 'C', title: 'Business Premises & Risk', description: 'Premises suitability and risk disclosures.', icon: ShieldIcon },
  { code: 'D', label: 'D', title: 'Business & Transaction Profile', description: 'Nature of business, volumes, currency and payment accounts.', icon: AssessmentIcon },
  { code: 'E', label: 'E', title: 'Bank Information', description: 'Bank name, UAE IBAN, SWIFT and account ownership.', icon: AccountBalanceIcon },
  { code: 'F', label: 'F', title: 'Enhanced Verification', description: 'AED 375,000 threshold and FTA enhanced verification checks.', icon: VerifiedUserIcon },
  { code: 'G', label: 'G', title: 'Documents', description: 'The 11-item supporting document checklist.', icon: DescriptionIcon },
  { code: 'H', label: 'H', title: 'Declaration & Consent', description: 'Truthfulness declaration, authorised signatory and stamp.', icon: GavelIcon },
];

export const TOTAL_SECTIONS = FORM_SECTIONS.length;

export const getSectionDefinition = (code: SectionCode): FormSectionDefinition =>
  FORM_SECTIONS.find((s) => s.code === code) ?? FORM_SECTIONS[0];

export const getSectionIndex = (code: SectionCode): number => FORM_SECTIONS.findIndex((s) => s.code === code);

export type DocumentRequirement = 'Required' | 'Conditional';

/** Section G checklist (spec 6.9). Display only in this phase. */
export const DOCUMENT_CHECKLIST: readonly { number: number; title: string; requirement: DocumentRequirement }[] = [
  { number: 1, title: 'Valid Trade / Commercial Licence', requirement: 'Required' },
  { number: 2, title: 'Certificate of Incorporation / constitutional evidence, where applicable', requirement: 'Conditional' },
  { number: 3, title: 'VAT Registration Certificate, if VAT registered', requirement: 'Conditional' },
  { number: 4, title: 'Corporate Tax Registration / TIN evidence', requirement: 'Conditional' },
  { number: 5, title: 'Authorised Representative Emirates ID or passport copy', requirement: 'Conditional' },
  { number: 6, title: 'Proof of authority of representative', requirement: 'Required' },
  { number: 7, title: 'Evidence of business address / place of business', requirement: 'Required' },
  { number: 8, title: 'Bank account evidence', requirement: 'Required' },
  { number: 9, title: 'Authorised UAE bank confirmation, where enhanced verification applies', requirement: 'Conditional' },
  { number: 10, title: 'Product / service catalogue or business profile, where available', requirement: 'Conditional' },
  { number: 11, title: 'Other supporting documents requested by recipient', requirement: 'Conditional' },
];
