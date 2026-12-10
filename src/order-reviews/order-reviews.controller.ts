import {
  Body,
  Controller,
  Get,
  ParseIntPipe,
  Put,
  Query,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { UserDecorator } from 'src/auth/decorators/user.decorator';
import { LocalAuthGuard } from 'src/auth/guard/local.guard';
import { SetReviewDto } from './dto/set-review.dto';
import { OrderReviewsService } from './order-reviews.service';

@Controller('order-reviews')
@UseGuards(LocalAuthGuard)
export class OrderReviewsController {
  constructor(private readonly service: OrderReviewsService) {}

  // GET /order-reviews?orders=68654,68655
  @Get()
  find(@Query('orders') orders = '') {
    const ids = orders
      .split(',')
      .map((o) => Number(o.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 500);
    return this.service.findByOrders(ids);
  }

  @Put()
  set(
    @Body(new ValidationPipe({ whitelist: true })) dto: SetReviewDto,
    @UserDecorator() user: any) {
    return this.service.setReview(dto.orderNumber, dto.reviewed, user);
  }

  @Get('can-see-report')
  async canSeeReport(@UserDecorator() user: any) {
    return { allowed: await this.service.canSeeReport(user) };
  }

  @Get('report')
  report(
    @Query('year', ParseIntPipe) year: number,
    @Query('week', ParseIntPipe) week: number,
    @UserDecorator() user: any,
  ) {
    return this.service.report(year, week, user);
  }
}
