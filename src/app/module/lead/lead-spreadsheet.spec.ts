import * as fs from 'fs';
import * as path from 'path';
import { ValidationPipe } from '@nestjs/common';
import {
  parseAndMapSpreadsheetBuffer,
  SPREADSHEET_62_FIELD_DEFS,
} from './lead-spreadsheet.mapper';
import { LeadService } from './lead.service';
import { UpdateLeadDto } from './dto/update-lead.dto';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const xlsx = require('xlsx');

const ALL_62_HEADERS = [
  'Priority',
  'Status',
  'APN',
  'Site Address',
  'City',
  'ZIP',
  'Type',
  'Year Built',
  'Why Call',
  'NOD Recorded',
  'Current Doc Date',
  'Past Due $',
  'Defaulted Loan $',
  'Est. Value',
  'Equity $',
  'Equity %',
  'Loan Amount',
  'Interest Rate',
  'Assessed $',
  'Owner 1 First',
  'Owner 1 Last',
  'Owner 2 First',
  'Owner 2 Last',
  'Owner (as recorded)',
  'Mail Address',
  'Mail City',
  'Mail State',
  'Mail ZIP',
  'Address Check',
  'Dial 1 Reaches',
  'Lead',
  'Cell 1',
  'Cell 1 DNC?',
  'Cell 2',
  'Cell 2 DNC?',
  'Cell 3',
  'Cell 3 DNC?',
  'Cell 4',
  'Cell 4 DNC?',
  'Cell 5',
  'Cell 5 DNC?',
  'Landline 1',
  'Landline 2',
  'Landline 3',
  'Landline 4',
  'Landline 5',
  'Email 1',
  'Email 2',
  'Email 3',
  'Email 4',
  'Email 5',
  'Additional Cells',
  'Top Contact',
  'Owner 1 Match',
  'Owner 2 Match',
  'Owner 1 Relationship',
  'Found Owner 1 Name',
  'Found Owner 2 Name',
  'Owner Age',
  'Relatives (with ages)',
  'Unproven Cells',
  'Grade Reason',
];

function build62FieldWorkbookBuffer(rows: unknown[][]): Buffer {
  const wb = xlsx.utils.book_new();
  const ws = xlsx.utils.aoa_to_sheet([ALL_62_HEADERS, ...rows]);
  xlsx.utils.book_append_sheet(wb, ws, 'Leads');
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('62-Field Lead Spreadsheet Mapper & Bulk Upload', () => {
  it('recognizes and maps all 62 reference spreadsheet headers without missing or unmatched columns', () => {
    const sampleRow = [
      'High', // 1 Priority
      'Active', // 2 Status
      '123-456-789', // 3 APN
      '1040 Biscayne Blvd', // 4 Site Address
      'Miami', // 5 City
      '33132', // 6 ZIP
      'Single Family', // 7 Type
      1998, // 8 Year Built
      'Notice of Default', // 9 Why Call
      46381, // 10 NOD Recorded (2026-12-25)
      '01/15/2027', // 11 Current Doc Date
      '$18,500', // 12 Past Due $
      '$340,000', // 13 Defaulted Loan $
      '$520,000', // 14 Est. Value
      '$180,000', // 15 Equity $
      '34.6%', // 16 Equity %
      '$360,000', // 17 Loan Amount
      '6.25%', // 18 Interest Rate
      '$410,000', // 19 Assessed $
      'Robert', // 20 Owner 1 First
      'Martinez', // 21 Owner 1 Last
      'Elena', // 22 Owner 2 First
      'Martinez', // 23 Owner 2 Last
      'MARTINEZ ROBERT & ELENA', // 24 Owner (as recorded)
      '999 Brickell Ave', // 25 Mail Address
      'Miami', // 26 Mail City
      'FL', // 27 Mail State
      '33131', // 28 Mail ZIP
      'Matched', // 29 Address Check
      'Owner 1', // 30 Dial 1 Reaches
      'Hot Lead', // 31 Lead
      '(305) 555-0101', // 32 Cell 1
      'No', // 33 Cell 1 DNC?
      '(305) 555-0102', // 34 Cell 2
      'Yes', // 35 Cell 2 DNC?
      '(305) 555-0103', // 36 Cell 3
      '', // 37 Cell 3 DNC?
      '(305) 555-0104', // 38 Cell 4
      'N', // 39 Cell 4 DNC?
      '(305) 555-0105', // 40 Cell 5
      'Y', // 41 Cell 5 DNC?
      '(305) 555-0201', // 42 Landline 1
      '(305) 555-0202', // 43 Landline 2
      '', // 44 Landline 3
      '', // 45 Landline 4
      '', // 46 Landline 5
      'robert@example.com', // 47 Email 1
      'elena@example.com', // 48 Email 2
      '', // 49 Email 3
      '', // 50 Email 4
      '', // 51 Email 5
      '(305) 555-0301; (305) 555-0302', // 52 Additional Cells
      '(305) 555-0101', // 53 Top Contact
      'Exact Match', // 54 Owner 1 Match
      'Partial Match', // 55 Owner 2 Match
      'Spouse', // 56 Owner 1 Relationship
      'Robert A Martinez', // 57 Found Owner 1 Name
      'Elena M Martinez', // 58 Found Owner 2 Name
      '52', // 59 Owner Age
      'Carlos Martinez (28), Sofia Martinez (24)', // 60 Relatives (with ages)
      '(305) 555-0105', // 61 Unproven Cells
      'High equity and verified owner contact', // 62 Grade Reason
    ];

    const buffer = build62FieldWorkbookBuffer([sampleRow]);
    const parsed = parseAndMapSpreadsheetBuffer(buffer, '62_fields.xlsx');

    expect(SPREADSHEET_62_FIELD_DEFS).toHaveLength(62);
    expect(parsed.totalRows).toBe(1);
    expect(parsed.unmatchedHeaders).toEqual([]);
    expect(parsed.columnMappings.every((m) => m.status === 'mapped')).toBe(true);

    const row = parsed.rows[0];
    expect(row.priority).toBe('High');
    expect(row.status).toBe('ACTIVE');
    expect(row.apn).toBe('123-456-789');
    expect(row.propertyAddress).toBe('1040 Biscayne Blvd');
    expect(row.city).toBe('Miami');
    expect(row.zipcode).toBe('33132');
    expect(row.propertyType).toBe('Single Family');
    expect(row.yearBuilt).toBe(1998);
    expect(row.whyCall).toBe('Notice of Default');
    expect(row.stage).toBe('Notice of Default');
    expect(row.nodRecorded?.toISOString().slice(0, 10)).toBe('2026-12-25');
    expect(row.currentDocDate?.toISOString().slice(0, 10)).toBe('2027-01-15');
    expect(row.pastDueAmount).toBe(18500);
    expect(row.defaultedLoanAmount).toBe(340000);
    expect(row.estValue).toBe(520000);
    expect(row.estEquity).toBe(180000);
    expect(row.equityPercent).toBe(34.6);
    expect(row.loanAmount).toBe(360000);
    expect(row.interestRate).toBe(6.25);
    expect(row.assessedValue).toBe(410000);
    expect(row.firstName).toBe('Robert');
    expect(row.lastName).toBe('Martinez');
    expect(row.owner2FirstName).toBe('Elena');
    expect(row.owner2LastName).toBe('Martinez');
    expect(row.ownerAsRecorded).toBe('MARTINEZ ROBERT & ELENA');
    expect(row.mailAddress).toBe('999 Brickell Ave');
    expect(row.mailCity).toBe('Miami');
    expect(row.mailState).toBe('FL');
    expect(row.mailZip).toBe('33131');
    expect(row.addressCheck).toBe('Matched');
    expect(row.dial1Reaches).toBe('Owner 1');
    expect(row.leadLabel).toBe('Hot Lead');

    expect(row.phoneNumbers).toEqual([
      '(305) 555-0101',
      '(305) 555-0102',
      '(305) 555-0103',
      '(305) 555-0104',
      '(305) 555-0105',
      '(305) 555-0201',
      '(305) 555-0202',
      '(305) 555-0301',
      '(305) 555-0302',
    ]);
    expect(row.phoneDetails.cells).toEqual([
      { slot: 1, number: '(305) 555-0101', dnc: false, rawDnc: 'No' },
      { slot: 2, number: '(305) 555-0102', dnc: true, rawDnc: 'Yes' },
      { slot: 3, number: '(305) 555-0103', dnc: null, rawDnc: null },
      { slot: 4, number: '(305) 555-0104', dnc: false, rawDnc: 'N' },
      { slot: 5, number: '(305) 555-0105', dnc: true, rawDnc: 'Y' },
    ]);
    expect(row.phoneDetails.landlines).toEqual([
      { slot: 1, number: '(305) 555-0201' },
      { slot: 2, number: '(305) 555-0202' },
    ]);
    expect(row.phoneDetails.additionalCells).toEqual([
      '(305) 555-0301',
      '(305) 555-0302',
    ]);
    expect(row.emailAddresses).toEqual([
      'robert@example.com',
      'elena@example.com',
    ]);

    expect(row.topContact).toBe('(305) 555-0101');
    expect(row.owner1Match).toBe('Exact Match');
    expect(row.owner2Match).toBe('Partial Match');
    expect(row.owner1Relationship).toBe('Spouse');
    expect(row.foundOwner1Name).toBe('Robert A Martinez');
    expect(row.foundOwner2Name).toBe('Elena M Martinez');
    expect(row.ownerAge).toBe('52');
    expect(row.relativesWithAges).toBe('Carlos Martinez (28), Sofia Martinez (24)');
    expect(row.unprovenCells).toBe('(305) 555-0105');
    expect(row.gradeReason).toBe('High equity and verified owner contact');
  });

  it('handles blank values gracefully without failing', () => {
    const mostlyBlankRow = new Array(62).fill('');
    mostlyBlankRow[3] = '500 Ocean Dr'; // Site Address
    mostlyBlankRow[4] = 'Miami Beach'; // City
    mostlyBlankRow[5] = '33139'; // ZIP

    const buffer = build62FieldWorkbookBuffer([mostlyBlankRow]);
    const parsed = parseAndMapSpreadsheetBuffer(buffer, 'blank_values.xlsx');

    expect(parsed.totalRows).toBe(1);
    const row = parsed.rows[0];
    expect(row.propertyAddress).toBe('500 Ocean Dr');
    expect(row.estValue).toBeUndefined();
    expect(row.estEquity).toBeUndefined();
    expect(row.equityPercent).toBeUndefined();
    expect(row.phoneNumbers).toEqual([]);
    expect(row.emailAddresses).toEqual([]);
    expect(row.status).toBe('ACTIVE');
  });

  it('parses the updated 10-row multi-category import lead.xlsx file with images', () => {
    const excelPath = path.resolve(process.cwd(), 'import lead.xlsx');
    if (!fs.existsSync(excelPath)) return;
    const buffer = fs.readFileSync(excelPath);
    const parsed = parseAndMapSpreadsheetBuffer(buffer, 'import lead.xlsx');

    expect(parsed.totalRows).toBe(10);
    expect(parsed.unmatchedHeaders).toEqual([]);
    expect(parsed.columnMappings.every((m) => m.status === 'mapped')).toBe(true);
    expect(parsed.legacyMappings.every((m) => m.status === 'mapped')).toBe(true);

    const categories = new Set(parsed.rows.map((r) => r.rawCategory));
    expect(categories.size).toBeGreaterThanOrEqual(5);
    expect(parsed.rows.every((r) => Boolean(r.propertyImage))).toBe(true);

    const first = parsed.rows[0];
    expect(first.rawCategory).toBe('Pre-Foreclosure Leads');
    expect(first.propertyAddress).toBe('1845 Oceanview Dr');
    expect(first.estValue).toBe(520000);
    expect(first.estEquity).toBe(180000);
    expect(first.saleDate?.toISOString().slice(0, 10)).toBe('2026-12-25');
  });

  it('remains backward compatible with the legacy 19-column spreadsheet format', () => {
    const legacyHeaders = [
      'category',
      'propertyType',
      'propertyAddress',
      'city',
      'state',
      'zipcode',
      'estValue',
      'estEquity',
      'mortgageInformation',
      'stage',
      'saleDate',
      'availability',
      'sharedLimit',
      'status',
      'firstName',
      'lastName',
      'phoneNumbers',
      'emailAddresses',
      'propertyImage',
    ];
    const legacyRow = [
      'Pre-Foreclosure',
      'Single Family',
      '1040 Biscayne Blvd',
      'Miami',
      'FL',
      33132,
      520000,
      140000,
      'Conventional 30-Year Fixed',
      'Notice of Trustee Sale',
      46381,
      'SHARED',
      5,
      'ACTIVE',
      'Robert',
      'Martinez',
      '(305) 555-0199, (305) 555-0188',
      'robert.m@example.com',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914',
    ];
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.aoa_to_sheet([legacyHeaders, legacyRow]);
    xlsx.utils.book_append_sheet(wb, ws, 'Sheet1');
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    const parsed = parseAndMapSpreadsheetBuffer(buffer, 'legacy_19.xlsx');
    expect(parsed.totalRows).toBe(1);
    expect(parsed.unmatchedHeaders).toEqual([]);
    const first = parsed.rows[0];
    expect(first.rawCategory).toBe('Pre-Foreclosure');
    expect(first.propertyAddress).toBe('1040 Biscayne Blvd');
    expect(first.estValue).toBe(520000);
    expect(first.estEquity).toBe(140000);
    expect(first.saleDate?.toISOString().slice(0, 10)).toBe('2026-12-25');
    expect(first.phoneNumbers).toEqual(['(305) 555-0199', '(305) 555-0188']);
  });

  it('persists all 62 fields through LeadService.bulkUploadLeads without data loss', async () => {
    const sampleRow = new Array(62).fill('');
    sampleRow[0] = 'High';
    sampleRow[1] = 'Active';
    sampleRow[2] = 'APN-998';
    sampleRow[3] = '742 Evergreen Terrace';
    sampleRow[4] = 'Orlando';
    sampleRow[5] = '32801';
    sampleRow[13] = '$450,000';
    sampleRow[14] = '$125,000';
    sampleRow[15] = '27.78%';
    sampleRow[19] = 'Sarah';
    sampleRow[20] = 'Connor';
    sampleRow[31] = '(407) 555-0144';
    sampleRow[32] = 'No';
    sampleRow[46] = 'sarah@example.com';
    sampleRow[61] = 'Strong equity & valid phone';

    const buffer = build62FieldWorkbookBuffer([sampleRow]);
    const createCalls: any[] = [];

    const mockPrisma: any = {
      catagorie: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'cat-1', name: 'Pre-Foreclosure' }]),
        create: jest.fn(),
      },
      lead: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockImplementation((args: any) => {
          createCalls.push(args.data);
          return Promise.resolve({ id: 'lead-1', ...args.data });
        }),
        update: jest.fn(),
      },
    };

    const service = new LeadService(mockPrisma);
    const fakeFile = {
      buffer,
      originalname: 'client_62.xlsx',
    } as Express.Multer.File;

    const preview = await service.previewBulkUploadLeads(fakeFile, 'cat-1');
    expect(preview.mappedFieldsCount).toBe(62);
    expect(preview.missingFieldsCount).toBe(0);
    expect(preview.warnings).toEqual([]);

    const result = await service.bulkUploadLeads(fakeFile, 'admin-1', 'cat-1');
    expect(result.createdCount).toBe(1);
    expect(result.sellableCount).toBe(1);
    expect(result.mappingSummary.mappedFieldsCount).toBe(62);

    expect(createCalls).toHaveLength(1);
    expect(createCalls[0]).toMatchObject({
      categoryId: 'cat-1',
      priority: 'High',
      status: 'ACTIVE',
      apn: 'APN-998',
      propertyAddress: '742 Evergreen Terrace',
      city: 'Orlando',
      zipcode: '32801',
      estValue: 450000,
      estEquity: 125000,
      equityPercent: 27.78,
      firstName: 'Sarah',
      lastName: 'Connor',
      phoneNumbers: ['(407) 555-0144'],
      emailAddresses: ['sarah@example.com'],
      gradeReason: 'Strong equity & valid phone',
      classification: 'SELLABLE',
    });
  });

  it('supports combined spreadsheets containing all 62 fields plus all legacy fields (image, category, state, county, etc.)', () => {
    const combinedHeaders = [
      ...ALL_62_HEADERS,
      'Category',
      'State',
      'County',
      'Unit Number',
      'Mortgage Information',
      'Availability',
      'Shared Limit',
      'Source',
      'Property Image',
    ];
    const row = new Array(combinedHeaders.length).fill('');
    row[3] = '1040 Biscayne Blvd'; // Site Address
    row[4] = 'Miami'; // City
    row[5] = '33132'; // ZIP
    row[13] = '$520,000'; // Est. Value
    row[14] = '$180,000'; // Equity $
    row[15] = '34.6%'; // Equity %
    row[31] = '(305) 555-0101'; // Cell 1
    row[46] = 'robert@example.com'; // Email 1
    row[62] = 'Pre-Foreclosure'; // Category
    row[63] = 'FL'; // State
    row[64] = 'Miami-Dade County'; // County
    row[65] = 'Apt 14B'; // Unit Number
    row[66] = 'Conventional 30-Year Fixed'; // Mortgage Information
    row[67] = 'EXCLUSIVE'; // Availability
    row[68] = '1'; // Shared Limit
    row[69] = 'CSV Provider'; // Source
    row[70] = 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914'; // Property Image

    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.aoa_to_sheet([combinedHeaders, row]);
    xlsx.utils.book_append_sheet(wb, ws, 'Combined');
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    const parsed = parseAndMapSpreadsheetBuffer(buffer, 'combined_71.xlsx');
    expect(parsed.unmatchedHeaders).toEqual([]);
    expect(parsed.columnMappings.every((m) => m.status === 'mapped')).toBe(true);

    const r = parsed.rows[0];
    expect(r.rawCategory).toBe('Pre-Foreclosure');
    expect(r.state).toBe('FL');
    expect(r.county).toBe('Miami-Dade County');
    expect(r.unitNumber).toBe('Apt 14B');
    expect(r.mortgageInformation).toBe('Conventional 30-Year Fixed');
    expect(r.availability).toBe('EXCLUSIVE');
    expect(r.sharedLimit).toBe(1);
    expect(r.source).toBe('CSV Provider');
    expect(r.propertyImage).toBe(
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914',
    );
  });

  it('validates and transforms full 62-field FormData payloads in UpdateLeadDto without stripping or rejecting fields', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    const formDataLikeBody = {
      categoryId: 'cat-1',
      priority: 'High',
      leadLabel: 'Hot Lead',
      apn: '123-456-789',
      yearBuilt: '1998',
      whyCall: 'Notice of Default',
      nodRecorded: '2026-11-15T12:00:00.000Z',
      currentDocDate: '',
      pastDueAmount: '18500',
      defaultedLoanAmount: '',
      estValue: '520000',
      estEquity: '180000',
      equityPercent: '34.6',
      loanAmount: '360000',
      interestRate: '6.25',
      assessedValue: '410000',
      owner2FirstName: 'Elena',
      owner2LastName: 'Martinez',
      ownerAsRecorded: 'MARTINEZ ROBERT & ELENA',
      mailAddress: '999 Brickell Ave',
      mailCity: 'Miami',
      mailState: 'FL',
      mailZip: '33131',
      addressCheck: 'Matched',
      dial1Reaches: 'Owner 1',
      topContact: '(305) 555-0101',
      owner1Match: 'Exact Match',
      owner2Match: 'Partial Match',
      owner1Relationship: 'Spouse',
      foundOwner1Name: 'Robert A Martinez',
      foundOwner2Name: 'Elena M Martinez',
      ownerAge: '52',
      relativesWithAges: 'Carlos Martinez (28)',
      unprovenCells: '',
      gradeReason: 'Verified contact',
      phoneDetails: JSON.stringify({
        cells: [{ slot: 1, number: '(305) 555-0101', dnc: false, rawDnc: 'No' }],
        landlines: [{ slot: 1, number: '(305) 555-0201' }],
        additionalCells: [],
      }),
      phoneNumbers: JSON.stringify(['(305) 555-0101', '(305) 555-0201']),
      emailAddresses: JSON.stringify(['robert.m@example.com']),
    };

    const transformed = await pipe.transform(formDataLikeBody, {
      type: 'body',
      metatype: UpdateLeadDto,
    });

    expect(transformed.priority).toBe('High');
    expect(transformed.yearBuilt).toBe(1998);
    expect(transformed.currentDocDate).toBeNull();
    expect(transformed.defaultedLoanAmount).toBeNull();
    expect(transformed.equityPercent).toBe(34.6);
    expect(transformed.interestRate).toBe(6.25);
    expect(transformed.phoneDetails).toEqual({
      cells: [{ slot: 1, number: '(305) 555-0101', dnc: false, rawDnc: 'No' }],
      landlines: [{ slot: 1, number: '(305) 555-0201' }],
      additionalCells: [],
    });
  });
});
