import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export interface ZodLikeSchema {
  safeParse(
    value: unknown,
  ): { success: true; data: unknown } | { success: false; error: { flatten(): unknown } };
}

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodLikeSchema) {}

  transform(value: unknown): unknown {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: parsed.error.flatten(),
      });
    }
    return parsed.data;
  }
}
