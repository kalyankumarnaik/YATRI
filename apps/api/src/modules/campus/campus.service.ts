import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { VerificationStatus } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';

export interface CampusConfigRecord {
  id: string;
  code: string;
  name: string;
  cityCode: string;
  allowedDomains: string[];
  pickupGates: Array<{ id: string; label: string; lat: number; lng: number }>;
  studentDiscountPct: number;
  semesterPassPaise: number;
}

export interface StudentVerificationRecord {
  id: string;
  userId: string;
  campusId: string;
  campusName: string;
  collegeEmail: string;
  studentIdNumber: string;
  graduationYear: number;
  status: VerificationStatus;
  verifiedAtIso: string;
}

const DEFAULT_CAMPUSES: CampusConfigRecord[] = [
  {
    id: 'cmp-blr-iisc',
    code: 'IISC-BLR',
    name: 'Indian Institute of Science (IISc), Bengaluru',
    cityCode: 'BLR',
    allowedDomains: ['iisc.ac.in', 'alumni.iisc.ac.in'],
    pickupGates: [
      { id: 'gt-iisc-main', label: 'IISc Main Gate, CV Raman Rd', lat: 13.0219, lng: 77.5671 },
      { id: 'gt-iisc-dgate', label: 'IISc D-Gate Hostels', lat: 13.0254, lng: 77.5632 },
    ],
    studentDiscountPct: 25,
    semesterPassPaise: 99_900,
  },
  {
    id: 'cmp-blr-rvce',
    code: 'RVCE-BLR',
    name: 'RV College of Engineering, Bengaluru',
    cityCode: 'BLR',
    allowedDomains: ['rvce.edu.in'],
    pickupGates: [
      { id: 'gt-rvce-metro', label: 'Pattanagere Metro Gate', lat: 12.9237, lng: 77.4987 },
    ],
    studentDiscountPct: 25,
    semesterPassPaise: 89_900,
  },
  {
    id: 'cmp-hyd-iiit',
    code: 'IIIT-HYD',
    name: 'IIIT Hyderabad, Gachibowli',
    cityCode: 'HYD',
    allowedDomains: ['iiit.ac.in', 'students.iiit.ac.in'],
    pickupGates: [{ id: 'gt-iiit-main', label: 'IIIT-H Vindhya Gate', lat: 17.4449, lng: 78.3498 }],
    studentDiscountPct: 25,
    semesterPassPaise: 89_900,
  },
];

@Injectable()
export class CampusService {
  private readonly campuses = new Map<string, CampusConfigRecord>(
    DEFAULT_CAMPUSES.map((c) => [c.id, c]),
  );
  private readonly verificationsByUser = new Map<string, StudentVerificationRecord>();
  private readonly eventShuttles: Array<{
    id: string;
    campusId: string;
    organizerId: string;
    eventName: string;
    seatsRequested: number;
    pickupGate: string;
    departureIso: string;
  }> = [];

  constructor(private readonly prisma: PrismaService) {}

  listCampuses(cityCode?: string): CampusConfigRecord[] {
    const all = [...this.campuses.values()];
    if (!cityCode) return all;
    return all.filter((c) => c.cityCode === cityCode.toUpperCase());
  }

  verifyStudent(
    userId: string,
    input: {
      campusId: string;
      collegeEmail: string;
      studentIdNumber: string;
      graduationYear: number;
    },
  ): StudentVerificationRecord {
    const campus = this.campuses.get(input.campusId);
    if (!campus) {
      throw new NotFoundException('Selected campus record not found');
    }

    const domain = input.collegeEmail.split('@')[1]?.toLowerCase() ?? '';
    const domainValid = campus.allowedDomains.some(
      (allowed) => domain === allowed || domain.endsWith(`.${allowed}`),
    );
    if (!domainValid) {
      throw new BadRequestException({
        code: 'CAMPUS_EMAIL_DOMAIN_MISMATCH',
        message: `Email domain must match ${campus.allowedDomains.join(' or ')} for ${campus.name}`,
      });
    }

    const record: StudentVerificationRecord = {
      id: `svf_${randomUUID()}`,
      userId,
      campusId: campus.id,
      campusName: campus.name,
      collegeEmail: input.collegeEmail.toLowerCase(),
      studentIdNumber: input.studentIdNumber,
      graduationYear: input.graduationYear,
      status: VerificationStatus.VERIFIED,
      verifiedAtIso: new Date().toISOString(),
    };
    this.verificationsByUser.set(userId, record);
    return record;
  }

  getDashboard(userId: string) {
    const verification = this.verificationsByUser.get(userId) ?? null;
    const campus = verification ? (this.campuses.get(verification.campusId) ?? null) : null;
    return {
      verification,
      campus,
      campusesCount: this.campuses.size,
      upcomingEventShuttles: this.eventShuttles,
      dbConnected: this.prisma.isConnected(),
    };
  }

  bookEventShuttle(
    organizerId: string,
    input: {
      campusId: string;
      eventName: string;
      seatsRequested: number;
      pickupGate: string;
      departureIso: string;
    },
  ) {
    const campus = this.campuses.get(input.campusId);
    if (!campus) {
      throw new NotFoundException('Campus not found');
    }
    const shuttle = {
      id: `sht_${randomUUID()}`,
      organizerId,
      ...input,
    };
    this.eventShuttles.unshift(shuttle);
    return shuttle;
  }
}
