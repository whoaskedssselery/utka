import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

/** Keyset position: the time and id of the last item on the previous page. */
export interface Cursor {
  at: Date;
  id: string;
}

const cursorSchema = z.tuple([z.iso.datetime(), z.uuid()]);

export function encodeCursor({ at, id }: Cursor): string {
  return Buffer.from(JSON.stringify([at.toISOString(), id])).toString('base64url');
}

export function decodeCursor(value: string): Cursor {
  try {
    const [at, id] = cursorSchema.parse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')));
    return { at: new Date(at), id };
  } catch {
    throw new BadRequestException('Invalid cursor');
  }
}
