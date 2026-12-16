import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { QueryParams } from 'src/dashboard/types/queryParams.type';
import { QueryService } from 'src/query/query.service';
import { DataSource } from 'typeorm';

@Injectable()
export class PiersService {
  private readonly logger = new Logger(PiersService.name);

  constructor(
    @InjectDataSource('postgresConnectionPierce') // In
    private readonly dataSource: DataSource,
    private readonly queryService: QueryService,
  ) {}

  async getViewDate(query: QueryParams, user: any): Promise<any[]> {
    const queryCode = await this.queryService.getQueryOrFail(query.name);
    const queryRunner = this.dataSource.createQueryRunner();

    try {
      await queryRunner.connect(); // Conectar al QueryRunner
      const result = await queryRunner.query(queryCode.query, query.params);
      return result;
    } catch (error) {
      this.logger.error(`Falló la consulta "${query.name}"`, error?.stack);
      throw new InternalServerErrorException(
        `Falló la consulta "${query.name}"`,
      );
    } finally {
      await queryRunner.release(); // Liberar la conexión
    }
  }
}
