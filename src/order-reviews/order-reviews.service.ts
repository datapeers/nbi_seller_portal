import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { QueryService } from 'src/query/query.service';
import { SellerRole } from 'src/sellers/entities/seller-role.entity';
import { OrderReview } from './entities/order-review.entity';

// Consulta en query_mirror: una fila por orden de la semana fiscal (todas las
// ventas sin facturar), con vendedor y estado de la confirmación en Canopy.
const REVIEW_STATUS_QUERY = 'Orders review status';
const REPORT_ROLES = ['Admin', 'Manager'];

type SessionUser = { user?: { name?: string; email?: string } };

@Injectable()
export class OrderReviewsService {
  constructor(
    @InjectRepository(OrderReview, 'postgresConnection')
    private readonly reviews: Repository<OrderReview>,
    @InjectRepository(SellerRole, 'postgresConnection')
    private readonly roles: Repository<SellerRole>,
    @InjectDataSource('mssqlConnection')
    private readonly mssql: DataSource,
    private readonly queryService: QueryService,
  ) {}

  private sellerName(session: SessionUser): string {
    return session?.user?.name ?? '';
  }

  async findByOrders(orderNumbers: number[]): Promise<OrderReview[]> {
    if (!orderNumbers.length) return [];
    return this.reviews.find({ where: { orderNumber: In(orderNumbers) } });
  }

  async setReview(
    orderNumber: number,
    reviewed: boolean,
    session: SessionUser,
  ): Promise<OrderReview | null> {
    if (!reviewed) {
      await this.reviews.delete({ orderNumber });
      return null;
    }
    const existing = await this.reviews.findOne({ where: { orderNumber } });
    if (existing) return existing;
    return this.reviews.save(
      this.reviews.create({
        orderNumber,
        sellerName: this.sellerName(session),
        reviewedBy: session?.user?.email ?? this.sellerName(session),
      }),
    );
  }

  async canSeeReport(session: SessionUser): Promise<boolean> {
    const email = session?.user?.email;
    const name = this.sellerName(session);
    const role = await this.roles.findOne({
      where: [
        ...(email ? [{ email }] : []),
        ...(name ? [{ name }] : []),
      ],
    });
    return !!role && REPORT_ROLES.includes(role.rolename);
  }

  // Resumen por vendedor de la semana fiscal: órdenes, revisadas, sin enviar,
  // enviadas sin firmar. Solo Admin/Manager.
  async report(year: number, week: number, session: SessionUser) {
    if (!(await this.canSeeReport(session))) {
      throw new ForbiddenException('Solo Admin o Manager');
    }
    const query = await this.queryService.getQuery(REVIEW_STATUS_QUERY);
    if (!query) {
      throw new NotFoundException(`No existe la consulta "${REVIEW_STATUS_QUERY}"`);
    }
    const rows: any[] = await this.mssql.query(query.query, [year, week]);

    const reviewed = await this.findByOrders(
      [...new Set(rows.map((r) => Number(r['Order#'])))],
    );
    const reviewedSet = new Map(reviewed.map((r) => [r.orderNumber, r]));
    const yes = (v: unknown) => String(v ?? '').trim().toLowerCase() === 'yes';

    const bySeller = new Map<string, any>();
    for (const r of rows) {
      const seller = r.SalesRep ?? '(sin vendedor)';
      const s =
        bySeller.get(seller) ??
        { seller, orders: 0, reviewed: 0, notReviewed: 0, notSent: 0, sentNotSigned: 0, pending: [] as any[] };
      const order = Number(r['Order#']);
      const rev = reviewedSet.get(order);
      const sent = yes(r['Confirmation Sent']);
      const signed = yes(r['Confirmation Signed']);
      s.orders++;
      if (rev) s.reviewed++;
      else s.notReviewed++;
      // Firmada = resuelta aunque el campo "enviada" no se haya marcado
      // (órdenes anteriores al campo 100 de Canopy).
      if (!signed && !sent) s.notSent++;
      else if (!signed) s.sentNotSigned++;
      if (!rev || !signed) {
        s.pending.push({
          order,
          customer: r.Customer,
          soDate: r.SODate,
          deliveryDate: r['Delivery Date'],
          sent,
          signed,
          reviewed: !!rev,
        });
      }
      bySeller.set(seller, s);
    }
    return [...bySeller.values()].sort((a, b) => b.notReviewed - a.notReviewed);
  }
}
