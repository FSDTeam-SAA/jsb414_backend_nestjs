export type FieldGroup =
  | 'Property & Lead Information'
  | 'Foreclosure & Distress Information'
  | 'Financial Information'
  | 'Property Owner Information'
  | 'Phone & DNC Information'
  | 'Email Information'
  | 'Verification & Lead Quality'
  | 'Platform / Legacy Fields';

export interface CanonicalFieldDef {
  key: string;
  label: string;
  group: FieldGroup;
  backendTarget: string;
  exactTokens: string[];
  strippedAliases?: string[];
  isDate?: boolean;
  isCurrencyOrInt?: boolean;
  isPercent?: boolean;
}

export interface ColumnMappingResult {
  key: string;
  label: string;
  group: FieldGroup;
  backendTarget: string;
  matchedHeader: string | null;
  status: 'mapped' | 'missing';
}

export interface CellPhoneDetail {
  slot: number;
  number: string;
  dnc: boolean | null;
  rawDnc: string | null;
}

export interface LandlinePhoneDetail {
  slot: number;
  number: string;
}

export interface PhoneDetailsPayload {
  cells: CellPhoneDetail[];
  landlines: LandlinePhoneDetail[];
  additionalCells: string[];
}

export interface ParsedSpreadsheetRow {
  rowNumber: number;
  rawCategory?: string;
  firstName?: string;
  lastName?: string;
  propertyAddress?: string;
  unitNumber?: string;
  city?: string;
  county?: string;
  state?: string;
  zipcode?: string;
  propertyType?: string;
  propertyImage?: string;
  estValue?: number;
  estEquity?: number;
  mortgageBalance?: number;
  saleDate?: Date;
  stage?: string;
  mortgageInformation?: string;
  phoneNumbers: string[];
  emailAddresses: string[];
  source?: string;
  availability: 'SHARED' | 'EXCLUSIVE' | 'BOTH';
  sharedLimit?: number;
  status: string;
  priority?: string;
  apn?: string;
  yearBuilt?: number;
  whyCall?: string;
  nodRecorded?: Date;
  currentDocDate?: Date;
  pastDueAmount?: number;
  defaultedLoanAmount?: number;
  equityPercent?: number;
  loanAmount?: number;
  interestRate?: number;
  assessedValue?: number;
  owner2FirstName?: string;
  owner2LastName?: string;
  ownerAsRecorded?: string;
  mailAddress?: string;
  mailCity?: string;
  mailState?: string;
  mailZip?: string;
  addressCheck?: string;
  dial1Reaches?: string;
  leadLabel?: string;
  phoneDetails: PhoneDetailsPayload;
  topContact?: string;
  owner1Match?: string;
  owner2Match?: string;
  owner1Relationship?: string;
  foundOwner1Name?: string;
  foundOwner2Name?: string;
  ownerAge?: string;
  relativesWithAges?: string;
  unprovenCells?: string;
  gradeReason?: string;
  mappedValues: Record<string, string>;
}

export interface ParsedSpreadsheetResult {
  sheetName: string;
  totalRows: number;
  detectedHeaders: string[];
  columnMappings: ColumnMappingResult[];
  legacyMappings: ColumnMappingResult[];
  matchedLegacyColumns: Array<{ header: string; fieldKey: string; backendTarget: string }>;
  unmatchedHeaders: string[];
  rows: ParsedSpreadsheetRow[];
}

// All 62 canonical fields from the client's reference spreadsheet
export const SPREADSHEET_62_FIELD_DEFS: CanonicalFieldDef[] = [
  // Property & Lead Information (1-8)
  { key: 'priority', label: 'Priority', group: 'Property & Lead Information', backendTarget: 'priority', exactTokens: ['priority'], strippedAliases: ['priority'] },
  { key: 'status', label: 'Status', group: 'Property & Lead Information', backendTarget: 'status', exactTokens: ['status'], strippedAliases: ['status', 'leadstatus'] },
  { key: 'apn', label: 'APN', group: 'Property & Lead Information', backendTarget: 'apn', exactTokens: ['apn'], strippedAliases: ['apn', 'parcelnumber', 'assessorparcelnumber'] },
  { key: 'siteAddress', label: 'Site Address', group: 'Property & Lead Information', backendTarget: 'propertyAddress', exactTokens: ['site address', 'property address', 'propertyaddress'], strippedAliases: ['siteaddress', 'propertyaddress', 'streetaddress', 'address', 'street'] },
  { key: 'city', label: 'City', group: 'Property & Lead Information', backendTarget: 'city', exactTokens: ['city', 'site city', 'property city'], strippedAliases: ['city', 'sitecity', 'propertycity'] },
  { key: 'zip', label: 'ZIP', group: 'Property & Lead Information', backendTarget: 'zipcode', exactTokens: ['zip', 'zipcode', 'zip code', 'site zip'], strippedAliases: ['zip', 'zipcode', 'postalcode', 'sitezip'] },
  { key: 'type', label: 'Type', group: 'Property & Lead Information', backendTarget: 'propertyType', exactTokens: ['type', 'property type', 'propertytype'], strippedAliases: ['type', 'propertytype'] },
  { key: 'yearBuilt', label: 'Year Built', group: 'Property & Lead Information', backendTarget: 'yearBuilt', exactTokens: ['year built', 'yearbuilt'], strippedAliases: ['yearbuilt'], isCurrencyOrInt: true },

  // Foreclosure & Distress Information (9-13)
  { key: 'whyCall', label: 'Why Call', group: 'Foreclosure & Distress Information', backendTarget: 'whyCall (+ stage)', exactTokens: ['why call', 'whycall'], strippedAliases: ['whycall'] },
  { key: 'nodRecorded', label: 'NOD Recorded', group: 'Foreclosure & Distress Information', backendTarget: 'nodRecorded (+ saleDate)', exactTokens: ['nod recorded', 'nodrecorded'], strippedAliases: ['nodrecorded', 'noddate'], isDate: true },
  { key: 'currentDocDate', label: 'Current Doc Date', group: 'Foreclosure & Distress Information', backendTarget: 'currentDocDate (+ saleDate)', exactTokens: ['current doc date', 'currentdocdate'], strippedAliases: ['currentdocdate', 'docdate'], isDate: true },
  { key: 'pastDue', label: 'Past Due $', group: 'Foreclosure & Distress Information', backendTarget: 'pastDueAmount', exactTokens: ['past due $', 'past due', 'pastdue'], strippedAliases: ['pastdue', 'pastdueamount'], isCurrencyOrInt: true },
  { key: 'defaultedLoan', label: 'Defaulted Loan $', group: 'Foreclosure & Distress Information', backendTarget: 'defaultedLoanAmount (+ mortgageBalance)', exactTokens: ['defaulted loan $', 'defaulted loan', 'defaultedloan'], strippedAliases: ['defaultedloan', 'defaultedloanamount'], isCurrencyOrInt: true },

  // Financial Information (14-19)
  { key: 'estValue', label: 'Est. Value', group: 'Financial Information', backendTarget: 'estValue', exactTokens: ['est. value', 'est value', 'estimated value', 'estvalue'], strippedAliases: ['estvalue', 'estimatedvalue', 'value'], isCurrencyOrInt: true },
  { key: 'equityDollar', label: 'Equity $', group: 'Financial Information', backendTarget: 'estEquity', exactTokens: ['equity $', 'equity dollar', 'est. equity', 'est equity', 'estequity', 'estimated equity'], strippedAliases: ['estequity', 'estimatedequity', 'equitydollar', 'equityamount'], isCurrencyOrInt: true },
  { key: 'equityPercent', label: 'Equity %', group: 'Financial Information', backendTarget: 'equityPercent', exactTokens: ['equity %', 'equity percent', 'equity percentage', 'equity pct'], strippedAliases: ['equitypercent', 'equitypercentage', 'equitypct'], isPercent: true },
  { key: 'loanAmount', label: 'Loan Amount', group: 'Financial Information', backendTarget: 'loanAmount (+ mortgageBalance)', exactTokens: ['loan amount', 'loanamount'], strippedAliases: ['loanamount'], isCurrencyOrInt: true },
  { key: 'interestRate', label: 'Interest Rate', group: 'Financial Information', backendTarget: 'interestRate', exactTokens: ['interest rate', 'interestrate'], strippedAliases: ['interestrate', 'rate'], isPercent: true },
  { key: 'assessedDollar', label: 'Assessed $', group: 'Financial Information', backendTarget: 'assessedValue', exactTokens: ['assessed $', 'assessed', 'assessed value'], strippedAliases: ['assessed', 'assessedvalue', 'assessedamount'], isCurrencyOrInt: true },

  // Property Owner Information (20-31)
  { key: 'owner1First', label: 'Owner 1 First', group: 'Property Owner Information', backendTarget: 'firstName', exactTokens: ['owner 1 first', 'owner1 first', 'first name', 'firstname'], strippedAliases: ['owner1first', 'owner1firstname', 'firstname'] },
  { key: 'owner1Last', label: 'Owner 1 Last', group: 'Property Owner Information', backendTarget: 'lastName', exactTokens: ['owner 1 last', 'owner1 last', 'last name', 'lastname'], strippedAliases: ['owner1last', 'owner1lastname', 'lastname'] },
  { key: 'owner2First', label: 'Owner 2 First', group: 'Property Owner Information', backendTarget: 'owner2FirstName', exactTokens: ['owner 2 first', 'owner2 first'], strippedAliases: ['owner2first', 'owner2firstname'] },
  { key: 'owner2Last', label: 'Owner 2 Last', group: 'Property Owner Information', backendTarget: 'owner2LastName', exactTokens: ['owner 2 last', 'owner2 last'], strippedAliases: ['owner2last', 'owner2lastname'] },
  { key: 'ownerAsRecorded', label: 'Owner (as recorded)', group: 'Property Owner Information', backendTarget: 'ownerAsRecorded', exactTokens: ['owner (as recorded)', 'owner as recorded'], strippedAliases: ['ownerasrecorded'] },
  { key: 'mailAddress', label: 'Mail Address', group: 'Property Owner Information', backendTarget: 'mailAddress', exactTokens: ['mail address', 'mailing address'], strippedAliases: ['mailaddress', 'mailingaddress'] },
  { key: 'mailCity', label: 'Mail City', group: 'Property Owner Information', backendTarget: 'mailCity', exactTokens: ['mail city', 'mailing city'], strippedAliases: ['mailcity', 'mailingcity'] },
  { key: 'mailState', label: 'Mail State', group: 'Property Owner Information', backendTarget: 'mailState', exactTokens: ['mail state', 'mailing state'], strippedAliases: ['mailstate', 'mailingstate'] },
  { key: 'mailZip', label: 'Mail ZIP', group: 'Property Owner Information', backendTarget: 'mailZip', exactTokens: ['mail zip', 'mail zipcode', 'mailing zip'], strippedAliases: ['mailzip', 'mailzipcode', 'mailingzip'] },
  { key: 'addressCheck', label: 'Address Check', group: 'Property Owner Information', backendTarget: 'addressCheck', exactTokens: ['address check'], strippedAliases: ['addresscheck'] },
  { key: 'dial1Reaches', label: 'Dial 1 Reaches', group: 'Property Owner Information', backendTarget: 'dial1Reaches', exactTokens: ['dial 1 reaches', 'dial1 reaches'], strippedAliases: ['dial1reaches'] },
  { key: 'lead', label: 'Lead', group: 'Property Owner Information', backendTarget: 'leadLabel', exactTokens: ['lead'], strippedAliases: ['leadlabel'] },

  // Phone & DNC Information (32-46)
  { key: 'cell1', label: 'Cell 1', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.cells[0]', exactTokens: ['cell 1', 'cell1'], strippedAliases: ['cell1'] },
  { key: 'cell1Dnc', label: 'Cell 1 DNC?', group: 'Phone & DNC Information', backendTarget: 'phoneDetails.cells[0].dnc', exactTokens: ['cell 1 dnc?', 'cell 1 dnc', 'cell1 dnc?', 'cell1 dnc'], strippedAliases: ['cell1dnc'] },
  { key: 'cell2', label: 'Cell 2', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.cells[1]', exactTokens: ['cell 2', 'cell2'], strippedAliases: ['cell2'] },
  { key: 'cell2Dnc', label: 'Cell 2 DNC?', group: 'Phone & DNC Information', backendTarget: 'phoneDetails.cells[1].dnc', exactTokens: ['cell 2 dnc?', 'cell 2 dnc', 'cell2 dnc?', 'cell2 dnc'], strippedAliases: ['cell2dnc'] },
  { key: 'cell3', label: 'Cell 3', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.cells[2]', exactTokens: ['cell 3', 'cell3'], strippedAliases: ['cell3'] },
  { key: 'cell3Dnc', label: 'Cell 3 DNC?', group: 'Phone & DNC Information', backendTarget: 'phoneDetails.cells[2].dnc', exactTokens: ['cell 3 dnc?', 'cell 3 dnc', 'cell3 dnc?', 'cell3 dnc'], strippedAliases: ['cell3dnc'] },
  { key: 'cell4', label: 'Cell 4', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.cells[3]', exactTokens: ['cell 4', 'cell4'], strippedAliases: ['cell4'] },
  { key: 'cell4Dnc', label: 'Cell 4 DNC?', group: 'Phone & DNC Information', backendTarget: 'phoneDetails.cells[3].dnc', exactTokens: ['cell 4 dnc?', 'cell 4 dnc', 'cell4 dnc?', 'cell4 dnc'], strippedAliases: ['cell4dnc'] },
  { key: 'cell5', label: 'Cell 5', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.cells[4]', exactTokens: ['cell 5', 'cell5'], strippedAliases: ['cell5'] },
  { key: 'cell5Dnc', label: 'Cell 5 DNC?', group: 'Phone & DNC Information', backendTarget: 'phoneDetails.cells[4].dnc', exactTokens: ['cell 5 dnc?', 'cell 5 dnc', 'cell5 dnc?', 'cell5 dnc'], strippedAliases: ['cell5dnc'] },
  { key: 'landline1', label: 'Landline 1', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.landlines[0]', exactTokens: ['landline 1', 'landline1'], strippedAliases: ['landline1'] },
  { key: 'landline2', label: 'Landline 2', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.landlines[1]', exactTokens: ['landline 2', 'landline2'], strippedAliases: ['landline2'] },
  { key: 'landline3', label: 'Landline 3', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.landlines[2]', exactTokens: ['landline 3', 'landline3'], strippedAliases: ['landline3'] },
  { key: 'landline4', label: 'Landline 4', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.landlines[3]', exactTokens: ['landline 4', 'landline4'], strippedAliases: ['landline4'] },
  { key: 'landline5', label: 'Landline 5', group: 'Phone & DNC Information', backendTarget: 'phoneNumbers + phoneDetails.landlines[4]', exactTokens: ['landline 5', 'landline5'], strippedAliases: ['landline5'] },

  // Email Information & Additional Cells (47-52)
  { key: 'email1', label: 'Email 1', group: 'Email Information', backendTarget: 'emailAddresses[0]', exactTokens: ['email 1', 'email1'], strippedAliases: ['email1'] },
  { key: 'email2', label: 'Email 2', group: 'Email Information', backendTarget: 'emailAddresses[1]', exactTokens: ['email 2', 'email2'], strippedAliases: ['email2'] },
  { key: 'email3', label: 'Email 3', group: 'Email Information', backendTarget: 'emailAddresses[2]', exactTokens: ['email 3', 'email3'], strippedAliases: ['email3'] },
  { key: 'email4', label: 'Email 4', group: 'Email Information', backendTarget: 'emailAddresses[3]', exactTokens: ['email 4', 'email4'], strippedAliases: ['email4'] },
  { key: 'email5', label: 'Email 5', group: 'Email Information', backendTarget: 'emailAddresses[4]', exactTokens: ['email 5', 'email5'], strippedAliases: ['email5'] },
  { key: 'additionalCells', label: 'Additional Cells', group: 'Email Information', backendTarget: 'phoneNumbers + phoneDetails.additionalCells', exactTokens: ['additional cells', 'additionalcells'], strippedAliases: ['additionalcells', 'additionalphones'] },

  // Verification & Lead Quality (53-62)
  { key: 'topContact', label: 'Top Contact', group: 'Verification & Lead Quality', backendTarget: 'topContact', exactTokens: ['top contact', 'topcontact'], strippedAliases: ['topcontact'] },
  { key: 'owner1Match', label: 'Owner 1 Match', group: 'Verification & Lead Quality', backendTarget: 'owner1Match', exactTokens: ['owner 1 match', 'owner1 match'], strippedAliases: ['owner1match'] },
  { key: 'owner2Match', label: 'Owner 2 Match', group: 'Verification & Lead Quality', backendTarget: 'owner2Match', exactTokens: ['owner 2 match', 'owner2 match'], strippedAliases: ['owner2match'] },
  { key: 'owner1Relationship', label: 'Owner 1 Relationship', group: 'Verification & Lead Quality', backendTarget: 'owner1Relationship', exactTokens: ['owner 1 relationship', 'owner1 relationship'], strippedAliases: ['owner1relationship'] },
  { key: 'foundOwner1Name', label: 'Found Owner 1 Name', group: 'Verification & Lead Quality', backendTarget: 'foundOwner1Name', exactTokens: ['found owner 1 name', 'found owner1 name'], strippedAliases: ['foundowner1name'] },
  { key: 'foundOwner2Name', label: 'Found Owner 2 Name', group: 'Verification & Lead Quality', backendTarget: 'foundOwner2Name', exactTokens: ['found owner 2 name', 'found owner2 name'], strippedAliases: ['foundowner2name'] },
  { key: 'ownerAge', label: 'Owner Age', group: 'Verification & Lead Quality', backendTarget: 'ownerAge', exactTokens: ['owner age', 'ownerage'], strippedAliases: ['ownerage'] },
  { key: 'relativesWithAges', label: 'Relatives (with ages)', group: 'Verification & Lead Quality', backendTarget: 'relativesWithAges', exactTokens: ['relatives (with ages)', 'relatives with ages'], strippedAliases: ['relativeswithages', 'relatives'] },
  { key: 'unprovenCells', label: 'Unproven Cells', group: 'Verification & Lead Quality', backendTarget: 'unprovenCells', exactTokens: ['unproven cells', 'unprovencells'], strippedAliases: ['unprovencells'] },
  { key: 'gradeReason', label: 'Grade Reason', group: 'Verification & Lead Quality', backendTarget: 'gradeReason', exactTokens: ['grade reason', 'gradereason'], strippedAliases: ['gradereason'] },
];

// 9 unique platform/legacy columns not present in the 62 client fields
export const LEGACY_EXTRA_FIELD_DEFS: CanonicalFieldDef[] = [
  { key: 'category', label: 'Category', group: 'Platform / Legacy Fields', backendTarget: 'categoryId', exactTokens: ['category', 'categoryid', 'category_id'], strippedAliases: ['category', 'categoryid'] },
  { key: 'state', label: 'State', group: 'Platform / Legacy Fields', backendTarget: 'state', exactTokens: ['state', 'site state', 'property state'], strippedAliases: ['state', 'sitestate', 'propertystate'] },
  { key: 'county', label: 'County', group: 'Platform / Legacy Fields', backendTarget: 'county', exactTokens: ['county'], strippedAliases: ['county'] },
  { key: 'unitNumber', label: 'Unit Number', group: 'Platform / Legacy Fields', backendTarget: 'unitNumber', exactTokens: ['unit number', 'unitnumber', 'unit', 'apt'], strippedAliases: ['unitnumber', 'unit', 'apt'] },
  { key: 'mortgageInformation', label: 'Mortgage Information', group: 'Platform / Legacy Fields', backendTarget: 'mortgageInformation', exactTokens: ['mortgage information', 'mortgageinformation', 'mortgage'], strippedAliases: ['mortgageinformation', 'mortgage'] },
  { key: 'availability', label: 'Availability', group: 'Platform / Legacy Fields', backendTarget: 'availability', exactTokens: ['availability'], strippedAliases: ['availability'] },
  { key: 'sharedLimit', label: 'Shared Limit', group: 'Platform / Legacy Fields', backendTarget: 'sharedLimit', exactTokens: ['shared limit', 'sharedlimit'], strippedAliases: ['sharedlimit'], isCurrencyOrInt: true },
  { key: 'source', label: 'Source', group: 'Platform / Legacy Fields', backendTarget: 'source', exactTokens: ['source'], strippedAliases: ['source'] },
  { key: 'propertyImage', label: 'Property Image', group: 'Platform / Legacy Fields', backendTarget: 'propertyImage', exactTokens: ['property image', 'propertyimage', 'image', 'image url', 'imageurl'], strippedAliases: ['propertyimage', 'image', 'imageurl'] },
];

// Legacy alias columns accepted silently for old 19-column spreadsheets without duplicating UI rows
const LEGACY_ALIAS_FIELD_DEFS: CanonicalFieldDef[] = [
  { key: 'saleDate', label: 'Sale Date', group: 'Platform / Legacy Fields', backendTarget: 'saleDate', exactTokens: ['sale date', 'saledate', 'auction date', 'auctiondate', 'date'], strippedAliases: ['saledate', 'auctiondate', 'date'], isDate: true },
  { key: 'stage', label: 'Stage', group: 'Platform / Legacy Fields', backendTarget: 'stage', exactTokens: ['stage', 'foreclosure stage', 'foreclosurestage'], strippedAliases: ['stage', 'foreclosurestage'] },
  { key: 'mortgageBalance', label: 'Mortgage Balance', group: 'Platform / Legacy Fields', backendTarget: 'mortgageBalance', exactTokens: ['mortgage balance', 'mortgagebalance', 'loan balance'], strippedAliases: ['mortgagebalance', 'loanbalance'], isCurrencyOrInt: true },
  { key: 'phoneNumbers', label: 'Phone Numbers', group: 'Platform / Legacy Fields', backendTarget: 'phoneNumbers', exactTokens: ['phone numbers', 'phonenumbers', 'phones', 'phone', 'phone number'], strippedAliases: ['phonenumbers', 'phones', 'phone', 'phonenumber'] },
  { key: 'emailAddresses', label: 'Email Addresses', group: 'Platform / Legacy Fields', backendTarget: 'emailAddresses', exactTokens: ['email addresses', 'emailaddresses', 'emails', 'email', 'email address'], strippedAliases: ['emailaddresses', 'emails', 'email', 'emailaddress'] },
];

function normalizeToken(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, ' ');
}

function stripAlnum(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function matchHeaderToDef(
  headers: string[],
  defs: CanonicalFieldDef[],
  claimedColumns: Set<number>,
): Map<string, { colIdx: number; header: string }> {
  const matched = new Map<string, { colIdx: number; header: string }>();

  // Pass 1: exact normalized token match (prevents Equity $ vs Equity % collision)
  for (const def of defs) {
    for (let c = 0; c < headers.length; c++) {
      if (claimedColumns.has(c)) continue;
      const token = normalizeToken(headers[c]);
      if (token && def.exactTokens.includes(token)) {
        matched.set(def.key, { colIdx: c, header: headers[c] });
        claimedColumns.add(c);
        break;
      }
    }
  }

  // Pass 2: stripped alphanumeric alias fallback for remaining unmatched defs
  for (const def of defs) {
    if (matched.has(def.key)) continue;
    const aliases = def.strippedAliases || [];
    for (let c = 0; c < headers.length; c++) {
      if (claimedColumns.has(c)) continue;
      const stripped = stripAlnum(headers[c]);
      if (stripped && aliases.includes(stripped)) {
        matched.set(def.key, { colIdx: c, header: headers[c] });
        claimedColumns.add(c);
        break;
      }
    }
  }

  // Pass 3: legacy 'equity' fallback only when neither Equity $ nor Equity % claimed it
  if (!matched.has('equityDollar')) {
    for (let c = 0; c < headers.length; c++) {
      if (claimedColumns.has(c)) continue;
      if (stripAlnum(headers[c]) === 'equity') {
        matched.set('equityDollar', { colIdx: c, header: headers[c] });
        claimedColumns.add(c);
        break;
      }
    }
  }

  return matched;
}

export function parseCurrencyOrNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : undefined;
  }
  const str = String(raw).trim();
  if (!str) return undefined;
  const cleaned = str.replace(/[$,\s]/g, '');
  if (!cleaned || cleaned === '-') return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

export function parsePercentNumber(raw: unknown, formattedText?: string): number | undefined {
  const source = (formattedText && formattedText.includes('%')) ? formattedText : raw;
  if (source === undefined || source === null) return undefined;
  if (typeof source === 'number') {
    if (!Number.isFinite(source)) return undefined;
    // Excel raw percentage values between -1 and 1 formatted as % without '%' in w
    return source;
  }
  const str = String(source).trim();
  if (!str) return undefined;
  const cleaned = str.replace(/[%,\s]/g, '');
  if (!cleaned || cleaned === '-') return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

export function parseSpreadsheetDate(
  raw: unknown,
  formattedText?: string,
  xlsxModule?: any,
): Date | undefined {
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return new Date(
      Date.UTC(raw.getFullYear(), raw.getMonth(), raw.getDate(), 12, 0, 0),
    );
  }

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1000 && raw < 100000) {
    const parsed = xlsxModule?.SSF?.parse_date_code?.(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, 12, 0, 0));
    }
  }

  const text = (formattedText || (raw != null ? String(raw) : '')).trim();
  if (!text) return undefined;

  // Handle pure numeric serial strings from CSV/Excel
  if (/^\d{4,6}(\.\d+)?$/.test(text)) {
    const num = Number(text);
    const parsed = xlsxModule?.SSF?.parse_date_code?.(num);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, 12, 0, 0));
    }
  }

  // Handle YYYY-MM-DD or YYYY/MM/DD without local TZ shift
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(text);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0));
  }

  // Handle MM/DD/YYYY or M/D/YY without local TZ shift
  const usMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/.exec(text);
  if (usMatch) {
    const [, mStr, dStr, yStr] = usMatch;
    const year = yStr.length === 2 ? 2000 + Number(yStr) : Number(yStr);
    const month = Number(mStr);
    const day = Number(dStr);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    }
  }

  const d = new Date(text);
  if (!isNaN(d.getTime())) {
    return new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0),
    );
  }

  return undefined;
}

export function parseDncFlag(rawText?: string): { dnc: boolean | null; rawDnc: string | null } {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { dnc: null, rawDnc: null };
  const lower = trimmed.toLowerCase();
  if (['yes', 'y', 'true', '1', 'dnc', 'do not call'].includes(lower)) {
    return { dnc: true, rawDnc: trimmed };
  }
  if (['no', 'n', 'false', '0', 'ok', 'clear', 'callable'].includes(lower)) {
    return { dnc: false, rawDnc: trimmed };
  }
  return { dnc: null, rawDnc: trimmed };
}

export function splitMultiValues(raw?: string): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v).trim()).filter(Boolean);
      }
    } catch {
      // Fallback to delimiter split
    }
  }
  return trimmed
    .split(/[,;\n|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeStatusValue(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'ACTIVE';
  const upper = trimmed.toUpperCase();
  if (upper === 'ACTIVE' || upper === 'INACTIVE' || upper === 'ARCHIVED') {
    return upper;
  }
  return trimmed;
}

function formatDateDisplay(d?: Date): string {
  if (!d || isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function parseAndMapSpreadsheetBuffer(
  buffer: Buffer,
  originalName = 'Spreadsheet Import',
): ParsedSpreadsheetResult {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const xlsx = require('xlsx');
  const workbook = xlsx.read(buffer, {
    type: 'buffer',
    cellDates: false,
    cellNF: true,
  });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return {
      sheetName: '',
      totalRows: 0,
      detectedHeaders: [],
      columnMappings: SPREADSHEET_62_FIELD_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: null,
        status: 'missing',
      })),
      legacyMappings: LEGACY_EXTRA_FIELD_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: null,
        status: 'missing',
      })),
      matchedLegacyColumns: [],
      unmatchedHeaders: [],
      rows: [],
    };
  }

  const ws = workbook.Sheets[sheetName];
  if (!ws || !ws['!ref']) {
    return {
      sheetName,
      totalRows: 0,
      detectedHeaders: [],
      columnMappings: SPREADSHEET_62_FIELD_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: null,
        status: 'missing',
      })),
      legacyMappings: LEGACY_EXTRA_FIELD_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: null,
        status: 'missing',
      })),
      matchedLegacyColumns: [],
      unmatchedHeaders: [],
      rows: [],
    };
  }

  const range = xlsx.utils.decode_range(ws['!ref']);
  const headerRowIdx = range.s.r;
  const headers: string[] = [];

  for (let c = range.s.c; c <= range.e.c; c++) {
    const cell = ws[xlsx.utils.encode_cell({ r: headerRowIdx, c })];
    const headerText = cell ? String(cell.w ?? cell.v ?? '').trim() : '';
    headers.push(headerText);
  }

  // Trim trailing completely empty columns
  while (headers.length > 0 && headers[headers.length - 1] === '') {
    headers.pop();
  }

  const detectedHeaders = headers.filter((h) => h.length > 0);

  const claimedCols = new Set<number>();
  const primaryMatches = matchHeaderToDef(
    headers,
    SPREADSHEET_62_FIELD_DEFS,
    claimedCols,
  );
  const legacyMatches = matchHeaderToDef(
    headers,
    LEGACY_EXTRA_FIELD_DEFS,
    claimedCols,
  );
  const legacyAliasMatches = matchHeaderToDef(
    headers,
    LEGACY_ALIAS_FIELD_DEFS,
    claimedCols,
  );

  const columnMappings: ColumnMappingResult[] = SPREADSHEET_62_FIELD_DEFS.map(
    (def) => {
      const match = primaryMatches.get(def.key);
      return {
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: match ? match.header : null,
        status: match ? 'mapped' : 'missing',
      };
    },
  );

  const legacyMappings: ColumnMappingResult[] = LEGACY_EXTRA_FIELD_DEFS.map(
    (def) => {
      const match = legacyMatches.get(def.key);
      return {
        key: def.key,
        label: def.label,
        group: def.group,
        backendTarget: def.backendTarget,
        matchedHeader: match ? match.header : null,
        status: match ? 'mapped' : 'missing',
      };
    },
  );

  const matchedLegacyColumns: Array<{
    header: string;
    fieldKey: string;
    backendTarget: string;
  }> = [];
  for (const def of LEGACY_EXTRA_FIELD_DEFS) {
    const match = legacyMatches.get(def.key);
    if (match) {
      matchedLegacyColumns.push({
        header: match.header,
        fieldKey: def.key,
        backendTarget: def.backendTarget,
      });
    }
  }

  const unmatchedHeaders: string[] = [];
  for (let c = 0; c < headers.length; c++) {
    if (headers[c] && !claimedCols.has(c)) {
      unmatchedHeaders.push(headers[c]);
    }
  }

  const readCell = (r: number, c: number): { raw: unknown; text: string } => {
    const cell = ws[xlsx.utils.encode_cell({ r, c: range.s.c + c })];
    if (!cell || cell.v === undefined || cell.v === null) {
      return { raw: undefined, text: '' };
    }
    const text =
      cell.w !== undefined && cell.w !== null
        ? String(cell.w).trim()
        : cell.v instanceof Date
          ? formatDateDisplay(cell.v)
          : String(cell.v).trim();
    return { raw: cell.v, text };
  };

  const getCellFor = (
    r: number,
    key: string,
  ): { raw: unknown; text: string } => {
    const match =
      primaryMatches.get(key) ||
      legacyMatches.get(key) ||
      legacyAliasMatches.get(key);
    if (!match) return { raw: undefined, text: '' };
    return readCell(r, match.colIdx);
  };

  const getTextFor = (r: number, key: string): string | undefined => {
    const { text } = getCellFor(r, key);
    return text ? text : undefined;
  };

  const rows: ParsedSpreadsheetRow[] = [];

  for (let r = headerRowIdx + 1; r <= range.e.r; r++) {
    let hasAnyValue = false;
    for (let c = 0; c < headers.length; c++) {
      if (readCell(r, c).text !== '') {
        hasAnyValue = true;
        break;
      }
    }
    if (!hasAnyValue) continue;

    const mappedValues: Record<string, string> = {};
    for (const def of [...SPREADSHEET_62_FIELD_DEFS, ...LEGACY_EXTRA_FIELD_DEFS]) {
      const val = getCellFor(r, def.key).text;
      if (val) mappedValues[def.key] = val;
    }

    const nodCell = getCellFor(r, 'nodRecorded');
    const nodRecorded = parseSpreadsheetDate(nodCell.raw, nodCell.text, xlsx);
    if (nodRecorded) mappedValues.nodRecorded = formatDateDisplay(nodRecorded);

    const docDateCell = getCellFor(r, 'currentDocDate');
    const currentDocDate = parseSpreadsheetDate(
      docDateCell.raw,
      docDateCell.text,
      xlsx,
    );
    if (currentDocDate)
      mappedValues.currentDocDate = formatDateDisplay(currentDocDate);

    const saleDateCell = getCellFor(r, 'saleDate');
    const explicitSaleDate = parseSpreadsheetDate(
      saleDateCell.raw,
      saleDateCell.text,
      xlsx,
    );
    if (explicitSaleDate) {
      mappedValues.saleDate = formatDateDisplay(explicitSaleDate);
    }
    const saleDate = explicitSaleDate || currentDocDate || nodRecorded;

    const estValNum = parseCurrencyOrNumber(
      getCellFor(r, 'estValue').raw ?? getCellFor(r, 'estValue').text,
    );
    const estEquityNum = parseCurrencyOrNumber(
      getCellFor(r, 'equityDollar').raw ?? getCellFor(r, 'equityDollar').text,
    );
    const equityPctCell = getCellFor(r, 'equityPercent');
    let equityPercent = parsePercentNumber(
      equityPctCell.raw,
      equityPctCell.text,
    );
    if (
      equityPercent !== undefined &&
      !equityPctCell.text.includes('%') &&
      typeof equityPctCell.raw === 'number' &&
      Math.abs(equityPercent) > 0 &&
      Math.abs(equityPercent) <= 1
    ) {
      equityPercent = Number((equityPercent * 100).toFixed(2));
    }

    const pastDueNum = parseCurrencyOrNumber(
      getCellFor(r, 'pastDue').raw ?? getCellFor(r, 'pastDue').text,
    );
    const defaultedLoanNum = parseCurrencyOrNumber(
      getCellFor(r, 'defaultedLoan').raw ??
        getCellFor(r, 'defaultedLoan').text,
    );
    const loanAmountNum = parseCurrencyOrNumber(
      getCellFor(r, 'loanAmount').raw ?? getCellFor(r, 'loanAmount').text,
    );
    const explicitMortgageBal = parseCurrencyOrNumber(
      getCellFor(r, 'mortgageBalance').raw ??
        getCellFor(r, 'mortgageBalance').text,
    );
    const mortgageBalance =
      explicitMortgageBal ?? defaultedLoanNum ?? loanAmountNum;

    const interestRateCell = getCellFor(r, 'interestRate');
    let interestRate = parsePercentNumber(
      interestRateCell.raw,
      interestRateCell.text,
    );
    if (
      interestRate !== undefined &&
      !interestRateCell.text.includes('%') &&
      typeof interestRateCell.raw === 'number' &&
      interestRate > 0 &&
      interestRate < 1
    ) {
      interestRate = Number((interestRate * 100).toFixed(3));
    }

    const assessedNum = parseCurrencyOrNumber(
      getCellFor(r, 'assessedDollar').raw ??
        getCellFor(r, 'assessedDollar').text,
    );
    const yearBuiltNum = parseCurrencyOrNumber(
      getCellFor(r, 'yearBuilt').raw ?? getCellFor(r, 'yearBuilt').text,
    );
    const sharedLimitNum = parseCurrencyOrNumber(
      getCellFor(r, 'sharedLimit').raw ?? getCellFor(r, 'sharedLimit').text,
    );

    // Phones & DNC preservation (Cells 1-5, Landlines 1-5, Additional Cells, legacy Phone Numbers)
    const cells: CellPhoneDetail[] = [];
    const landlines: LandlinePhoneDetail[] = [];
    const phoneSet = new Set<string>();

    const addPhone = (val?: string) => {
      for (const p of splitMultiValues(val)) {
        if (!phoneSet.has(p)) phoneSet.add(p);
      }
    };

    for (let slot = 1; slot <= 5; slot++) {
      const cellNumber = getTextFor(r, `cell${slot}`);
      const dncText = getTextFor(r, `cell${slot}Dnc`);
      const { dnc, rawDnc } = parseDncFlag(dncText);
      if (cellNumber || rawDnc !== null) {
        cells.push({
          slot,
          number: cellNumber || '',
          dnc,
          rawDnc,
        });
      }
      if (cellNumber) {
        addPhone(cellNumber);
      }
    }

    for (let slot = 1; slot <= 5; slot++) {
      const landlineNumber = getTextFor(r, `landline${slot}`);
      if (landlineNumber) {
        landlines.push({ slot, number: landlineNumber });
        addPhone(landlineNumber);
      }
    }

    const additionalCellsRaw = getTextFor(r, 'additionalCells');
    const additionalCells = splitMultiValues(additionalCellsRaw);
    for (const ac of additionalCells) {
      addPhone(ac);
    }

    addPhone(getTextFor(r, 'phoneNumbers'));

    // Emails preservation (Email 1-5 + legacy Email Addresses)
    const emailSet = new Set<string>();
    const addEmail = (val?: string) => {
      for (const em of splitMultiValues(val)) {
        if (!emailSet.has(em)) emailSet.add(em);
      }
    };

    for (let slot = 1; slot <= 5; slot++) {
      addEmail(getTextFor(r, `email${slot}`));
    }
    addEmail(getTextFor(r, 'emailAddresses'));

    const rawAvailability = (
      getTextFor(r, 'availability') || 'SHARED'
    ).toUpperCase();
    const availability: 'SHARED' | 'EXCLUSIVE' | 'BOTH' = [
      'SHARED',
      'EXCLUSIVE',
      'BOTH',
    ].includes(rawAvailability)
      ? (rawAvailability as 'SHARED' | 'EXCLUSIVE' | 'BOTH')
      : 'SHARED';

    const whyCall = getTextFor(r, 'whyCall');
    const stage = getTextFor(r, 'stage') || whyCall;

    rows.push({
      rowNumber: r + 1,
      rawCategory: getTextFor(r, 'category'),
      firstName: getTextFor(r, 'owner1First'),
      lastName: getTextFor(r, 'owner1Last'),
      propertyAddress: getTextFor(r, 'siteAddress'),
      unitNumber: getTextFor(r, 'unitNumber'),
      city: getTextFor(r, 'city'),
      county: getTextFor(r, 'county'),
      state: getTextFor(r, 'state'),
      zipcode: getTextFor(r, 'zip'),
      propertyType: getTextFor(r, 'type'),
      propertyImage: getTextFor(r, 'propertyImage'),
      estValue: estValNum !== undefined ? Math.round(estValNum) : undefined,
      estEquity: estEquityNum !== undefined ? Math.round(estEquityNum) : undefined,
      mortgageBalance:
        mortgageBalance !== undefined ? Math.round(mortgageBalance) : undefined,
      saleDate,
      stage,
      mortgageInformation: getTextFor(r, 'mortgageInformation'),
      phoneNumbers: Array.from(phoneSet),
      emailAddresses: Array.from(emailSet),
      source: getTextFor(r, 'source') || originalName || 'Spreadsheet Import',
      availability,
      sharedLimit:
        sharedLimitNum !== undefined ? Math.round(sharedLimitNum) : undefined,
      status: normalizeStatusValue(getTextFor(r, 'status')),
      priority: getTextFor(r, 'priority'),
      apn: getTextFor(r, 'apn'),
      yearBuilt:
        yearBuiltNum !== undefined ? Math.round(yearBuiltNum) : undefined,
      whyCall,
      nodRecorded,
      currentDocDate,
      pastDueAmount:
        pastDueNum !== undefined ? Math.round(pastDueNum) : undefined,
      defaultedLoanAmount:
        defaultedLoanNum !== undefined
          ? Math.round(defaultedLoanNum)
          : undefined,
      equityPercent,
      loanAmount:
        loanAmountNum !== undefined ? Math.round(loanAmountNum) : undefined,
      interestRate,
      assessedValue:
        assessedNum !== undefined ? Math.round(assessedNum) : undefined,
      owner2FirstName: getTextFor(r, 'owner2First'),
      owner2LastName: getTextFor(r, 'owner2Last'),
      ownerAsRecorded: getTextFor(r, 'ownerAsRecorded'),
      mailAddress: getTextFor(r, 'mailAddress'),
      mailCity: getTextFor(r, 'mailCity'),
      mailState: getTextFor(r, 'mailState'),
      mailZip: getTextFor(r, 'mailZip'),
      addressCheck: getTextFor(r, 'addressCheck'),
      dial1Reaches: getTextFor(r, 'dial1Reaches'),
      leadLabel: getTextFor(r, 'lead'),
      phoneDetails: { cells, landlines, additionalCells },
      topContact: getTextFor(r, 'topContact'),
      owner1Match: getTextFor(r, 'owner1Match'),
      owner2Match: getTextFor(r, 'owner2Match'),
      owner1Relationship: getTextFor(r, 'owner1Relationship'),
      foundOwner1Name: getTextFor(r, 'foundOwner1Name'),
      foundOwner2Name: getTextFor(r, 'foundOwner2Name'),
      ownerAge: getTextFor(r, 'ownerAge'),
      relativesWithAges: getTextFor(r, 'relativesWithAges'),
      unprovenCells: getTextFor(r, 'unprovenCells'),
      gradeReason: getTextFor(r, 'gradeReason'),
      mappedValues,
    });
  }

  return {
    sheetName,
    totalRows: rows.length,
    detectedHeaders,
    columnMappings,
    legacyMappings,
    matchedLegacyColumns,
    unmatchedHeaders,
    rows,
  };
}
