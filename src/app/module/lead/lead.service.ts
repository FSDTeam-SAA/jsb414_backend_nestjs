import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import buildWhereConditions from 'src/app/helper/buildWhereConditions';
import { fileUpload } from 'src/app/helper/fileUploder';
import paginationHelper, { IOptions } from 'src/app/helper/pagenation';
import { IFilterParams } from 'src/app/helper/pick';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from '../../../../prisma/generated/prisma/client';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import {
  parseAndMapSpreadsheetBuffer,
  SPREADSHEET_62_FIELD_DEFS,
} from './lead-spreadsheet.mapper';

@Injectable()
export class LeadService {
  constructor(private readonly prisma: PrismaService) {}

  // 1. নতুন লিড তৈরি (সহজ, পরিষ্কার ও স্বয়ংক্রিয় প্রাইসিং)
  async createLead(
    createLeadDto: CreateLeadDto,
    adminId: string,
    file?: Express.Multer.File,
  ) {
    const category = await this.prisma.catagorie.findUnique({
      where: { id: createLeadDto.categoryId },
    });

    if (!category) {
      throw new NotFoundException(
        `Category with ID '${createLeadDto.categoryId}' not found`,
      );
    }

    let imageUrl = createLeadDto.propertyImage;
    if (file) {
      const uploadRes = await fileUpload.uploadToCloudinary(file);
      imageUrl = uploadRes.url;
    }

    const availability = createLeadDto.availability || 'SHARED';

    // ঠিকানা ও ফোন/ইমেইল থাকলে অটোমেটিক SELLABLE
    const hasAddress = Boolean(
      createLeadDto.propertyAddress?.trim() &&
      createLeadDto.city?.trim() &&
      createLeadDto.state?.trim(),
    );
    const hasContact = Boolean(
      (createLeadDto.phoneNumbers && createLeadDto.phoneNumbers.length > 0) ||
      (createLeadDto.emailAddresses && createLeadDto.emailAddresses.length > 0),
    );
    const classification =
      hasAddress && hasContact ? 'SELLABLE' : 'NEEDS_REVIEW';

    const lead = await this.prisma.lead.create({
      data: {
        categoryId: createLeadDto.categoryId,
        adminId,
        classification,
        source: createLeadDto.source || 'Internal',
        saleDate: createLeadDto.saleDate
          ? new Date(createLeadDto.saleDate)
          : undefined,
        stage: createLeadDto.stage,
        mortgageInformation: createLeadDto.mortgageInformation,
        mortgageBalance: createLeadDto.mortgageBalance
          ? Number(createLeadDto.mortgageBalance)
          : undefined,
        availability,
        sharedLimit: createLeadDto.sharedLimit
          ? Number(createLeadDto.sharedLimit)
          : availability !== 'EXCLUSIVE'
            ? 5
            : null,
        status: createLeadDto.status || 'ACTIVE',
        propertyImage: imageUrl,
        propertyType: createLeadDto.propertyType,
        propertyAddress: createLeadDto.propertyAddress,
        unitNumber: createLeadDto.unitNumber,
        city: createLeadDto.city,
        state: createLeadDto.state,
        zipcode: createLeadDto.zipcode,
        county: createLeadDto.county,
        estValue: createLeadDto.estValue
          ? Number(createLeadDto.estValue)
          : undefined,
        estEquity: createLeadDto.estEquity
          ? Number(createLeadDto.estEquity)
          : undefined,
        firstName: createLeadDto.firstName,
        lastName: createLeadDto.lastName,
        phoneNumbers: createLeadDto.phoneNumbers || [],
        emailAddresses: createLeadDto.emailAddresses || [],
      },
      include: {
        category: true,
        admin: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return this.withCategoryPrices(lead);
  }

  // 2. সকল লিড দেখা (অ্যাডমিনের জন্য)
  async getAllLeads(params: IFilterParams, options: IOptions) {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper(options);
    const searchableFields = [
      'firstName',
      'lastName',
      'propertyAddress',
      'city',
      'state',
      'county',
      'zipcode',
      'stage',
      'source',
      'propertyType',
    ];

    const whereConditions = buildWhereConditions(params, searchableFields);

    const [data, total] = await Promise.all([
      this.prisma.lead.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          category: true,
          admin: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.lead.count({
        where: whereConditions,
      }),
    ]);

    return {
      meta: {
        page,
        limit,
        total,
        totalPage: Math.ceil(total / limit),
      },
      data: data.map((lead) => this.withCategoryPrices(lead)),
    };
  }

  // ২.১ সকল ফিল্টার্ড লিড CSV আকারে এক্সপোর্ট করা (অ্যাডমিনের জন্য)
  async exportLeadsCsv(params: IFilterParams, res: Response) {
    const searchableFields = [
      'firstName',
      'lastName',
      'propertyAddress',
      'city',
      'state',
      'county',
      'zipcode',
      'stage',
      'source',
      'propertyType',
    ];

    const whereConditions = buildWhereConditions(params, searchableFields);

    const leads = await this.prisma.lead.findMany({
      where: whereConditions,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
      },
    });

    const headers = [
      'Lead Number',
      'Category',
      'First Name',
      'Last Name',
      'Property Address',
      'Unit Number',
      'City',
      'County',
      'State',
      'Zipcode',
      'Property Type',
      'Estimated Value',
      'Estimated Equity',
      'Mortgage Balance',
      'Phone Numbers',
      'Email Addresses',
      'Availability',
      'Status',
      'Classification',
      'Created At',
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '';
      const str = Array.isArray(val) ? val.join('; ') : String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = leads.map((l) => [
      l.leadNumber || '',
      l.category?.name || '',
      l.firstName || '',
      l.lastName || '',
      l.propertyAddress || '',
      l.unitNumber || '',
      l.city || '',
      l.county || '',
      l.state || '',
      l.zipcode || '',
      l.propertyType || '',
      l.estValue ? Number(l.estValue) : '',
      l.estEquity ? Number(l.estEquity) : '',
      l.mortgageBalance ? Number(l.mortgageBalance) : '',
      l.phoneNumbers || [],
      l.emailAddresses || [],
      l.availability || '',
      l.status || '',
      l.classification || '',
      l.createdAt ? new Date(l.createdAt).toISOString() : '',
    ]);

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) => row.map(escapeCsv).join(',')),
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="leads_export_${Date.now()}.csv"`,
    );
    return res.status(HttpStatus.OK).send(csvContent);
  }

  // 3. সিঙ্গেল লিড বিস্তারিত
  async getSingleLead(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        category: true,
        admin: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead with ID '${id}' not found`);
    }

    return this.withCategoryPrices(lead);
  }

  // 4. লিড আপডেট
  async updateLead(
    id: string,
    updateLeadDto: UpdateLeadDto,
    file?: Express.Multer.File,
  ) {
    const existing = await this.prisma.lead.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Lead with ID '${id}' not found`);
    }

    if (updateLeadDto.categoryId) {
      const category = await this.prisma.catagorie.findUnique({
        where: { id: updateLeadDto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Category with ID '${updateLeadDto.categoryId}' not found`,
        );
      }
    }

    let imageUrl = existing.propertyImage;
    if (file) {
      const uploadRes = await fileUpload.uploadToCloudinary(file);
      imageUrl = uploadRes.url;
    } else if (updateLeadDto.propertyImage !== undefined) {
      imageUrl = updateLeadDto.propertyImage;
    }

    const normalizeNullableText = (v?: string | null) =>
      v === undefined ? undefined : v === null || v.trim() === '' ? null : v.trim();

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        ...(updateLeadDto.categoryId && {
          categoryId: updateLeadDto.categoryId,
        }),
        ...(updateLeadDto.saleDate !== undefined && {
          saleDate: updateLeadDto.saleDate
            ? new Date(updateLeadDto.saleDate)
            : null,
        }),
        ...(updateLeadDto.stage !== undefined && {
          stage: normalizeNullableText(updateLeadDto.stage),
        }),
        ...(updateLeadDto.mortgageInformation !== undefined && {
          mortgageInformation: normalizeNullableText(
            updateLeadDto.mortgageInformation,
          ),
        }),
        ...(updateLeadDto.mortgageBalance !== undefined && {
          mortgageBalance:
            updateLeadDto.mortgageBalance !== null
              ? Number(updateLeadDto.mortgageBalance)
              : null,
        }),
        ...(updateLeadDto.source !== undefined && {
          source: updateLeadDto.source || existing.source,
        }),
        ...(updateLeadDto.availability && {
          availability: updateLeadDto.availability,
        }),
        ...(updateLeadDto.sharedLimit !== undefined && {
          sharedLimit:
            updateLeadDto.sharedLimit !== null
              ? Number(updateLeadDto.sharedLimit)
              : null,
        }),
        ...(updateLeadDto.status !== undefined && {
          status: updateLeadDto.status,
        }),
        ...(imageUrl !== undefined && {
          propertyImage: normalizeNullableText(imageUrl),
        }),
        ...(updateLeadDto.propertyType !== undefined && {
          propertyType: normalizeNullableText(updateLeadDto.propertyType),
        }),
        ...(updateLeadDto.propertyAddress !== undefined && {
          propertyAddress: normalizeNullableText(updateLeadDto.propertyAddress),
        }),
        ...(updateLeadDto.unitNumber !== undefined && {
          unitNumber: normalizeNullableText(updateLeadDto.unitNumber),
        }),
        ...(updateLeadDto.city !== undefined && {
          city: normalizeNullableText(updateLeadDto.city),
        }),
        ...(updateLeadDto.state !== undefined && {
          state: normalizeNullableText(updateLeadDto.state),
        }),
        ...(updateLeadDto.zipcode !== undefined && {
          zipcode: normalizeNullableText(updateLeadDto.zipcode),
        }),
        ...(updateLeadDto.county !== undefined && {
          county: normalizeNullableText(updateLeadDto.county),
        }),
        ...(updateLeadDto.estValue !== undefined && {
          estValue:
            updateLeadDto.estValue !== null
              ? Number(updateLeadDto.estValue)
              : null,
        }),
        ...(updateLeadDto.estEquity !== undefined && {
          estEquity:
            updateLeadDto.estEquity !== null
              ? Number(updateLeadDto.estEquity)
              : null,
        }),
        ...(updateLeadDto.firstName !== undefined && {
          firstName: normalizeNullableText(updateLeadDto.firstName),
        }),
        ...(updateLeadDto.lastName !== undefined && {
          lastName: normalizeNullableText(updateLeadDto.lastName),
        }),
        ...(updateLeadDto.phoneNumbers !== undefined && {
          phoneNumbers: updateLeadDto.phoneNumbers,
        }),
        ...(updateLeadDto.emailAddresses !== undefined && {
          emailAddresses: updateLeadDto.emailAddresses,
        }),
        ...(updateLeadDto.priority !== undefined && {
          priority: normalizeNullableText(updateLeadDto.priority),
        }),
        ...(updateLeadDto.apn !== undefined && {
          apn: normalizeNullableText(updateLeadDto.apn),
        }),
        ...(updateLeadDto.yearBuilt !== undefined && {
          yearBuilt:
            updateLeadDto.yearBuilt !== null
              ? Number(updateLeadDto.yearBuilt)
              : null,
        }),
        ...(updateLeadDto.whyCall !== undefined && {
          whyCall: normalizeNullableText(updateLeadDto.whyCall),
        }),
        ...(updateLeadDto.nodRecorded !== undefined && {
          nodRecorded: updateLeadDto.nodRecorded
            ? new Date(updateLeadDto.nodRecorded)
            : null,
        }),
        ...(updateLeadDto.currentDocDate !== undefined && {
          currentDocDate: updateLeadDto.currentDocDate
            ? new Date(updateLeadDto.currentDocDate)
            : null,
        }),
        ...(updateLeadDto.pastDueAmount !== undefined && {
          pastDueAmount:
            updateLeadDto.pastDueAmount !== null
              ? Number(updateLeadDto.pastDueAmount)
              : null,
        }),
        ...(updateLeadDto.defaultedLoanAmount !== undefined && {
          defaultedLoanAmount:
            updateLeadDto.defaultedLoanAmount !== null
              ? Number(updateLeadDto.defaultedLoanAmount)
              : null,
        }),
        ...(updateLeadDto.equityPercent !== undefined && {
          equityPercent:
            updateLeadDto.equityPercent !== null
              ? Number(updateLeadDto.equityPercent)
              : null,
        }),
        ...(updateLeadDto.loanAmount !== undefined && {
          loanAmount:
            updateLeadDto.loanAmount !== null
              ? Number(updateLeadDto.loanAmount)
              : null,
        }),
        ...(updateLeadDto.interestRate !== undefined && {
          interestRate:
            updateLeadDto.interestRate !== null
              ? Number(updateLeadDto.interestRate)
              : null,
        }),
        ...(updateLeadDto.assessedValue !== undefined && {
          assessedValue:
            updateLeadDto.assessedValue !== null
              ? Number(updateLeadDto.assessedValue)
              : null,
        }),
        ...(updateLeadDto.owner2FirstName !== undefined && {
          owner2FirstName: normalizeNullableText(updateLeadDto.owner2FirstName),
        }),
        ...(updateLeadDto.owner2LastName !== undefined && {
          owner2LastName: normalizeNullableText(updateLeadDto.owner2LastName),
        }),
        ...(updateLeadDto.ownerAsRecorded !== undefined && {
          ownerAsRecorded: normalizeNullableText(updateLeadDto.ownerAsRecorded),
        }),
        ...(updateLeadDto.mailAddress !== undefined && {
          mailAddress: normalizeNullableText(updateLeadDto.mailAddress),
        }),
        ...(updateLeadDto.mailCity !== undefined && {
          mailCity: normalizeNullableText(updateLeadDto.mailCity),
        }),
        ...(updateLeadDto.mailState !== undefined && {
          mailState: normalizeNullableText(updateLeadDto.mailState),
        }),
        ...(updateLeadDto.mailZip !== undefined && {
          mailZip: normalizeNullableText(updateLeadDto.mailZip),
        }),
        ...(updateLeadDto.addressCheck !== undefined && {
          addressCheck: normalizeNullableText(updateLeadDto.addressCheck),
        }),
        ...(updateLeadDto.dial1Reaches !== undefined && {
          dial1Reaches: normalizeNullableText(updateLeadDto.dial1Reaches),
        }),
        ...(updateLeadDto.leadLabel !== undefined && {
          leadLabel: normalizeNullableText(updateLeadDto.leadLabel),
        }),
        ...(updateLeadDto.phoneDetails !== undefined && {
          phoneDetails:
            updateLeadDto.phoneDetails === null
              ? Prisma.JsonNull
              : (updateLeadDto.phoneDetails as unknown as Prisma.InputJsonValue),
        }),
        ...(updateLeadDto.topContact !== undefined && {
          topContact: normalizeNullableText(updateLeadDto.topContact),
        }),
        ...(updateLeadDto.owner1Match !== undefined && {
          owner1Match: normalizeNullableText(updateLeadDto.owner1Match),
        }),
        ...(updateLeadDto.owner2Match !== undefined && {
          owner2Match: normalizeNullableText(updateLeadDto.owner2Match),
        }),
        ...(updateLeadDto.owner1Relationship !== undefined && {
          owner1Relationship: normalizeNullableText(
            updateLeadDto.owner1Relationship,
          ),
        }),
        ...(updateLeadDto.foundOwner1Name !== undefined && {
          foundOwner1Name: normalizeNullableText(updateLeadDto.foundOwner1Name),
        }),
        ...(updateLeadDto.foundOwner2Name !== undefined && {
          foundOwner2Name: normalizeNullableText(updateLeadDto.foundOwner2Name),
        }),
        ...(updateLeadDto.ownerAge !== undefined && {
          ownerAge: normalizeNullableText(updateLeadDto.ownerAge),
        }),
        ...(updateLeadDto.relativesWithAges !== undefined && {
          relativesWithAges: normalizeNullableText(
            updateLeadDto.relativesWithAges,
          ),
        }),
        ...(updateLeadDto.unprovenCells !== undefined && {
          unprovenCells: normalizeNullableText(updateLeadDto.unprovenCells),
        }),
        ...(updateLeadDto.gradeReason !== undefined && {
          gradeReason: normalizeNullableText(updateLeadDto.gradeReason),
        }),
      },
      include: {
        category: true,
        admin: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return this.withCategoryPrices(updated);
  }

  // 5. লিড ডিলিট (কেনা থাকলে ARCHIVED, না থাকলে ডিলিট)
  async deleteLead(id: string) {
    const existing = await this.prisma.lead.findUnique({
      where: { id },
      include: { userLead: true },
    });

    if (!existing) {
      throw new NotFoundException('Lead not found');
    }

    if (existing.userLead && existing.userLead.length > 0) {
      return await this.prisma.lead.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });
    }

    return await this.prisma.lead.delete({
      where: { id },
    });
  }

  // 6. প্রিভিউ (৬২-ফিল্ড কলাম ম্যাপিং ও রো ডেটা প্রিভিউ — ডাটাবেজে সেভ না করে)
  async previewBulkUploadLeads(
    file: Express.Multer.File,
    defaultCategoryId?: string,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('A CSV or Excel file is required');
    }

    const parsed = parseAndMapSpreadsheetBuffer(
      file.buffer,
      file.originalname,
    );

    if (!parsed.rows || parsed.rows.length === 0) {
      throw new BadRequestException('The uploaded file contains no data rows');
    }

    const hasAnyCategoryInFile = parsed.rows.some((r) => Boolean(r.rawCategory));
    const warnings: string[] = [];

    if (!hasAnyCategoryInFile && !defaultCategoryId) {
      warnings.push(
        'No Category column detected in this file. Please select a Default Category above before importing.',
      );
    }

    if (parsed.unmatchedHeaders.length > 0) {
      warnings.push(
        `${parsed.unmatchedHeaders.length} unrecognized column(s) found: ${parsed.unmatchedHeaders.join(', ')}.`,
      );
    }

    const mappedFieldsCount = parsed.columnMappings.filter(
      (m) => m.status === 'mapped',
    ).length;
    const missingFieldsCount =
      SPREADSHEET_62_FIELD_DEFS.length - mappedFieldsCount;

    const previewRows = parsed.rows.slice(0, 25).map((row) => {
      const hasAddress = Boolean(
        row.propertyAddress && row.city && (row.state || row.zipcode),
      );
      const hasContact = Boolean(
        row.phoneNumbers.length > 0 || row.emailAddresses.length > 0,
      );
      return {
        rowNumber: row.rowNumber,
        classification: hasAddress && hasContact ? 'SELLABLE' : 'NEEDS_REVIEW',
        rawCategory: row.rawCategory || null,
        propertyAddress: row.propertyAddress || null,
        unitNumber: row.unitNumber || null,
        city: row.city || null,
        county: row.county || null,
        state: row.state || null,
        zipcode: row.zipcode || null,
        propertyType: row.propertyType || null,
        propertyImage: row.propertyImage || null,
        availability: row.availability,
        sharedLimit: row.sharedLimit ?? null,
        source: row.source || null,
        stage: row.stage || null,
        saleDate: row.saleDate ? row.saleDate.toISOString().slice(0, 10) : null,
        mortgageInformation: row.mortgageInformation || null,
        mortgageBalance: row.mortgageBalance ?? null,
        firstName: row.firstName || null,
        lastName: row.lastName || null,
        owner2FirstName: row.owner2FirstName || null,
        owner2LastName: row.owner2LastName || null,
        estValue: row.estValue ?? null,
        estEquity: row.estEquity ?? null,
        equityPercent: row.equityPercent ?? null,
        loanAmount: row.loanAmount ?? null,
        interestRate: row.interestRate ?? null,
        assessedValue: row.assessedValue ?? null,
        pastDueAmount: row.pastDueAmount ?? null,
        defaultedLoanAmount: row.defaultedLoanAmount ?? null,
        nodRecorded: row.nodRecorded ? row.nodRecorded.toISOString().slice(0, 10) : null,
        currentDocDate: row.currentDocDate
          ? row.currentDocDate.toISOString().slice(0, 10)
          : null,
        whyCall: row.whyCall || null,
        priority: row.priority || null,
        status: row.status,
        apn: row.apn || null,
        yearBuilt: row.yearBuilt ?? null,
        phoneNumbers: row.phoneNumbers,
        phoneDetails: row.phoneDetails,
        emailAddresses: row.emailAddresses,
        topContact: row.topContact || null,
        gradeReason: row.gradeReason || null,
        mappedValues: row.mappedValues,
      };
    });

    return {
      sheetName: parsed.sheetName,
      totalRows: parsed.totalRows,
      totalTargetFields: SPREADSHEET_62_FIELD_DEFS.length,
      mappedFieldsCount,
      missingFieldsCount,
      detectedHeaders: parsed.detectedHeaders,
      columnMappings: parsed.columnMappings,
      legacyMappings: parsed.legacyMappings,
      matchedLegacyColumns: parsed.matchedLegacyColumns,
      unmatchedHeaders: parsed.unmatchedHeaders,
      warnings,
      previewRows,
    };
  }

  // 6.1 বাল্ক আপলোড (সহজ, পরিষ্কার ও আপসার্ট লজিক — সম্পূর্ণ ৬২ ফিল্ড সাপোর্টসহ)
  async bulkUploadLeads(
    file: Express.Multer.File,
    adminId: string,
    defaultCategoryId?: string,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('A CSV or Excel file is required');
    }

    const parsed = parseAndMapSpreadsheetBuffer(
      file.buffer,
      file.originalname,
    );
    const rows = parsed.rows;
    if (!rows || rows.length === 0) {
      throw new BadRequestException('The uploaded file contains no data rows');
    }

    // ১. বিদ্যমান ক্যাটাগরিগুলো লোড করা
    const allCategories = await this.prisma.catagorie.findMany({
      select: { id: true, name: true },
    });
    const categoryMapByName = new Map<string, string>();
    const categoryIdSet = new Set<string>();
    for (const cat of allCategories) {
      categoryIdSet.add(cat.id);
      categoryMapByName.set(cat.name.trim().toLowerCase(), cat.id);
    }

    // ২. ডুপ্লিকেট চেকের জন্য ফাইলের ঠিকানাগুলো সংগ্রহ করা
    const addressList = Array.from(
      new Set(
        rows
          .map((r) => r.propertyAddress)
          .filter((addr): addr is string => Boolean(addr)),
      ),
    );

    // ডেটাবেজে ইতিমধ্যে থাকা একই ঠিকানার লিড খুঁজে বের করা
    const existingLeads =
      addressList.length > 0
        ? await this.prisma.lead.findMany({
            where: {
              propertyAddress: { in: addressList },
            },
            select: {
              id: true,
              propertyAddress: true,
              zipcode: true,
            },
          })
        : [];

    const normalizeKey = (address?: string | null, zip?: string | null) =>
      `${(address || '').trim().toLowerCase()}_${(zip || '').trim().toLowerCase()}`;

    const existingLeadMap = new Map<string, string>();
    for (const lead of existingLeads) {
      if (lead.propertyAddress) {
        existingLeadMap.set(
          normalizeKey(lead.propertyAddress, lead.zipcode),
          lead.id,
        );
      }
    }

    let createdCount = 0;
    let updatedCount = 0;
    let sellableCount = 0;
    let needsReviewCount = 0;
    const errors: Array<{ row: number; error: string }> = [];

    // ৩. প্রতিটি রো প্রসেস করা
    for (const row of rows) {
      const rowNum = row.rowNumber;

      // ক. ক্যাটাগরি ম্যাচিং (Case-insensitive)
      let categoryId = row.rawCategory || defaultCategoryId;

      if (categoryId && !categoryIdSet.has(categoryId)) {
        const matched = categoryMapByName.get(categoryId.trim().toLowerCase());
        if (matched) {
          categoryId = matched;
        }
      }

      // যদি ফাইলে নতুন কোনো ক্যাটাগরির নাম থাকে, অটো-ক্রিয়েট করবে যাতে এরর না খায়
      if (!categoryId || !categoryIdSet.has(categoryId)) {
        const rawCatName = row.rawCategory;
        if (rawCatName && rawCatName.trim()) {
          const newCat = await this.prisma.catagorie.create({
            data: {
              name: rawCatName.trim(),
              description: `${rawCatName.trim()} Leads`,
              sharedBasePrice: 25,
              exclusiveBasePrice: 75,
              isActive: true,
            },
          });
          categoryId = newCat.id;
          categoryIdSet.add(newCat.id);
          categoryMapByName.set(rawCatName.trim().toLowerCase(), newCat.id);
        } else if (defaultCategoryId && categoryIdSet.has(defaultCategoryId)) {
          categoryId = defaultCategoryId;
        } else {
          errors.push({
            row: rowNum,
            error: `Row ${rowNum}: Category '${categoryId || 'N/A'}' not found. Please provide a category or select a Default Category.`,
          });
          continue;
        }
      }

      // খ. ক্লাসিফিকেশন যাচাই (ঠিকানা + ফোন/ইমেইল থাকলে SELLABLE, না থাকলে NEEDS_REVIEW)
      const hasAddress = Boolean(
        row.propertyAddress && row.city && (row.state || row.zipcode),
      );
      const hasContact = Boolean(
        row.phoneNumbers.length > 0 || row.emailAddresses.length > 0,
      );
      const classification =
        hasAddress && hasContact ? 'SELLABLE' : 'NEEDS_REVIEW';

      if (classification === 'SELLABLE') {
        sellableCount++;
      } else {
        needsReviewCount++;
      }

      // গ. ৬২টি ফিল্ডসহ লিডের অবজেক্ট তৈরি
      const leadPayload = {
        categoryId,
        saleDate: row.saleDate,
        stage: row.stage,
        mortgageInformation: row.mortgageInformation,
        source: row.source || file.originalname || 'Spreadsheet Import',
        availability: row.availability,
        sharedLimit: row.sharedLimit,
        status: row.status,
        propertyImage: row.propertyImage,
        propertyType: row.propertyType,
        propertyAddress: row.propertyAddress,
        unitNumber: row.unitNumber,
        city: row.city,
        state: row.state,
        zipcode: row.zipcode,
        county: row.county,
        estValue: row.estValue,
        estEquity: row.estEquity,
        mortgageBalance: row.mortgageBalance,
        firstName: row.firstName,
        lastName: row.lastName,
        phoneNumbers: row.phoneNumbers,
        emailAddresses: row.emailAddresses,
        priority: row.priority,
        apn: row.apn,
        yearBuilt: row.yearBuilt,
        whyCall: row.whyCall,
        nodRecorded: row.nodRecorded,
        currentDocDate: row.currentDocDate,
        pastDueAmount: row.pastDueAmount,
        defaultedLoanAmount: row.defaultedLoanAmount,
        equityPercent: row.equityPercent,
        loanAmount: row.loanAmount,
        interestRate: row.interestRate,
        assessedValue: row.assessedValue,
        owner2FirstName: row.owner2FirstName,
        owner2LastName: row.owner2LastName,
        ownerAsRecorded: row.ownerAsRecorded,
        mailAddress: row.mailAddress,
        mailCity: row.mailCity,
        mailState: row.mailState,
        mailZip: row.mailZip,
        addressCheck: row.addressCheck,
        dial1Reaches: row.dial1Reaches,
        leadLabel: row.leadLabel,
        phoneDetails: row.phoneDetails as unknown as Prisma.InputJsonValue,
        topContact: row.topContact,
        owner1Match: row.owner1Match,
        owner2Match: row.owner2Match,
        owner1Relationship: row.owner1Relationship,
        foundOwner1Name: row.foundOwner1Name,
        foundOwner2Name: row.foundOwner2Name,
        ownerAge: row.ownerAge,
        relativesWithAges: row.relativesWithAges,
        unprovenCells: row.unprovenCells,
        gradeReason: row.gradeReason,
        classification,
        lastImportedAt: new Date(),
      };

      // ঘ. ডুপ্লিকেট চেক (ঠিকানা ও জিপকোড মিললে আপডেট, না মিললে নতুন তৈরি)
      const leadKey = normalizeKey(row.propertyAddress, row.zipcode);
      const existingId = row.propertyAddress ? existingLeadMap.get(leadKey) : null;

      if (existingId) {
        await this.prisma.lead.update({
          where: { id: existingId },
          data: leadPayload,
        });
        updatedCount++;
      } else {
        const created = await this.prisma.lead.create({
          data: {
            ...leadPayload,
            adminId,
          },
        });
        if (row.propertyAddress) {
          existingLeadMap.set(leadKey, created.id);
        }
        createdCount++;
      }
    }

    if (createdCount === 0 && updatedCount === 0) {
      throw new BadRequestException({
        message: 'No leads could be imported from the file',
        errors,
      });
    }

    const mappedFields = parsed.columnMappings.filter(
      (m) => m.status === 'mapped',
    );
    const missingFields = parsed.columnMappings
      .filter((m) => m.status === 'missing')
      .map((m) => m.label);

    return {
      totalRows: rows.length,
      createdCount,
      updatedCount,
      sellableCount,
      needsReviewCount,
      failedCount: errors.length,
      errors: errors.slice(0, 50),
      mappingSummary: {
        totalTargetFields: SPREADSHEET_62_FIELD_DEFS.length,
        mappedFieldsCount: mappedFields.length,
        missingFields,
        unmatchedHeaders: parsed.unmatchedHeaders,
      },
    };
  }

  // Lead price always follows its category; no copied/manual price to go stale.
  private withCategoryPrices(lead: any) {
    return {
      ...lead,
      sharedPrice:
        lead.availability === 'EXCLUSIVE'
          ? null
          : lead.category.sharedBasePrice,
      exclusivePrice:
        lead.availability === 'SHARED'
          ? null
          : lead.category.exclusiveBasePrice,
      currency: 'USD',
    };
  }

  async leadOverview() {
    const totalLead = await this.prisma.lead.count();
    const totalActiveLead = await this.prisma.lead.count({
      where: { status: 'ACTIVE' },
    });
    const shareAvailable = await this.prisma.lead.count({
      where: {
        availability: 'SHARED',
      },
    });
    const exclusiveAvailable = await this.prisma.lead.count({
      where: {
        availability: 'EXCLUSIVE',
      },
    });

    return {
      totalLead,
      totalActiveLead,
      shareAvailable,
      exclusiveAvailable,
    };
  }
}
