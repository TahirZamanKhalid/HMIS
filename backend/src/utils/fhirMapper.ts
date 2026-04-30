import { env } from '../config/env';

const BASE_URL = env.FHIR_BASE_URL;
const FHIR_VERSION = env.FHIR_VERSION;

/**
 * Map HMIS Patient to FHIR R4 Patient resource
 */
export const mapPatientToFHIR = (patient: any): object => {
  const age = calculateAge(new Date(patient.dateOfBirth));
  return {
    resourceType: 'Patient',
    id: patient.id,
    meta: {
      versionId: '1',
      lastUpdated: patient.updatedAt,
      profile: ['http://hl7.org/fhir/StructureDefinition/Patient'],
    },
    identifier: [
      {
        use: 'official',
        system: `${BASE_URL}/identifier/patient-id`,
        value: patient.patientId,
      },
      ...(patient.nationalId
        ? [
            {
              use: 'national',
              system: `${BASE_URL}/identifier/national-id`,
              value: patient.nationalId,
            },
          ]
        : []),
    ],
    active: patient.isActive,
    name: [
      {
        use: 'official',
        family: patient.lastName,
        given: [patient.firstName],
      },
    ],
    telecom: [
      {
        system: 'phone',
        value: patient.phone,
        use: 'mobile',
      },
      ...(patient.email
        ? [
            {
              system: 'email',
              value: patient.email,
            },
          ]
        : []),
    ],
    gender: mapGender(patient.gender),
    birthDate: patient.dateOfBirth
      ? new Date(patient.dateOfBirth).toISOString().split('T')[0]
      : undefined,
    address: patient.address
      ? [
          {
            use: 'home',
            line: [patient.address],
            city: patient.city,
            country: patient.country,
          },
        ]
      : [],
    contact: patient.emergencyContactName
      ? [
          {
            relationship: [
              {
                text: patient.emergencyContactRelation || 'Emergency Contact',
              },
            ],
            name: {
              text: patient.emergencyContactName,
            },
            telecom: patient.emergencyContactPhone
              ? [
                  {
                    system: 'phone',
                    value: patient.emergencyContactPhone,
                  },
                ]
              : [],
          },
        ]
      : [],
    extension: [
      ...(patient.bloodGroup
        ? [
            {
              url: 'http://hl7.org/fhir/StructureDefinition/patient-bloodGroup',
              valueString: patient.bloodGroup,
            },
          ]
        : []),
      ...(patient.maritalStatus
        ? [
            {
              url: 'http://hl7.org/fhir/StructureDefinition/patient-maritalStatus',
              valueString: patient.maritalStatus,
            },
          ]
        : []),
    ],
    text: {
      status: 'generated',
      div: `<div xmlns="http://www.w3.org/1999/xhtml">${patient.firstName} ${patient.lastName}, Age: ${age}</div>`,
    },
  };
};

/**
 * Map HMIS Consultation to FHIR R4 Encounter resource
 */
export const mapEncounterToFHIR = (consultation: any): object => {
  return {
    resourceType: 'Encounter',
    id: consultation.id,
    meta: {
      versionId: '1',
      lastUpdated: consultation.updatedAt,
    },
    status: mapConsultationStatus(consultation.status),
    class: {
      system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
      code: 'AMB',
      display: 'ambulatory',
    },
    type: [
      {
        coding: [
          {
            system: 'http://snomed.info/sct',
            code: '11429006',
            display: 'Consultation',
          },
        ],
      },
    ],
    subject: {
      reference: `Patient/${consultation.patientId}`,
    },
    participant: [
      {
        type: [
          {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType',
                code: 'PPRF',
                display: 'primary performer',
              },
            ],
          },
        ],
        individual: {
          reference: `Practitioner/${consultation.doctorId}`,
          display: consultation.doctor
            ? `Dr. ${consultation.doctor.firstName} ${consultation.doctor.lastName}`
            : undefined,
        },
      },
    ],
    period: {
      start: consultation.consultationDate,
    },
    reasonCode: consultation.appointment?.chiefComplaint
      ? [
          {
            text: consultation.appointment.chiefComplaint,
          },
        ]
      : [],
    note: [
      ...(consultation.subjective
        ? [{ text: `Subjective: ${consultation.subjective}` }]
        : []),
      ...(consultation.objective
        ? [{ text: `Objective: ${consultation.objective}` }]
        : []),
      ...(consultation.assessment
        ? [{ text: `Assessment: ${consultation.assessment}` }]
        : []),
      ...(consultation.plan ? [{ text: `Plan: ${consultation.plan}` }] : []),
    ],
    location: consultation.facility
      ? [
          {
            location: {
              reference: `Location/${consultation.facilityId}`,
              display: consultation.facility.name,
            },
          },
        ]
      : [],
  };
};

/**
 * Map HMIS Vitals to FHIR R4 Observation resources
 */
export const mapObservationToFHIR = (vital: any): object[] => {
  const observations: object[] = [];
  const baseObs = {
    resourceType: 'Observation',
    meta: {
      versionId: '1',
      lastUpdated: vital.recordedAt,
    },
    status: 'final',
    subject: {
      reference: `Patient/${vital.patientId}`,
    },
    encounter: vital.consultationId
      ? { reference: `Encounter/${vital.consultationId}` }
      : undefined,
    effectiveDateTime: vital.recordedAt,
    performer: [
      {
        reference: `Practitioner/${vital.recordedBy}`,
      },
    ],
  };

  if (vital.temperature) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-temp`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '8310-5',
            display: 'Body temperature',
          },
        ],
      },
      valueQuantity: {
        value: parseFloat(vital.temperature),
        unit: 'Cel',
        system: 'http://unitsofmeasure.org',
        code: 'Cel',
      },
    });
  }

  if (vital.pulse) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-pulse`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '8867-4',
            display: 'Heart rate',
          },
        ],
      },
      valueQuantity: {
        value: vital.pulse,
        unit: '/min',
        system: 'http://unitsofmeasure.org',
        code: '/min',
      },
    });
  }

  if (vital.bloodPressureSystolic && vital.bloodPressureDiastolic) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-bp`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '55284-4',
            display: 'Blood pressure systolic and diastolic',
          },
        ],
      },
      component: [
        {
          code: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '8480-6',
                display: 'Systolic blood pressure',
              },
            ],
          },
          valueQuantity: {
            value: vital.bloodPressureSystolic,
            unit: 'mmHg',
            system: 'http://unitsofmeasure.org',
            code: 'mm[Hg]',
          },
        },
        {
          code: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '8462-4',
                display: 'Diastolic blood pressure',
              },
            ],
          },
          valueQuantity: {
            value: vital.bloodPressureDiastolic,
            unit: 'mmHg',
            system: 'http://unitsofmeasure.org',
            code: 'mm[Hg]',
          },
        },
      ],
    });
  }

  if (vital.oxygenSaturation) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-o2sat`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '2708-6',
            display: 'Oxygen saturation',
          },
        ],
      },
      valueQuantity: {
        value: parseFloat(vital.oxygenSaturation),
        unit: '%',
        system: 'http://unitsofmeasure.org',
        code: '%',
      },
    });
  }

  if (vital.weight) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-weight`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '29463-7',
            display: 'Body weight',
          },
        ],
      },
      valueQuantity: {
        value: parseFloat(vital.weight),
        unit: 'kg',
        system: 'http://unitsofmeasure.org',
        code: 'kg',
      },
    });
  }

  if (vital.height) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-height`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '8302-2',
            display: 'Body height',
          },
        ],
      },
      valueQuantity: {
        value: parseFloat(vital.height),
        unit: 'cm',
        system: 'http://unitsofmeasure.org',
        code: 'cm',
      },
    });
  }

  if (vital.bmi) {
    observations.push({
      ...baseObs,
      id: `${vital.id}-bmi`,
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: '39156-5',
            display: 'Body mass index (BMI) [Ratio]',
          },
        ],
      },
      valueQuantity: {
        value: parseFloat(vital.bmi),
        unit: 'kg/m2',
        system: 'http://unitsofmeasure.org',
        code: 'kg/m2',
      },
    });
  }

  return observations;
};

/**
 * Map HMIS Prescription to FHIR R4 MedicationRequest resource
 */
export const mapMedicationRequestToFHIR = (prescription: any, item: any): object => {
  return {
    resourceType: 'MedicationRequest',
    id: item.id,
    meta: {
      versionId: '1',
      lastUpdated: prescription.prescriptionDate,
    },
    status: mapPrescriptionStatus(prescription.status),
    intent: 'order',
    medicationCodeableConcept: {
      coding: [
        {
          system: `${BASE_URL}/medication`,
          code: item.drug?.id,
          display: item.drug?.name,
        },
      ],
      text: item.drug
        ? `${item.drug.name} ${item.drug.strength} ${item.drug.form}`
        : 'Unknown medication',
    },
    subject: {
      reference: `Patient/${prescription.patientId}`,
    },
    encounter: prescription.consultationId
      ? { reference: `Encounter/${prescription.consultationId}` }
      : undefined,
    authoredOn: prescription.prescriptionDate,
    requester: {
      reference: `Practitioner/${prescription.doctorId}`,
      display: prescription.doctor
        ? `Dr. ${prescription.doctor.firstName} ${prescription.doctor.lastName}`
        : undefined,
    },
    dosageInstruction: [
      {
        text: `${item.dosage} - ${item.frequency} for ${item.duration}`,
        additionalInstruction: item.instructions
          ? [{ text: item.instructions }]
          : [],
        timing: {
          repeat: {
            frequency: parseFrequency(item.frequency),
            period: 1,
            periodUnit: 'd',
          },
        },
        route: {
          coding: [
            {
              system: 'http://snomed.info/sct',
              code: '26643006',
              display: 'Oral route',
            },
          ],
        },
        doseAndRate: [
          {
            type: {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/dose-rate-type',
                  code: 'ordered',
                  display: 'Ordered',
                },
              ],
            },
            doseQuantity: {
              value: item.quantity,
              unit: item.drug?.unit || 'unit',
            },
          },
        ],
      },
    ],
    dispenseRequest: {
      quantity: {
        value: item.quantity,
        unit: item.drug?.unit || 'unit',
      },
    },
    note: item.instructions ? [{ text: item.instructions }] : [],
  };
};

/**
 * Map HMIS Lab Order to FHIR R4 DiagnosticReport resource
 */
export const mapDiagnosticReportToFHIR = (labOrder: any): object => {
  return {
    resourceType: 'DiagnosticReport',
    id: labOrder.id,
    meta: {
      versionId: '1',
      lastUpdated: labOrder.orderDate,
    },
    status: mapLabOrderStatus(labOrder.status),
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/v2-0074',
            code: 'LAB',
            display: 'Laboratory',
          },
        ],
      },
    ],
    code: {
      text: 'Laboratory Order',
    },
    subject: {
      reference: `Patient/${labOrder.patientId}`,
    },
    encounter: labOrder.consultationId
      ? { reference: `Encounter/${labOrder.consultationId}` }
      : undefined,
    effectiveDateTime: labOrder.orderDate,
    issued: labOrder.orderDate,
    performer: [
      {
        reference: `Practitioner/${labOrder.doctorId}`,
      },
    ],
    result: labOrder.items
      ?.filter((item: any) => item.result)
      .map((item: any) => ({
        reference: `Observation/${item.id}`,
        display: item.test?.name,
      })),
    contained: labOrder.items
      ?.filter((item: any) => item.result)
      .map((item: any) => ({
        resourceType: 'Observation',
        id: item.id,
        status: item.status === 'COMPLETED' ? 'final' : 'preliminary',
        code: {
          coding: [
            {
              system: `${BASE_URL}/lab-test`,
              code: item.test?.code,
              display: item.test?.name,
            },
          ],
          text: item.test?.name,
        },
        subject: {
          reference: `Patient/${labOrder.patientId}`,
        },
        valueString: item.result,
        referenceRange: item.referenceRange
          ? [{ text: item.referenceRange }]
          : [],
        interpretation: item.isAbnormal
          ? [
              {
                coding: [
                  {
                    system:
                      'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
                    code: 'A',
                    display: 'Abnormal',
                  },
                ],
              },
            ]
          : [],
        note: item.remarks ? [{ text: item.remarks }] : [],
      })),
    conclusion: labOrder.notes,
  };
};

/**
 * Generate FHIR CapabilityStatement
 */
export const generateCapabilityStatement = (): object => {
  return {
    resourceType: 'CapabilityStatement',
    id: 'hmis-capability',
    url: `${BASE_URL}/metadata`,
    version: FHIR_VERSION,
    name: 'HMISCapabilityStatement',
    title: 'HMIS FHIR Capability Statement',
    status: 'active',
    experimental: false,
    date: new Date().toISOString(),
    publisher: 'HMIS System',
    description: 'FHIR R4 capability statement for the HMIS backend system',
    kind: 'instance',
    software: {
      name: 'HMIS Backend',
      version: '1.0.0',
    },
    implementation: {
      description: 'HMIS FHIR Server',
      url: BASE_URL,
    },
    fhirVersion: FHIR_VERSION,
    format: ['json'],
    rest: [
      {
        mode: 'server',
        security: {
          cors: true,
          service: [
            {
              coding: [
                {
                  system:
                    'http://terminology.hl7.org/CodeSystem/restful-security-service',
                  code: 'SMART-on-FHIR',
                },
              ],
            },
          ],
        },
        resource: [
          buildResourceCapability('Patient', ['read', 'search-type']),
          buildResourceCapability('Encounter', ['read', 'search-type']),
          buildResourceCapability('Observation', ['read', 'search-type']),
          buildResourceCapability('MedicationRequest', ['read', 'search-type']),
          buildResourceCapability('DiagnosticReport', ['read', 'search-type']),
        ],
      },
    ],
  };
};

// Helper functions

const buildResourceCapability = (type: string, interactions: string[]) => ({
  type,
  interaction: interactions.map((code) => ({ code })),
  versioning: 'no-version',
  readHistory: false,
  updateCreate: false,
  conditionalCreate: false,
  conditionalRead: 'not-supported',
  conditionalUpdate: false,
  conditionalDelete: 'not-supported',
});

const mapGender = (gender: string): string => {
  const map: Record<string, string> = {
    MALE: 'male',
    FEMALE: 'female',
    OTHER: 'other',
  };
  return map[gender] || 'unknown';
};

const mapConsultationStatus = (status: string): string => {
  const map: Record<string, string> = {
    DRAFT: 'in-progress',
    COMPLETED: 'finished',
  };
  return map[status] || 'unknown';
};

const mapPrescriptionStatus = (status: string): string => {
  const map: Record<string, string> = {
    ACTIVE: 'active',
    DISPENSED: 'completed',
    CANCELLED: 'cancelled',
  };
  return map[status] || 'unknown';
};

const mapLabOrderStatus = (status: string): string => {
  const map: Record<string, string> = {
    PENDING: 'registered',
    SAMPLE_COLLECTED: 'preliminary',
    IN_PROGRESS: 'preliminary',
    COMPLETED: 'final',
    CANCELLED: 'cancelled',
  };
  return map[status] || 'unknown';
};

const parseFrequency = (frequency: string): number => {
  const freqMap: Record<string, number> = {
    OD: 1,
    BD: 2,
    TDS: 3,
    QDS: 4,
    QID: 4,
    TID: 3,
    BID: 2,
    'ONCE DAILY': 1,
    'TWICE DAILY': 2,
    'THREE TIMES DAILY': 3,
    'FOUR TIMES DAILY': 4,
  };
  return freqMap[frequency.toUpperCase()] || 1;
};

const calculateAge = (dateOfBirth: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
};
