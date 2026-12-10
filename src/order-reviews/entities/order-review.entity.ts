import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

// Una fila = el vendedor revisó la orden en "New Orders" y la dio por buena.
// Al marcarla acepta los datos (precio, libras, delivery date); errores de una
// orden revisada no le suman comisión. Desmarcar borra la fila.
@Entity('order_review')
export class OrderReview {
  @PrimaryColumn({ name: 'order_number', type: 'int' })
  orderNumber: number;

  @Column({ name: 'seller_name', length: 100 })
  sellerName: string;

  @Column({ name: 'reviewed_by', length: 150 })
  reviewedBy: string;

  @CreateDateColumn({ name: 'reviewed_at', type: 'timestamptz' })
  reviewedAt: Date;
}
