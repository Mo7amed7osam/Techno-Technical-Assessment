import { z } from "zod";

export const validationErrorDetailSchema = z.object({
  field: z.string(),
  message: z.string()
});

export const createSuccessEnvelopeSchema = <T extends z.ZodTypeAny, M extends z.ZodTypeAny>(
  dataSchema: T,
  metaSchema: M
) =>
  z.object({
    data: dataSchema,
    meta: metaSchema,
    error: z.null()
  });

export const createErrorEnvelopeSchema = (detailsSchema: z.ZodTypeAny = z.unknown().optional()) =>
  z.object({
    data: z.null(),
    meta: z.null(),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: detailsSchema.optional()
    })
  });
