import axios from 'axios';
import axiosInstance from '../api/axiosInstance';
import {
  SubmitFormError,
  type SubmissionReport,
  type SubmitResponse,
} from '../types/submission';
import type { FormSkeletonResponse, FormStatusResponse } from '../types/supplierForm';

interface RawErrorPayload {
  code?: string;
  message?: string;
  report?: SubmissionReport;
  canSubmit?: boolean;
  sections?: SubmissionReport['sections'];
  missingDocuments?: SubmissionReport['missingDocuments'];
  crossSectionErrors?: SubmissionReport['crossSectionErrors'];
  warnings?: SubmissionReport['warnings'];
}

function extractReport(data: RawErrorPayload | undefined): SubmissionReport | undefined {
  if (!data) return undefined;
  if (data.report && typeof data.report === 'object') {
    return data.report;
  }
  if (Array.isArray(data.sections)) {
    return {
      canSubmit: Boolean(data.canSubmit),
      sections: data.sections,
      missingDocuments: Array.isArray(data.missingDocuments) ? data.missingDocuments : [],
      crossSectionErrors: Array.isArray(data.crossSectionErrors) ? data.crossSectionErrors : [],
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
    };
  }
  return undefined;
}

export const supplierFormService = {
  async getFormStatus(): Promise<FormStatusResponse> {
    const response = await axiosInstance.get<FormStatusResponse>('/supplier/form/status');
    return response.data;
  },

  async getForm(): Promise<FormSkeletonResponse> {
    const response = await axiosInstance.get<FormSkeletonResponse>('/supplier/form');
    return response.data;
  },

  async submitForm(): Promise<SubmitResponse> {
    try {
      const response = await axiosInstance.post<SubmitResponse>('/supplier/form/submit');
      return response.data;
    } catch (err: unknown) {
      if (err instanceof SubmitFormError) {
        throw err;
      }

      if (axios.isAxiosError<RawErrorPayload>(err) && err.response) {
        const { status, data } = err.response;
        if (status === 400) {
          throw new SubmitFormError(
            'validation',
            data?.message ?? 'Please resolve the remaining items before submitting.',
            {
              statusCode: 400,
              code: data?.code,
              report: extractReport(data),
            },
          );
        }

        if (status === 409) {
          throw new SubmitFormError(
            'conflict',
            data?.message ?? 'Your form has already been submitted or cannot be submitted in its current state.',
            {
              statusCode: 409,
              code: data?.code ?? 'ALREADY_SUBMITTED',
            },
          );
        }

        throw new SubmitFormError(
          'network',
          data?.message ?? 'Unable to submit your form right now. Please try again.',
          { statusCode: status, code: data?.code },
        );
      }

      throw new SubmitFormError(
        'network',
        'Network error while submitting your form. Please check your connection and try again.',
      );
    }
  },
};

export default supplierFormService;
