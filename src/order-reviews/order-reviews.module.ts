import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QueryModule } from 'src/query/query.module';
import { SellerRole } from 'src/sellers/entities/seller-role.entity';
import { OrderReview } from './entities/order-review.entity';
import { OrderReviewsController } from './order-reviews.controller';
import { OrderReviewsService } from './order-reviews.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrderReview, SellerRole], 'postgresConnection'),
    QueryModule,
  ],
  controllers: [OrderReviewsController],
  providers: [OrderReviewsService],
})
export class OrderReviewsModule {}
