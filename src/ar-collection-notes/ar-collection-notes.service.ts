import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { SellerRole } from 'src/sellers/entities/seller-role.entity';
import { CreateArCollectionNoteDto } from './dto/create-ar-collection-note.dto';

// Mismos roles que dan acceso a AR en el portal (cashFlowSectionGuard).
const AR_ROLES = ['admin', 'cashflow'];

const NOTE_COLUMNS = `
  note_id                                      AS "id",
  company                                      AS "company",
  customer_id                                  AS "customerId",
  invoice_number                               AS "invoiceNumber",
  note_text                                    AS "noteText",
  to_char(promised_payment_date, 'YYYY-MM-DD') AS "promisedDate",
  created_by_name                              AS "createdByName",
  created_at                                   AS "createdAt"`;

type SessionUser = { user?: { name?: string; email?: string } };

export interface ArCollectionNote {
  id: number;
  company: string | null;
  customerId: string | null;
  invoiceNumber: string | null;
  noteText: string | null;
  promisedDate: string | null;
  createdByName: string | null;
  createdAt: Date | null;
}

@Injectable()
export class ArCollectionNotesService {
  constructor(
    // Sin entidad TypeORM: synchronize está activo y la tabla no debe modificarse.
    @InjectDataSource('postgresConnection')
    private readonly db: DataSource,
    @InjectRepository(SellerRole, 'postgresConnection')
    private readonly roles: Repository<SellerRole>,
  ) {}

  async canSeeAr(session: SessionUser): Promise<boolean> {
    const email = session?.user?.email;
    const name = session?.user?.name;
    if (!email && !name) return false;
    const role = await this.roles.findOne({
      where: [...(email ? [{ email }] : []), ...(name ? [{ name }] : [])],
    });
    return !!role && AR_ROLES.includes((role.rolename || '').toLowerCase());
  }

  async findAll(session: SessionUser): Promise<ArCollectionNote[]> {
    await this.assertAr(session);
    return this.db.query(
      `SELECT ${NOTE_COLUMNS}
         FROM public.ar_collection_notes
        ORDER BY created_at DESC NULLS LAST, note_id DESC`,
    );
  }

  async create(
    dto: CreateArCollectionNoteDto,
    session: SessionUser,
  ): Promise<ArCollectionNote> {
    await this.assertAr(session);
    const [note] = await this.db.query(
      `INSERT INTO public.ar_collection_notes
              (company, customer_id, invoice_number, note_text,
               promised_payment_date, created_by_email, created_by_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${NOTE_COLUMNS}`,
      [
        dto.company,
        dto.customerId,
        dto.invoiceNumber,
        dto.noteText,
        dto.promisedDate ?? null,
        session.user.email?.trim().toLowerCase() ?? null,
        session.user.name ?? null,
      ],
    );
    return note;
  }

  async remove(id: number, session: SessionUser): Promise<void> {
    await this.assertAr(session);
    const [, deleted] = await this.db.query(
      `DELETE FROM public.ar_collection_notes WHERE note_id = $1`,
      [id],
    );
    if (!deleted) {
      throw new NotFoundException(`No existe la nota ${id}`);
    }
  }

  private async assertAr(session: SessionUser): Promise<void> {
    if (!(await this.canSeeAr(session))) {
      throw new ForbiddenException('Sin permiso de AR');
    }
  }
}
